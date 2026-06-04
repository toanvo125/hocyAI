"""
X-ray Source Module
===================
Models an X-ray tube with a tungsten anode.

The energy spectrum is approximated using Kramers' law for the Bremsstrahlung
(continuous) component, with characteristic K-alpha and K-beta lines for
tungsten superimposed on top.

Key parameters
--------------
kVp     : Peak kilovoltage — sets the maximum photon energy in keV.
mAs     : Milliampere-seconds — proportional to total photon fluence.
filter  : Inherent + added filtration in mm Al equivalent (hardens beam).
"""

from __future__ import annotations

import numpy as np


# ---------------------------------------------------------------------------
# Tungsten characteristic X-ray line energies (keV) and relative intensities
# ---------------------------------------------------------------------------
_W_LINES: list[tuple[float, float]] = [
    (57.98, 1.00),   # K-alpha1
    (57.53, 0.55),   # K-alpha2
    (67.24, 0.20),   # K-beta1
    (69.07, 0.08),   # K-beta2
]

# Aluminium mass attenuation coefficient (cm^2/g) for beam hardening filter
# Tabulated at coarse energies; interpolated at run-time.
_AL_ENERGIES_KEV = np.array([
    10, 15, 20, 30, 40, 50, 60, 70, 80, 100, 150
], dtype=float)

_AL_MU_OVER_RHO = np.array([
    26.15, 7.955, 3.441, 1.128, 0.5706, 0.3681, 0.2779,
    0.2270, 0.1963, 0.1704, 0.1378
], dtype=float)   # cm^2 / g

_AL_DENSITY = 2.699   # g / cm^3


class XRaySource:
    """
    Poly-energetic X-ray source (tungsten anode tube).

    Parameters
    ----------
    kvp : float
        Peak tube voltage in kV (= maximum photon energy in keV).
        Typical diagnostic range: 40–150 kVp.
    mas : float
        Tube current-time product (mAs).  Scales total photon fluence.
    filter_mm_al : float
        Total beam filtration in mm Al-equivalent.  Hardens the spectrum
        by preferentially removing low-energy photons.
    n_bins : int
        Number of energy bins used to discretise the spectrum.
    """

    def __init__(
        self,
        kvp: float = 80.0,
        mas: float = 10.0,
        filter_mm_al: float = 2.5,
        n_bins: int = 200,
    ) -> None:
        if kvp <= 0:
            raise ValueError("kVp must be positive.")
        if mas <= 0:
            raise ValueError("mAs must be positive.")

        self.kvp = float(kvp)
        self.mas = float(mas)
        self.filter_mm_al = float(filter_mm_al)
        self.n_bins = int(n_bins)

        # Build spectrum on construction
        self._energies, self._fluence = self._build_spectrum()

    # ------------------------------------------------------------------
    # Public interface
    # ------------------------------------------------------------------

    @property
    def energies(self) -> np.ndarray:
        """Energy bin centres in keV (shape: [n_bins])."""
        return self._energies

    @property
    def fluence(self) -> np.ndarray:
        """
        Normalised photon fluence per energy bin (shape: [n_bins]).
        Scaled so that the total equals ``self.mas``.
        """
        return self._fluence

    @property
    def mean_energy(self) -> float:
        """Fluence-weighted mean photon energy in keV."""
        return float(np.sum(self._energies * self._fluence) / np.sum(self._fluence))

    @property
    def effective_energy(self) -> float:
        """
        Effective (half-value-layer equivalent) energy — approximated as
        ~40–45 % of kVp for a typical filtered beam.
        """
        return self.mean_energy

    def total_intensity(self) -> float:
        """Total integrated photon fluence (proportional to mAs)."""
        return float(np.sum(self._fluence))

    def __repr__(self) -> str:
        return (
            f"XRaySource(kvp={self.kvp} kVp, mAs={self.mas}, "
            f"filter={self.filter_mm_al} mm Al, "
            f"mean_energy={self.mean_energy:.1f} keV)"
        )

    # ------------------------------------------------------------------
    # Spectrum construction
    # ------------------------------------------------------------------

    def _build_spectrum(self) -> tuple[np.ndarray, np.ndarray]:
        """
        Construct the poly-energetic photon fluence spectrum.

        Uses Kramers' law for the Bremsstrahlung continuum:
            N(E) ∝ Z * (E_max - E) / E
        where Z=74 for tungsten and E_max = kVp.

        Characteristic lines are added as narrow Gaussians.
        Aluminium filtration is applied as an exponential attenuation.
        """
        e_min = 1.0           # keV — ignore very soft photons
        e_max = self.kvp      # keV
        energies = np.linspace(e_min, e_max, self.n_bins)
        bin_width = energies[1] - energies[0]

        # --- Bremsstrahlung continuum (Kramers' law) ---
        Z = 74.0   # tungsten atomic number
        spectrum = Z * np.maximum(e_max - energies, 0.0) / energies

        # --- Characteristic lines ---
        sigma = 0.5   # keV — line width (detector resolution not modelled)
        for e_line, relative_intensity in _W_LINES:
            if e_line < e_max:
                peak_height = relative_intensity * np.max(spectrum) * 0.4
                spectrum += peak_height * np.exp(
                    -0.5 * ((energies - e_line) / sigma) ** 2
                )

        # --- Aluminium filter attenuation ---
        al_mu_rho = np.interp(
            energies, _AL_ENERGIES_KEV, _AL_MU_OVER_RHO
        )   # cm^2 / g
        al_thickness_cm = self.filter_mm_al / 10.0
        al_mu = al_mu_rho * _AL_DENSITY   # cm^{-1}
        spectrum *= np.exp(-al_mu * al_thickness_cm)

        # --- Zero out energies above kVp (already zero by construction) ---
        spectrum = np.maximum(spectrum, 0.0)

        # --- Scale so integral = mAs ---
        total = np.trapezoid(spectrum, energies) if hasattr(np, "trapezoid") else np.trapz(spectrum, energies)
        if total > 0:
            spectrum = spectrum / total * self.mas

        return energies, spectrum * bin_width   # fluence per bin
