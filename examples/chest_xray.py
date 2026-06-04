"""
Chest X-ray Example
====================
Simulates a standard PA chest radiograph and saves a PNG image.

Usage
-----
    python examples/chest_xray.py

Output
------
    output/chest_xray.png       — composite figure (phantom + X-ray + attenuation map)
    output/chest_xray_raw.png   — raw greyscale X-ray image only (PIL PNG)
"""

from __future__ import annotations

import os
import sys

# Make the package importable when run from the project root
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import numpy as np
from PIL import Image
import matplotlib
matplotlib.use("Agg")   # non-interactive backend for saving files

from xray_sim import XRaySource, ChestPhantom, Detector, XRaySimulation, MaterialLibrary


OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "..", "output")


def run_chest_xray(
    kvp: float = 120.0,
    mas: float = 5.0,
    grid_size: int = 512,
    verbose: bool = True,
) -> dict:
    """
    Run a PA chest X-ray simulation.

    Parameters
    ----------
    kvp : float
        Tube peak voltage [kV].  120 kVp is typical for a chest PA projection.
    mas : float
        Tube loading [mAs].
    grid_size : int
        Phantom / detector pixel grid size (square).
    verbose : bool
        Print progress information.

    Returns
    -------
    result : dict
        Simulation output dictionary (see XRaySimulation.run).
    """
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    # ------------------------------------------------------------------
    # 1. X-ray source
    # ------------------------------------------------------------------
    source = XRaySource(kvp=kvp, mas=mas, filter_mm_al=3.0, n_bins=150)
    if verbose:
        print(f"Source  : {source}")
        print(f"  Mean energy : {source.mean_energy:.1f} keV")
        print(f"  Total flux  : {source.total_intensity():.4f} (mAs-normalised)")

    # ------------------------------------------------------------------
    # 2. Phantom  (25.6 cm x 25.6 cm at 0.05 cm/px)
    # ------------------------------------------------------------------
    phantom = ChestPhantom(rows=grid_size, cols=grid_size, pixel_spacing_cm=0.05)
    if verbose:
        print(f"Phantom : {phantom}")

    # ------------------------------------------------------------------
    # 3. Detector
    # ------------------------------------------------------------------
    detector = Detector(
        rows=grid_size,
        cols=grid_size,
        pixel_size_mm=0.25,
        adc_bits=14,
        fill_factor=0.85,
        readout_noise_electrons=800,
        seed=2024,
    )
    if verbose:
        print(f"Detector: {detector}")

    # ------------------------------------------------------------------
    # 4. Attenuation table sanity check
    # ------------------------------------------------------------------
    if verbose:
        lib = MaterialLibrary()
        print("\nAttenuation at 60 keV (diagnostic energy):")
        for name in ["air", "lung", "soft_tissue", "muscle", "bone"]:
            mu = lib[name].mu_at_energy(60.0)
            print(f"  {name:<15} mu = {mu:.5f} cm^-1  (density={lib[name].density} g/cm^3)")

    # ------------------------------------------------------------------
    # 5. Simulate
    # ------------------------------------------------------------------
    if verbose:
        print("\nRunning ray-tracing simulation …")

    sim = XRaySimulation(source=source, phantom=phantom, detector=detector)
    result = sim.run()

    if verbose:
        print(f"  I0 (open-beam fluence) : {result['I0']:.6f}")
        print(f"  Max log-image value    : {result['log_image'].max():.4f}")
        print(f"  Min log-image value    : {result['log_image'].min():.4f}")

    # ------------------------------------------------------------------
    # 6. Save composite visualisation
    # ------------------------------------------------------------------
    fig_path = os.path.join(OUTPUT_DIR, "chest_xray.png")
    sim.visualise(
        result,
        title=f"PA Chest X-ray Simulation  ({kvp} kVp, {mas} mAs)",
        save_path=fig_path,
        show=False,
    )
    if verbose:
        print(f"Composite figure saved: {fig_path}")

    # ------------------------------------------------------------------
    # 7. Save raw greyscale X-ray as a clean PNG
    # ------------------------------------------------------------------
    log_img = result["log_image"]
    # Normalise to [0, 255], invert (air = white, bone = dark)
    norm = (log_img - log_img.min()) / (log_img.max() - log_img.min() + 1e-12)
    inverted = 1.0 - norm
    uint8_img = (inverted * 255).clip(0, 255).astype(np.uint8)
    pil_img = Image.fromarray(uint8_img, mode="L")
    raw_path = os.path.join(OUTPUT_DIR, "chest_xray_raw.png")
    pil_img.save(raw_path)
    if verbose:
        print(f"Raw greyscale X-ray saved: {raw_path}")

    return result


if __name__ == "__main__":
    result = run_chest_xray(verbose=True)
    print("\nChest X-ray simulation complete.")
