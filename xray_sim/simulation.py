"""
X-ray Simulation Engine
========================
Implements parallel-beam ray tracing through a 2-D phantom using the
Beer-Lambert law:

    I = I0 * exp( -∑_i  mu_i(E) * d_i )

where:
    mu_i(E)  = linear attenuation coefficient of material i at energy E [cm^{-1}]
    d_i      = path length of the ray through material i [cm]

For a poly-energetic source the transmitted fluence is computed per energy bin
and summed (energy integration):

    I_total = ∑_E  Phi(E) * exp( -∑_i  mu_i(E) * d_i )

where Phi(E) is the source fluence spectrum (photons per bin).

Parallel-beam geometry
-----------------------
The source emits a set of parallel rays perpendicular to the detector plane.
Each detector pixel (i, j) is illuminated by one ray passing through the
phantom column j at row i (i.e. straight-through, no fan-angle). This is the
simplest and most common approximation in 2-D simulation.

Vectorisation
-------------
All inner loops are replaced by NumPy operations.  The memory-intensive step
of building per-ray mu sums is handled with ``np.einsum`` over labels and
energies, keeping peak RAM proportional to (n_pixels * n_energies).
"""

from __future__ import annotations

from typing import Optional

import numpy as np

from .source import XRaySource
from .phantom import Phantom
from .detector import Detector
from .materials import MaterialLibrary, MATERIAL_LABELS


class XRaySimulation:
    """
    End-to-end X-ray imaging simulation.

    Parameters
    ----------
    source : XRaySource
        Configured X-ray tube source.
    phantom : Phantom
        2-D phantom (material label array + pixel spacing).
    detector : Detector
        Flat-panel detector model.
    library : MaterialLibrary or None
        Material property library. If None a default library is created.
    """

    def __init__(
        self,
        source: XRaySource,
        phantom: Phantom,
        detector: Detector,
        library: Optional[MaterialLibrary] = None,
    ) -> None:
        self.source = source
        self.phantom = phantom
        self.detector = detector
        self.library = library if library is not None else MaterialLibrary()

        # Validate dimensional compatibility (detector must match phantom columns
        # for parallel-beam geometry — rows can differ if needed).
        if detector.cols != phantom.cols:
            raise ValueError(
                f"Detector columns ({detector.cols}) must equal phantom columns "
                f"({phantom.cols}) for parallel-beam geometry."
            )

    # ------------------------------------------------------------------
    # Main simulation entry point
    # ------------------------------------------------------------------

    def run(self) -> dict:
        """
        Execute the full simulation pipeline.

        Returns
        -------
        result : dict
            ``"projection"``   : float64 (rows, cols) — noiseless transmitted fluence
            ``"detector_raw"`` : float64 (rows, cols) — detector signal before noise
            ``"detector_noisy"``: float64 (rows, cols) — signal with Poisson + e-noise
            ``"digital"``      : uint16  (rows, cols) — ADC output
            ``"log_image"``    : float64 (rows, cols) — Beer-Lambert exponent map
            ``"mu_sum"``       : float64 (rows, cols) — effective ∑(mu*d) (energy-weighted)
        """
        # --- Step 1: build poly-energetic attenuation table ---
        # mu_table[label, energy_idx] = mu in cm^{-1}
        mu_table = self.library.build_mu_table(self.source.energies)   # (n_mat, n_E)

        # --- Step 2: compute line integrals for each ray ---
        # path_lengths[label, row, col] = total thickness (cm) of material 'label'
        # along the ray that hits pixel (row, col).
        path_lengths = self._compute_path_lengths()   # (n_mat, rows, cols)

        # --- Step 3: Beer-Lambert attenuation per energy bin ---
        # exponent[row, col, energy] = ∑_mat  mu[mat, E] * d[mat, row, col]
        #                            = einsum('me, mrc -> rce', mu_table, path_lengths)
        n_mat, n_E = mu_table.shape
        n_mat_p, rows, cols = path_lengths.shape

        # Reshape for broadcasting: (n_mat, n_E) x (n_mat, rows*cols) -> (rows*cols, n_E)
        pl_flat = path_lengths.reshape(n_mat, -1)          # (n_mat, N)
        exponent_flat = mu_table.T @ pl_flat               # (n_E, N)
        exponent = exponent_flat.T.reshape(rows, cols, n_E)  # (rows, cols, n_E)

        # --- Step 4: integrate over energy spectrum ---
        # fluence[energy] = source photons per energy bin
        fluence = self.source.fluence   # (n_E,)

        # Transmitted fluence per bin: Phi(E) * exp(-exponent)
        # transmitted[row, col] = ∑_E  Phi(E) * exp(-exponent[row, col, E])
        transmitted = np.einsum('e,rce->rc', fluence, np.exp(-exponent))   # (rows, cols)

        # --- Step 5: reference (open-beam) fluence I0 ---
        # Air path: all path lengths through non-air materials are 0
        # => exponent = 0 => exp = 1 => transmitted = sum(fluence)
        I0 = float(np.sum(fluence))

        # --- Step 6: detector ---
        det_result = self.detector.record(transmitted, reference_fluence=I0)

        # Effective mu_sum for visualisation: energy-weighted mean attenuation
        mean_E_weights = fluence / (np.sum(fluence) + 1e-30)   # (n_E,)
        mu_sum = np.einsum('e,rce->rc', mean_E_weights, exponent)

        return {
            "projection": transmitted,
            "detector_raw": det_result["raw"],
            "detector_noisy": det_result["noisy"],
            "digital": det_result["digital"],
            "log_image": det_result["log_image"],
            "mu_sum": mu_sum,
            "I0": I0,
        }

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    def _compute_path_lengths(self) -> np.ndarray:
        """
        Compute material path lengths for parallel-beam geometry.

        For a parallel beam along the column axis (rays travel in the -y direction
        for a standard image coordinate system where row 0 is at the top):

            d_mat(col)  =  pixel_spacing_cm * count(pixels == mat label, along col)

        This is a pure column-sum operation — fully vectorised.

        Returns
        -------
        path_lengths : np.ndarray, shape (n_materials, rows, cols)
            ``path_lengths[label, row, col]`` — thickness in cm for material
            ``label`` accumulated along the ray hitting column ``col`` up to and
            including ``row``.

        Implementation note
        -------------------
        For a straight-through parallel beam the attenuation does NOT depend on
        which detector row is being illuminated — every ray at column ``col``
        passes through the same vertical slice of the phantom.  The result is
        therefore identical for every row.

        However, to keep the output shape (rows, cols) consistent with the
        detector size (and allow future tilt-angle extensions), we broadcast the
        column-integrated path length across all rows.
        """
        labels = self.phantom.labels          # (rows, cols) int32
        d = self.phantom.pixel_spacing_cm     # cm per pixel
        n_labels = max(MATERIAL_LABELS.values()) + 1
        rows, cols = labels.shape

        # path_lengths[label, col] = d * (number of pixels with that label in column col)
        # Use one-hot encoding: (n_labels, rows, cols) bool, then sum over rows
        # Memory-efficient: process label by label
        path_lengths_2d = np.zeros((n_labels, cols), dtype=np.float64)
        for lbl in range(n_labels):
            path_lengths_2d[lbl, :] = d * np.sum(labels == lbl, axis=0)

        # Broadcast across detector rows: (n_labels, 1, cols) -> (n_labels, rows, cols)
        path_lengths_3d = np.broadcast_to(
            path_lengths_2d[:, np.newaxis, :],
            (n_labels, rows, cols),
        ).copy()   # copy so downstream writes don't affect the original

        return path_lengths_3d

    # ------------------------------------------------------------------
    # Convenience: visualise results
    # ------------------------------------------------------------------

    def visualise(
        self,
        result: dict,
        title: str = "X-ray Simulation",
        save_path: str | None = None,
        show: bool = True,
    ) -> None:
        """
        Display phantom and simulated X-ray side by side.

        Parameters
        ----------
        result : dict
            Output from ``self.run()``.
        title : str
            Figure title.
        save_path : str or None
            If given, save the figure to this path (PNG/JPG/etc.).
        show : bool
            Whether to call ``plt.show()``.
        """
        import matplotlib.pyplot as plt
        import matplotlib.colors as mcolors
        from .materials import MATERIAL_COLORS, LABEL_TO_MATERIAL

        lib = self.library
        labels = self.phantom.labels
        n_labels = max(MATERIAL_LABELS.values()) + 1

        # Build an RGB phantom image
        rgb = np.zeros((*labels.shape, 3), dtype=np.float32)
        for lbl in range(n_labels):
            mat_name = LABEL_TO_MATERIAL.get(lbl)
            if mat_name is None:
                continue
            color = np.array(MATERIAL_COLORS.get(mat_name, (0.5, 0.5, 0.5)), dtype=np.float32)
            mask = labels == lbl
            rgb[mask] = color

        # X-ray image: log_image normalised to [0, 1], then inverted (bright = less dense)
        xray = result["log_image"]
        xray_norm = (xray - xray.min()) / (xray.max() - xray.min() + 1e-12)
        xray_display = 1.0 - xray_norm   # invert: air = bright, bone = dark

        fig, axes = plt.subplots(1, 3, figsize=(17, 6))
        fig.suptitle(title, fontsize=15, fontweight="bold")

        # Panel 1 — phantom anatomy
        axes[0].imshow(rgb, origin="upper", aspect="equal")
        axes[0].set_title("Phantom (material map)", fontsize=12)
        axes[0].axis("off")
        # Legend
        legend_elements = []
        for lbl in range(n_labels):
            mat_name = LABEL_TO_MATERIAL.get(lbl)
            if mat_name is None:
                continue
            if np.any(labels == lbl):
                color = MATERIAL_COLORS.get(mat_name, (0.5, 0.5, 0.5))
                patch = plt.Rectangle((0, 0), 1, 1, fc=color)
                legend_elements.append((patch, mat_name.replace("_", " ")))
        if legend_elements:
            patches, names = zip(*legend_elements)
            axes[0].legend(patches, names, loc="lower left", fontsize=7,
                           framealpha=0.8, ncol=2)

        # Panel 2 — simulated X-ray (greyscale, inverted)
        axes[1].imshow(xray_display, cmap="gray", origin="upper",
                       aspect="equal", vmin=0, vmax=1)
        axes[1].set_title("Simulated X-ray (log scale, inverted)", fontsize=12)
        axes[1].axis("off")

        # Panel 3 — Beer-Lambert exponent map with colour bar
        im = axes[2].imshow(result["mu_sum"], cmap="hot", origin="upper", aspect="equal")
        axes[2].set_title("∑ μ·d (effective attenuation, cm⁻¹·cm)", fontsize=12)
        axes[2].axis("off")
        cbar = fig.colorbar(im, ax=axes[2], fraction=0.046, pad=0.04)
        cbar.set_label("∑ μᵢdᵢ  [cm⁻¹ · cm]", fontsize=9)

        plt.tight_layout()

        if save_path:
            fig.savefig(save_path, dpi=150, bbox_inches="tight")
            print(f"Figure saved to: {save_path}")

        if show:
            plt.show()
        else:
            plt.close(fig)
