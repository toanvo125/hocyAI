"""
Bone / Hand X-ray Example
==========================
Simulates a dorsal (PA) hand radiograph — the classic first X-ray image.

Usage
-----
    python examples/bone_xray.py

Output
------
    output/bone_xray.png       — composite figure (phantom + X-ray + attenuation map)
    output/bone_xray_raw.png   — raw greyscale X-ray (PIL PNG)
"""

from __future__ import annotations

import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import numpy as np
from PIL import Image
import matplotlib
matplotlib.use("Agg")

from xray_sim import XRaySource, BonePhantom, Detector, XRaySimulation, MaterialLibrary


OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "..", "output")


def run_bone_xray(
    kvp: float = 60.0,
    mas: float = 3.0,
    verbose: bool = True,
) -> dict:
    """
    Run a hand bone X-ray simulation.

    Parameters
    ----------
    kvp : float
        Tube voltage [kV].  60 kVp gives better soft-tissue / bone contrast
        for extremity imaging.
    mas : float
        Tube loading [mAs].
    verbose : bool
        Print progress information.

    Returns
    -------
    result : dict
        Simulation output dictionary.
    """
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    # ------------------------------------------------------------------
    # 1. X-ray source — lower kVp for better bone contrast
    # ------------------------------------------------------------------
    source = XRaySource(kvp=kvp, mas=mas, filter_mm_al=1.5, n_bins=100)
    if verbose:
        print(f"Source  : {source}")
        print(f"  Mean energy : {source.mean_energy:.1f} keV")

    # ------------------------------------------------------------------
    # 2. Hand phantom (512 rows x 256 cols, 0.03 cm/px = 0.3 mm)
    # ------------------------------------------------------------------
    phantom = BonePhantom(rows=512, cols=256, pixel_spacing_cm=0.03)
    if verbose:
        print(f"Phantom : {phantom}")

    # ------------------------------------------------------------------
    # 3. Detector — small high-resolution panel for extremity imaging
    # ------------------------------------------------------------------
    detector = Detector(
        rows=512,
        cols=256,
        pixel_size_mm=0.1,    # 100 µm — high-res extremity detector
        adc_bits=14,
        fill_factor=0.90,
        readout_noise_electrons=500,
        seed=1776,
    )
    if verbose:
        print(f"Detector: {detector}")

    # ------------------------------------------------------------------
    # 4. Attenuation contrast check at 40 keV
    # ------------------------------------------------------------------
    if verbose:
        lib = MaterialLibrary()
        print("\nAttenuation at 40 keV (bone imaging):")
        for name in ["air", "soft_tissue", "fat", "muscle", "cartilage", "bone"]:
            mu = lib[name].mu_at_energy(40.0)
            print(f"  {name:<15} mu = {mu:.5f} cm^-1")
        bone_mu = lib["bone"].mu_at_energy(40.0)
        tissue_mu = lib["soft_tissue"].mu_at_energy(40.0)
        print(f"\n  Bone / soft-tissue contrast ratio at 40 keV: {bone_mu/tissue_mu:.1f}x")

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

    # ------------------------------------------------------------------
    # 6. Save composite visualisation
    # ------------------------------------------------------------------
    fig_path = os.path.join(OUTPUT_DIR, "bone_xray.png")
    sim.visualise(
        result,
        title=f"Hand Bone X-ray Simulation  ({kvp} kVp, {mas} mAs)",
        save_path=fig_path,
        show=False,
    )
    if verbose:
        print(f"Composite figure saved: {fig_path}")

    # ------------------------------------------------------------------
    # 7. Save raw greyscale image
    # ------------------------------------------------------------------
    log_img = result["log_image"]
    norm = (log_img - log_img.min()) / (log_img.max() - log_img.min() + 1e-12)
    inverted = 1.0 - norm
    uint8_img = (inverted * 255).clip(0, 255).astype(np.uint8)
    pil_img = Image.fromarray(uint8_img, mode="L")
    raw_path = os.path.join(OUTPUT_DIR, "bone_xray_raw.png")
    pil_img.save(raw_path)
    if verbose:
        print(f"Raw greyscale X-ray saved: {raw_path}")

    return result


if __name__ == "__main__":
    result = run_bone_xray(verbose=True)
    print("\nBone X-ray simulation complete.")
