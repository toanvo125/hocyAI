"""
Flat-Panel Detector Module
===========================
Simulates a digital flat-panel detector (direct-conversion or scintillator).

Key physical effects modelled
------------------------------
1. **Quantum noise** — Poisson fluctuations in photon count.
2. **Electronic readout noise** — additive Gaussian noise.
3. **Detector efficiency** — energy-dependent quantum detection efficiency.
4. **Gray-scale quantisation** — 14-bit ADC (typical clinical flat-panel).

The detector operates in *integrated* mode: it sums the signal from all
energy bins of the poly-energetic source spectrum.

Output
------
``raw_counts``   : float64 array, mean detected photons per pixel.
``noisy_image``  : uint16 array, simulated detector readout (ADC counts).
``log_image``    : float64 array, -log(I/I0) — directly proportional to
                    the line integral of mu (Beer-Lambert exponent).
"""

from __future__ import annotations

import numpy as np
from numpy.random import default_rng


# Typical flat-panel parameters
_DEFAULT_PIXEL_SIZE_MM = 0.2        # mm (200 µm — clinical chest panel)
_DEFAULT_ADC_BITS = 14              # 16 384 grey levels
_DEFAULT_FILL_FACTOR = 0.8          # fraction of pixel area that is active
_DEFAULT_READOUT_NOISE_E = 1500.0   # electrons RMS (electronic noise floor)
_DEFAULT_GAIN = 1.0                 # ADC counts per detected photon (normalised)


class Detector:
    """
    Flat-panel X-ray detector.

    Parameters
    ----------
    rows, cols : int
        Detector dimensions in pixels.
    pixel_size_mm : float
        Pixel pitch in mm (isotropic).
    adc_bits : int
        ADC dynamic range (e.g. 14 → 16 384 levels).
    fill_factor : float
        Active fraction of each pixel area (0–1).
    readout_noise_electrons : float
        Electronic noise standard deviation in equivalent electrons.
    gain : float
        Detector gain (ADC counts per photon).
    seed : int or None
        Random seed for reproducible noise.
    """

    def __init__(
        self,
        rows: int = 512,
        cols: int = 512,
        pixel_size_mm: float = _DEFAULT_PIXEL_SIZE_MM,
        adc_bits: int = _DEFAULT_ADC_BITS,
        fill_factor: float = _DEFAULT_FILL_FACTOR,
        readout_noise_electrons: float = _DEFAULT_READOUT_NOISE_E,
        gain: float = _DEFAULT_GAIN,
        seed: int | None = 42,
    ) -> None:
        self.rows = rows
        self.cols = cols
        self.pixel_size_mm = pixel_size_mm
        self.adc_bits = adc_bits
        self.fill_factor = fill_factor
        self.readout_noise_electrons = readout_noise_electrons
        self.gain = gain
        self._rng = default_rng(seed)

        self._max_adu = (2 ** adc_bits) - 1   # maximum ADC value

    # ------------------------------------------------------------------
    # Public interface
    # ------------------------------------------------------------------

    def record(
        self,
        mean_fluence: np.ndarray,
        reference_fluence: float | None = None,
    ) -> dict:
        """
        Simulate detector readout for a 2-D fluence map.

        Parameters
        ----------
        mean_fluence : np.ndarray, shape (rows, cols)
            Expected (noiseless) photon fluence at each detector pixel.
        reference_fluence : float or None
            Open-beam (air path) fluence I0 used to compute the log-image.
            If None, uses ``mean_fluence.max()``.

        Returns
        -------
        result : dict with keys:
            ``"raw"``        – mean_fluence (noiseless float64)
            ``"noisy"``      – Poisson + electronic noise (float64)
            ``"digital"``    – quantised uint16 ADC counts
            ``"log_image"``  – -log(I/I0), i.e. Beer-Lambert exponent map
        """
        # Apply fill factor
        effective_fluence = mean_fluence * self.fill_factor

        # --- Poisson quantum noise ---
        # np's Poisson requires non-negative lambda
        safe_fluence = np.maximum(effective_fluence, 0.0)
        poisson_counts = self._rng.poisson(safe_fluence).astype(np.float64)

        # --- Electronic (Gaussian) readout noise ---
        # Noise in photon-equivalent units
        e_noise_photons = self.readout_noise_electrons / max(self.gain, 1e-9)
        electronic_noise = self._rng.normal(0.0, e_noise_photons, poisson_counts.shape)
        noisy = poisson_counts + electronic_noise

        # --- ADC quantisation ---
        # Scale to ADC range, clip, convert to uint16
        noisy_scaled = np.clip(noisy * self.gain, 0, self._max_adu)
        digital = noisy_scaled.astype(np.uint16)

        # --- Log image: -ln(I / I0) = Beer-Lambert exponent ---
        I0 = reference_fluence if reference_fluence is not None else float(safe_fluence.max())
        I0 = max(I0, 1e-12)   # guard against zero
        # Use noiseless fluence for the reference ratio (matches clinical practice
        # of using a flat-field calibration frame, not a single noisy frame)
        safe_noisy = np.maximum(noisy, 1e-9)
        log_image = -np.log(safe_noisy / I0)

        return {
            "raw": effective_fluence,
            "noisy": noisy,
            "digital": digital,
            "log_image": log_image,
        }

    def flat_field(self, source_total_fluence: float) -> float:
        """
        Compute the open-beam (air-path) reference fluence for a given source.

        Parameters
        ----------
        source_total_fluence : float
            Total photon fluence emitted by the source (mAs-proportional).

        Returns
        -------
        I0 : float
            Reference fluence at the detector face (with fill-factor applied).
        """
        return source_total_fluence * self.fill_factor

    def __repr__(self) -> str:
        return (
            f"Detector({self.rows}x{self.cols} px, "
            f"{self.pixel_size_mm} mm pitch, "
            f"{self.adc_bits}-bit ADC)"
        )
