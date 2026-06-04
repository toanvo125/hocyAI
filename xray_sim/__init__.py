"""
X-ray Physics Simulation Package
=================================
Simulates the physical process of X-ray imaging using the Beer-Lambert law.

Modules
-------
source      : X-ray tube source with energy spectrum (tungsten anode)
materials   : Tissue material properties and attenuation coefficients
phantom     : 2D geometric phantoms representing body cross-sections
detector    : Flat-panel detector with noise modeling
simulation  : Main ray-tracing simulation engine
"""

from .source import XRaySource
from .materials import Material, MaterialLibrary, MATERIAL_LABELS, LABEL_TO_MATERIAL
from .phantom import Phantom, ChestPhantom, BonePhantom
from .detector import Detector
from .simulation import XRaySimulation

__all__ = [
    "XRaySource",
    "Material",
    "MaterialLibrary",
    "MATERIAL_LABELS",
    "LABEL_TO_MATERIAL",
    "Phantom",
    "ChestPhantom",
    "BonePhantom",
    "Detector",
    "XRaySimulation",
]

__version__ = "1.0.0"
