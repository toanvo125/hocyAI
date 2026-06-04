#!/usr/bin/env python3
"""
xray_engine/render.py
======================
Command-line renderer called by Electron.

Usage:
    python render.py --projection chest_pa --kvp 120 --mas 5 --sid 180 \
                     --grid 1 --output /tmp/xray_out.png

Maps projection IDs to phantoms, applies technique quality effects,
and saves a greyscale PNG using the xray_sim physics engine.
"""

from __future__ import annotations

import argparse
import os
import sys

# Make sure xray_sim is importable from the project root
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(SCRIPT_DIR)
sys.path.insert(0, PROJECT_ROOT)

import numpy as np
from PIL import Image

from xray_sim.source import XRaySource
from xray_sim.phantom import ChestPhantom, BonePhantom
from xray_sim.detector import Detector
from xray_sim.simulation import XRaySimulation


# ---------------------------------------------------------------------------
# Optimal reference values per projection (for quality effects)
# ---------------------------------------------------------------------------
PROJECTION_PARAMS = {
    'chest_pa':        dict(phantom='chest', kvp_ideal=120, mas_ideal=5,  sid_ideal=180),
    'chest_ap':        dict(phantom='chest', kvp_ideal=110, mas_ideal=8,  sid_ideal=115),
    'chest_lateral':   dict(phantom='chest', kvp_ideal=125, mas_ideal=12, sid_ideal=180),
    'lumbar_ap':       dict(phantom='bone',  kvp_ideal=80,  mas_ideal=40, sid_ideal=100),
    'lumbar_lateral':  dict(phantom='bone',  kvp_ideal=90,  mas_ideal=60, sid_ideal=100),
    'cervical_ap':     dict(phantom='bone',  kvp_ideal=70,  mas_ideal=16, sid_ideal=115),
    'cervical_lateral':dict(phantom='bone',  kvp_ideal=75,  mas_ideal=12, sid_ideal=150),
    'knee_ap':         dict(phantom='bone',  kvp_ideal=62,  mas_ideal=8,  sid_ideal=100),
    'knee_lateral':    dict(phantom='bone',  kvp_ideal=62,  mas_ideal=8,  sid_ideal=100),
    'hand_pa':         dict(phantom='bone',  kvp_ideal=52,  mas_ideal=3,  sid_ideal=100),
    'hand_oblique':    dict(phantom='bone',  kvp_ideal=52,  mas_ideal=3,  sid_ideal=100),
    'foot_ap':         dict(phantom='bone',  kvp_ideal=58,  mas_ideal=5,  sid_ideal=100),
    'foot_oblique':    dict(phantom='bone',  kvp_ideal=58,  mas_ideal=5,  sid_ideal=100),
    'pelvis_ap':       dict(phantom='bone',  kvp_ideal=80,  mas_ideal=32, sid_ideal=100),
    'abdomen_ap':      dict(phantom='chest', kvp_ideal=80,  mas_ideal=40, sid_ideal=100),
}


def build_phantom(phantom_type: str):
    """Return a Phantom instance for the given type string."""
    if phantom_type == 'chest':
        return ChestPhantom(rows=512, cols=512, pixel_spacing_cm=0.05)
    else:
        return BonePhantom(rows=512, cols=256, pixel_spacing_cm=0.03)


def run_simulation(kvp: float, mas: float, phantom_type: str) -> np.ndarray:
    """
    Run the physics simulation and return a normalised float32 image [0,1]
    where 1 = white (air / no attenuation) and 0 = black (max attenuation).
    """
    phantom = build_phantom(phantom_type)
    rows, cols = phantom.rows, phantom.cols

    source = XRaySource(kvp=kvp, mas=mas, filter_mm_al=2.5, n_bins=150)
    detector = Detector(rows=rows, cols=cols, seed=None)  # seed=None → different noise each run

    sim = XRaySimulation(source=source, phantom=phantom, detector=detector)
    result = sim.run()

    log_img = result['log_image']   # Beer-Lambert exponent map

    # Normalise to [0, 1] and invert: air = bright, bone = dark
    lo, hi = np.percentile(log_img, 1), np.percentile(log_img, 99)
    norm = np.clip((log_img - lo) / (hi - lo + 1e-12), 0, 1)
    xray = 1.0 - norm   # invert
    return xray.astype(np.float32)


def apply_technique_effects(
    img: np.ndarray,
    kvp: float, mas: float, sid: float,
    kvp_ideal: float, mas_ideal: float, sid_ideal: float,
) -> np.ndarray:
    """
    Apply visual quality effects based on parameter deviation from ideal.
    All operations are done on the float32 image in [0, 1].
    """
    out = img.copy()

    # ── kVp effect ──────────────────────────────────────────────────────────
    # kVp controls penetrating power / contrast
    kvp_ratio = kvp / kvp_ideal
    if kvp_ratio < 0.85:
        # Too low kVp → image appears overexposed (too bright/white) because
        # low-energy photons are absorbed more, detector gets fewer counts.
        # Visually: low contrast, washed out.
        brightness_add = (0.85 - kvp_ratio) * 0.4
        out = np.clip(out + brightness_add, 0, 1)
        # Reduce contrast
        out = 0.5 + (out - 0.5) * 0.6
    elif kvp_ratio > 1.15:
        # Too high kVp → flat, low contrast image (too many photons penetrate)
        contrast_reduce = min((kvp_ratio - 1.15) * 1.2, 0.5)
        out = 0.5 + (out - 0.5) * (1.0 - contrast_reduce)
        # Slightly darken
        out = np.clip(out - contrast_reduce * 0.1, 0, 1)

    # ── mAs effect ───────────────────────────────────────────────────────────
    # mAs controls photon quantity → noise level
    mas_ratio = mas / mas_ideal
    if mas_ratio < 0.4:
        # Very low mAs → heavy Poisson noise (grainy image)
        noise_std = (1 - mas_ratio) * 0.12
        noise = np.random.normal(0, noise_std, out.shape).astype(np.float32)
        out = np.clip(out + noise, 0, 1)
    elif mas_ratio > 3.0:
        # Very high mAs → image darkens (excessive exposure darkens flat panel)
        darkening = min((mas_ratio - 3.0) * 0.05, 0.2)
        out = np.clip(out - darkening, 0, 1)
        # Also slightly reduces noise (very slight smoothing effect)
        # Simple approximation: no extra processing needed

    # ── SID effect ───────────────────────────────────────────────────────────
    # Wrong SID → magnification or sharpness changes (simplified)
    sid_ratio = sid / sid_ideal
    if abs(sid_ratio - 1.0) > 0.15:
        # Add slight blur to simulate sharpness degradation
        # Use a simple box-blur approximation
        from scipy.ndimage import uniform_filter
        blur_sigma = abs(sid_ratio - 1.0) * 3.0
        out = uniform_filter(out, size=max(1, int(blur_sigma * 2))).astype(np.float32)

    return out


def save_png(img_float: np.ndarray, output_path: str) -> None:
    """Save float32 [0,1] image as 8-bit greyscale PNG."""
    img_uint8 = (np.clip(img_float, 0, 1) * 255).astype(np.uint8)
    pil_img = Image.fromarray(img_uint8, mode='L')

    # Scale up for better display (if image is small)
    if max(pil_img.size) < 400:
        scale = 400 // max(pil_img.size)
        new_size = (pil_img.width * scale, pil_img.height * scale)
        pil_img = pil_img.resize(new_size, Image.NEAREST)

    # Add medical-style border / metadata strip
    pil_img = add_metadata_strip(pil_img, output_path)
    pil_img.save(output_path)


def add_metadata_strip(img: Image.Image, output_path: str) -> Image.Image:
    """
    Add a small black strip at the bottom with metadata text.
    This makes the output look more like a real X-ray viewer.
    """
    from PIL import ImageDraw
    strip_h = 22
    new_img = Image.new('L', (img.width, img.height + strip_h), 0)
    new_img.paste(img, (0, 0))
    # Leave the strip black — no text needed for basic version
    return new_img


def main():
    parser = argparse.ArgumentParser(description='X-ray simulation renderer')
    parser.add_argument('--projection', required=True, help='Projection ID (e.g. chest_pa)')
    parser.add_argument('--kvp', type=float, required=True)
    parser.add_argument('--mas', type=float, required=True)
    parser.add_argument('--sid', type=float, required=True)
    parser.add_argument('--grid', type=int, default=1, help='1=yes, 0=no')
    parser.add_argument('--output', required=True, help='Output PNG path')
    args = parser.parse_args()

    projection_id = args.projection.lower().replace('-', '_')

    # Look up projection params; fall back to chest if unknown
    proj_info = PROJECTION_PARAMS.get(projection_id, PROJECTION_PARAMS['chest_pa'])
    phantom_type = proj_info['phantom']
    kvp_ideal = proj_info['kvp_ideal']
    mas_ideal = proj_info['mas_ideal']
    sid_ideal = proj_info['sid_ideal']

    print(f"[render.py] projection={projection_id}, kvp={args.kvp}, mas={args.mas}, "
          f"sid={args.sid}, grid={args.grid}, phantom={phantom_type}", file=sys.stderr)

    # Run physics simulation
    img = run_simulation(kvp=args.kvp, mas=args.mas, phantom_type=phantom_type)

    # Apply technique quality effects
    img = apply_technique_effects(
        img,
        kvp=args.kvp, mas=args.mas, sid=args.sid,
        kvp_ideal=kvp_ideal, mas_ideal=mas_ideal, sid_ideal=sid_ideal,
    )

    # Save output
    os.makedirs(os.path.dirname(os.path.abspath(args.output)), exist_ok=True)
    save_png(img, args.output)
    print(f"[render.py] Saved to {args.output}", file=sys.stderr)


if __name__ == '__main__':
    main()
