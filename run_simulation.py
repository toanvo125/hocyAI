#!/usr/bin/env python3
"""
run_simulation.py — Main Entry Point
=====================================
Runs both the chest X-ray and bone/hand X-ray simulations, then produces a
combined summary figure comparing the two simulations.

Usage
-----
    python run_simulation.py              # default settings
    python run_simulation.py --fast       # 256x256 grid for quick testing
    python run_simulation.py --no-show    # suppress interactive display
"""

from __future__ import annotations

import argparse
import os
import sys
import time

import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from PIL import Image


OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "output")


def print_banner() -> None:
    banner = r"""
  ╔══════════════════════════════════════════════════════╗
  ║       X-RAY PHYSICS SIMULATION  (Beer-Lambert)       ║
  ║       I = I₀ · exp( -∑ μᵢ · dᵢ )                    ║
  ╚══════════════════════════════════════════════════════╝
"""
    print(banner)


def run_all(fast: bool = False, show: bool = False) -> None:
    """
    Execute chest and bone simulations, print a physics summary,
    and produce a combined output figure.

    Parameters
    ----------
    fast : bool
        Use a smaller grid (256x256) for faster execution.
    show : bool
        Display interactive matplotlib windows after saving.
    """
    from xray_sim import (
        XRaySource, ChestPhantom, BonePhantom,
        Detector, XRaySimulation, MaterialLibrary,
    )

    os.makedirs(OUTPUT_DIR, exist_ok=True)
    grid = 256 if fast else 512

    # ==================================================================
    # Physics overview
    # ==================================================================
    print_banner()
    lib = MaterialLibrary()
    print("=" * 60)
    print("MATERIAL ATTENUATION COEFFICIENTS (μ = ρ · μ/ρ)")
    print("=" * 60)
    energies_to_check = [30, 60, 80, 100]
    header = f"{'Material':<18}" + "".join(f"{e:>8} keV" for e in energies_to_check)
    print(header)
    print("-" * len(header))
    for name in ["air", "lung", "fat", "soft_tissue", "muscle", "cartilage", "blood", "bone"]:
        mat = lib[name]
        vals = "".join(f"{mat.mu_at_energy(e):>11.4f}" for e in energies_to_check)
        print(f"  {name:<16}{vals}   cm⁻¹")
    print()
    bone_60 = lib["bone"].mu_at_energy(60)
    tissue_60 = lib["soft_tissue"].mu_at_energy(60)
    print(f"  Bone / soft-tissue contrast at 60 keV: {bone_60/tissue_60:.1f}x")
    print(f"  (Realistic range: 8-12x at diagnostic energies)\n")

    # ==================================================================
    # Chest X-ray
    # ==================================================================
    print("=" * 60)
    print("SIMULATION 1 — PA CHEST X-RAY")
    print("=" * 60)
    from examples.chest_xray import run_chest_xray
    t0 = time.perf_counter()
    chest_result = run_chest_xray(kvp=120, mas=5, grid_size=grid, verbose=True)
    t1 = time.perf_counter()
    print(f"  Elapsed: {t1-t0:.2f} s\n")

    # ==================================================================
    # Bone X-ray
    # ==================================================================
    print("=" * 60)
    print("SIMULATION 2 — HAND BONE X-RAY")
    print("=" * 60)
    from examples.bone_xray import run_bone_xray
    t0 = time.perf_counter()
    bone_result = run_bone_xray(kvp=60, mas=3, verbose=True)
    t1 = time.perf_counter()
    print(f"  Elapsed: {t1-t0:.2f} s\n")

    # ==================================================================
    # Combined summary figure
    # ==================================================================
    _make_summary_figure(chest_result, bone_result, show=show)

    print("=" * 60)
    print("ALL SIMULATIONS COMPLETE")
    print(f"Output files in: {os.path.abspath(OUTPUT_DIR)}/")
    for fname in sorted(os.listdir(OUTPUT_DIR)):
        if fname.endswith(".png"):
            fpath = os.path.join(OUTPUT_DIR, fname)
            size_kb = os.path.getsize(fpath) / 1024
            print(f"  {fname:<35} ({size_kb:.0f} KB)")
    print("=" * 60)


def _make_summary_figure(chest_result: dict, bone_result: dict, show: bool = False) -> None:
    """Create a 2x3 summary figure comparing both simulations."""
    fig, axes = plt.subplots(2, 3, figsize=(18, 11))
    fig.suptitle(
        "X-ray Physics Simulation Summary\n"
        "Beer-Lambert Law: I = I₀ · exp(−∑ μᵢ dᵢ)",
        fontsize=14, fontweight="bold", y=0.98,
    )

    def _xray_display(log_img):
        norm = (log_img - log_img.min()) / (log_img.max() - log_img.min() + 1e-12)
        return 1.0 - norm

    # --- Row 0: Chest ---
    chest_imgs = [
        Image.open(os.path.join(OUTPUT_DIR, "chest_xray_raw.png")),
    ]
    # Chest X-ray (greyscale)
    axes[0, 0].imshow(np.array(chest_imgs[0]), cmap="gray", aspect="equal")
    axes[0, 0].set_title("PA Chest X-ray  (120 kVp, 5 mAs)", fontsize=11, fontweight="bold")
    axes[0, 0].axis("off")

    # Chest log-image with colormap
    im1 = axes[0, 1].imshow(chest_result["log_image"], cmap="bone", aspect="equal")
    axes[0, 1].set_title("Chest — Beer-Lambert exponent map", fontsize=11)
    axes[0, 1].axis("off")
    plt.colorbar(im1, ax=axes[0, 1], fraction=0.046, pad=0.04, label="∑μᵢdᵢ [cm⁻¹·cm]")

    # Chest projection profile (central horizontal line)
    cx_proj = chest_result["projection"]
    mid_row = cx_proj.shape[0] // 2
    axes[0, 2].plot(cx_proj[mid_row, :], color="steelblue", linewidth=1.5)
    axes[0, 2].set_title("Chest — Transmitted fluence profile (mid-row)", fontsize=11)
    axes[0, 2].set_xlabel("Detector column (pixel)")
    axes[0, 2].set_ylabel("Transmitted fluence (arb.)")
    axes[0, 2].grid(True, alpha=0.3)
    axes[0, 2].fill_between(range(cx_proj.shape[1]), cx_proj[mid_row, :], alpha=0.2, color="steelblue")

    # --- Row 1: Bone ---
    bone_imgs = [
        Image.open(os.path.join(OUTPUT_DIR, "bone_xray_raw.png")),
    ]
    axes[1, 0].imshow(np.array(bone_imgs[0]), cmap="gray", aspect="equal")
    axes[1, 0].set_title("Hand Bone X-ray  (60 kVp, 3 mAs)", fontsize=11, fontweight="bold")
    axes[1, 0].axis("off")

    im2 = axes[1, 1].imshow(bone_result["log_image"], cmap="bone", aspect="equal")
    axes[1, 1].set_title("Hand — Beer-Lambert exponent map", fontsize=11)
    axes[1, 1].axis("off")
    plt.colorbar(im2, ax=axes[1, 1], fraction=0.046, pad=0.04, label="∑μᵢdᵢ [cm⁻¹·cm]")

    # Bone vertical profile through a finger column
    bn_proj = bone_result["projection"]
    mid_col = bn_proj.shape[1] // 2
    axes[1, 2].plot(bn_proj[:, mid_col], color="saddlebrown", linewidth=1.5)
    axes[1, 2].set_title("Hand — Transmitted fluence profile (mid-column)", fontsize=11)
    axes[1, 2].set_xlabel("Detector row (pixel)")
    axes[1, 2].set_ylabel("Transmitted fluence (arb.)")
    axes[1, 2].grid(True, alpha=0.3)
    axes[1, 2].fill_between(range(bn_proj.shape[0]), bn_proj[:, mid_col], alpha=0.2, color="saddlebrown")

    plt.tight_layout(rect=[0, 0, 1, 0.95])
    summary_path = os.path.join(OUTPUT_DIR, "summary.png")
    fig.savefig(summary_path, dpi=150, bbox_inches="tight")
    print(f"\nSummary figure saved: {summary_path}")

    if show:
        plt.show()
    else:
        plt.close(fig)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="X-ray physics simulation using Beer-Lambert law."
    )
    parser.add_argument(
        "--fast", action="store_true",
        help="Use 256x256 grid for faster execution (lower quality).",
    )
    parser.add_argument(
        "--show", action="store_true",
        help="Display interactive matplotlib windows (requires a display).",
    )
    args = parser.parse_args()

    run_all(fast=args.fast, show=args.show)


if __name__ == "__main__":
    main()
