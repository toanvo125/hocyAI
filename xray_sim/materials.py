"""
Material Properties Module
===========================
Defines tissue and material types used in the phantom.

Each material stores:
  - density (g/cm^3)
  - tabulated mass attenuation coefficients mu/rho (cm^2/g) at NIST energies
  - a fast interpolation method returning mu (cm^{-1}) at arbitrary keV values

Attenuation data is sourced from NIST XCOM (https://physics.nist.gov/xcom)
for the diagnostic energy range 10–150 keV.

Linear attenuation coefficient
-------------------------------
    mu (cm^{-1}) = rho (g/cm^3) * (mu/rho) (cm^2/g)

Beer-Lambert law
----------------
    I = I0 * exp(-sum_i(mu_i * d_i))
where d_i is the path length (cm) through material i.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict

import numpy as np


# ---------------------------------------------------------------------------
# NIST XCOM tabulated data — energies in keV, mu/rho in cm^2/g
# ---------------------------------------------------------------------------
# Source: NIST XCOM Photon Cross Sections Database
# Total attenuation with coherent scattering.

_NIST_ENERGIES_KEV = np.array([
    10, 15, 20, 30, 40, 50, 60, 70, 80, 100, 120, 150
], dtype=float)

# Each row: [10, 15, 20, 30, 40, 50, 60, 70, 80, 100, 120, 150] keV

_MU_RHO_DATA: Dict[str, np.ndarray] = {
    # -----------------------------------------------------------------------
    # Air (dry, near sea level)  rho = 0.001205 g/cm^3
    # -----------------------------------------------------------------------
    "air": np.array([
        4.742, 1.334, 0.5389, 0.1537, 0.08685, 0.06297,
        0.05120, 0.04453, 0.04007, 0.03541, 0.03256, 0.02998
    ]),
    # -----------------------------------------------------------------------
    # Lung tissue (ICRU-44)  rho = 0.26 g/cm^3  (inflated)
    # -----------------------------------------------------------------------
    "lung": np.array([
        5.052, 1.422, 0.5756, 0.1642, 0.09276, 0.06726,
        0.05467, 0.04754, 0.04281, 0.03787, 0.03484, 0.03212
    ]),
    # -----------------------------------------------------------------------
    # Soft tissue (ICRU-44)  rho = 1.06 g/cm^3
    # -----------------------------------------------------------------------
    "soft_tissue": np.array([
        5.028, 1.414, 0.5726, 0.1630, 0.09205, 0.06666,
        0.05415, 0.04706, 0.04238, 0.03748, 0.03448, 0.03179
    ]),
    # -----------------------------------------------------------------------
    # Muscle (ICRU-44)  rho = 1.05 g/cm^3
    # -----------------------------------------------------------------------
    "muscle": np.array([
        5.072, 1.426, 0.5773, 0.1644, 0.09275, 0.06716,
        0.05457, 0.04743, 0.04271, 0.03776, 0.03474, 0.03204
    ]),
    # -----------------------------------------------------------------------
    # Compact bone (ICRU-44)  rho = 1.92 g/cm^3
    # -----------------------------------------------------------------------
    "bone": np.array([
        19.86, 5.848, 2.368, 0.6534, 0.3526, 0.2368,
        0.1820, 0.1506, 0.1283, 0.1007, 0.08464, 0.06934
    ]),
    # -----------------------------------------------------------------------
    # Cartilage  rho = 1.10 g/cm^3
    # -----------------------------------------------------------------------
    "cartilage": np.array([
        6.230, 1.771, 0.7178, 0.2027, 0.1137, 0.08163,
        0.06602, 0.05721, 0.05139, 0.04524, 0.04148, 0.03814
    ]),
    # -----------------------------------------------------------------------
    # Blood  rho = 1.06 g/cm^3
    # -----------------------------------------------------------------------
    "blood": np.array([
        5.220, 1.470, 0.5961, 0.1697, 0.09574, 0.06931,
        0.05631, 0.04893, 0.04408, 0.03901, 0.03589, 0.03313
    ]),
    # -----------------------------------------------------------------------
    # Fat / adipose tissue  rho = 0.95 g/cm^3
    # -----------------------------------------------------------------------
    "fat": np.array([
        4.196, 1.177, 0.4761, 0.1359, 0.07710, 0.05623,
        0.04592, 0.04006, 0.03620, 0.03213, 0.02963, 0.02737
    ]),
}

# Tissue densities in g/cm^3
_DENSITIES: Dict[str, float] = {
    "air":         0.001205,
    "lung":        0.26,       # inflated lung
    "soft_tissue": 1.06,
    "muscle":      1.05,
    "bone":        1.92,
    "cartilage":   1.10,
    "blood":       1.06,
    "fat":         0.95,
}

# Integer label assigned to each material (used in phantom arrays)
MATERIAL_LABELS: Dict[str, int] = {
    "air":         0,
    "lung":        1,
    "soft_tissue": 2,
    "muscle":      3,
    "bone":        4,
    "cartilage":   5,
    "blood":       6,
    "fat":         7,
}

LABEL_TO_MATERIAL: Dict[int, str] = {v: k for k, v in MATERIAL_LABELS.items()}

# Display colours for phantom visualisation (RGB 0-1)
MATERIAL_COLORS: Dict[str, tuple] = {
    "air":         (0.05, 0.05, 0.10),
    "lung":        (0.30, 0.55, 0.80),
    "soft_tissue": (0.85, 0.65, 0.55),
    "muscle":      (0.75, 0.30, 0.30),
    "bone":        (0.95, 0.95, 0.85),
    "cartilage":   (0.80, 0.85, 0.70),
    "blood":       (0.80, 0.10, 0.10),
    "fat":         (0.98, 0.88, 0.60),
}


@dataclass
class Material:
    """
    Represents a single tissue/material type.

    Attributes
    ----------
    name : str
        Human-readable material identifier.
    density : float
        Mass density in g/cm^3.
    label : int
        Integer label used in phantom arrays.
    color : tuple[float, float, float]
        RGB colour for visualisation (values 0–1).
    """

    name: str
    density: float
    label: int
    color: tuple = field(default=(0.5, 0.5, 0.5))
    _mu_rho: np.ndarray = field(default=None, repr=False)

    def mu_at_energy(self, energy_kev: float | np.ndarray) -> float | np.ndarray:
        """
        Return linear attenuation coefficient mu (cm^{-1}) at given energy.

        Parameters
        ----------
        energy_kev : float or array-like
            Photon energy in keV.

        Returns
        -------
        mu : float or np.ndarray
            Linear attenuation coefficient in cm^{-1}.
        """
        mu_rho = np.interp(
            energy_kev,
            _NIST_ENERGIES_KEV,
            self._mu_rho,
            left=self._mu_rho[0],
            right=self._mu_rho[-1],
        )
        return mu_rho * self.density

    def mu_at_energies(self, energies: np.ndarray) -> np.ndarray:
        """Vectorised version of mu_at_energy for an array of energies."""
        mu_rho = np.interp(
            energies,
            _NIST_ENERGIES_KEV,
            self._mu_rho,
            left=self._mu_rho[0],
            right=self._mu_rho[-1],
        )
        return mu_rho * self.density

    def __repr__(self) -> str:
        return (
            f"Material(name={self.name!r}, density={self.density} g/cm^3, "
            f"mu(60keV)={self.mu_at_energy(60):.4f} cm^-1)"
        )


class MaterialLibrary:
    """
    Container for all available materials.

    Usage
    -----
    >>> lib = MaterialLibrary()
    >>> bone = lib["bone"]
    >>> mu = bone.mu_at_energy(60)   # cm^{-1} at 60 keV
    """

    def __init__(self) -> None:
        self._materials: Dict[str, Material] = {}
        for name, mu_rho_table in _MU_RHO_DATA.items():
            mat = Material(
                name=name,
                density=_DENSITIES[name],
                label=MATERIAL_LABELS[name],
                color=MATERIAL_COLORS.get(name, (0.5, 0.5, 0.5)),
                _mu_rho=mu_rho_table,
            )
            self._materials[name] = mat

    def __getitem__(self, name: str) -> Material:
        if name not in self._materials:
            available = ", ".join(sorted(self._materials))
            raise KeyError(f"Unknown material {name!r}. Available: {available}")
        return self._materials[name]

    def __contains__(self, name: str) -> bool:
        return name in self._materials

    def names(self) -> list[str]:
        """Return list of all available material names."""
        return list(self._materials.keys())

    def by_label(self, label: int) -> Material:
        """Look up a material by its integer label."""
        name = LABEL_TO_MATERIAL.get(label)
        if name is None:
            raise KeyError(f"No material with label {label}.")
        return self._materials[name]

    def build_mu_table(self, energies: np.ndarray) -> np.ndarray:
        """
        Build a 2-D attenuation table for all materials.

        Parameters
        ----------
        energies : np.ndarray, shape (E,)
            Energy values in keV.

        Returns
        -------
        mu_table : np.ndarray, shape (n_materials, E)
            mu_table[label, :] = linear attenuation coefficients for material
            with that label at each energy.
        """
        n_labels = max(MATERIAL_LABELS.values()) + 1
        mu_table = np.zeros((n_labels, len(energies)), dtype=np.float64)
        for name, mat in self._materials.items():
            mu_table[mat.label, :] = mat.mu_at_energies(energies)
        return mu_table

    def __repr__(self) -> str:
        return f"MaterialLibrary({list(self._materials.keys())})"
