"""
Phantom Module
==============
Builds 2-D material-label maps (phantoms) representing body cross-sections.

Each phantom is a 2-D NumPy integer array of shape (rows, cols) where each
pixel value is a material label (see materials.MATERIAL_LABELS).

Geometry
--------
The phantom coordinate system is defined in *physical* units (cm):
  - origin at the centre of the array
  - x increasing rightward, y increasing upward

Pixel spacing is stored in ``pixel_spacing_cm`` (e.g. 0.05 cm = 0.5 mm).
"""

from __future__ import annotations

from abc import ABC, abstractmethod

import numpy as np

from .materials import MATERIAL_LABELS


class Phantom(ABC):
    """Abstract base class for all 2-D phantoms."""

    def __init__(self, rows: int = 512, cols: int = 512, pixel_spacing_cm: float = 0.05) -> None:
        """
        Parameters
        ----------
        rows, cols : int
            Phantom grid dimensions in pixels.
        pixel_spacing_cm : float
            Physical size of one pixel in cm (isotropic).
        """
        self.rows = rows
        self.cols = cols
        self.pixel_spacing_cm = pixel_spacing_cm

        # Build coordinate grids (physical, cm), origin at centre
        cx, cy = cols / 2.0, rows / 2.0
        col_idx = np.arange(cols, dtype=np.float64)
        row_idx = np.arange(rows, dtype=np.float64)
        self._xgrid, self._ygrid = np.meshgrid(
            (col_idx - cx) * pixel_spacing_cm,
            (cy - row_idx) * pixel_spacing_cm,   # y flipped: top row = +y
        )

        # Integer label array — filled by subclasses
        self.labels: np.ndarray = np.zeros((rows, cols), dtype=np.int32)

        # Build the phantom
        self._build()

    @abstractmethod
    def _build(self) -> None:
        """Subclasses populate ``self.labels`` here."""

    # ------------------------------------------------------------------
    # Helper geometry primitives (all vectorised)
    # ------------------------------------------------------------------

    def _ellipse_mask(
        self,
        cx: float, cy: float,
        rx: float, ry: float,
        angle_deg: float = 0.0,
    ) -> np.ndarray:
        """
        Return boolean mask for pixels inside an axis-aligned or rotated ellipse.

        Parameters
        ----------
        cx, cy : float   Centre in physical cm (phantom frame).
        rx, ry : float   Semi-axes in cm.
        angle_deg : float  Rotation CCW from x-axis.
        """
        theta = np.deg2rad(angle_deg)
        dx = self._xgrid - cx
        dy = self._ygrid - cy
        xr = dx * np.cos(theta) + dy * np.sin(theta)
        yr = -dx * np.sin(theta) + dy * np.cos(theta)
        return (xr / rx) ** 2 + (yr / ry) ** 2 <= 1.0

    def _circle_mask(self, cx: float, cy: float, r: float) -> np.ndarray:
        return self._ellipse_mask(cx, cy, r, r)

    def _fill(self, mask: np.ndarray, material_name: str) -> None:
        """Overwrite masked pixels with the given material label."""
        self.labels[mask] = MATERIAL_LABELS[material_name]

    # ------------------------------------------------------------------
    # Properties
    # ------------------------------------------------------------------

    @property
    def physical_width_cm(self) -> float:
        return self.cols * self.pixel_spacing_cm

    @property
    def physical_height_cm(self) -> float:
        return self.rows * self.pixel_spacing_cm

    def __repr__(self) -> str:
        return (
            f"{self.__class__.__name__}("
            f"{self.rows}x{self.cols} px, "
            f"{self.physical_width_cm:.1f}x{self.physical_height_cm:.1f} cm)"
        )


# ---------------------------------------------------------------------------
# Chest phantom
# ---------------------------------------------------------------------------

class ChestPhantom(Phantom):
    """
    Simplified PA (posterior-anterior) chest phantom.

    Anatomy represented:
    - Thorax outline : large soft-tissue ellipse
    - Subcutaneous fat layer (slightly smaller ellipse)
    - Two lungs : air-filled ellipses (low attenuation)
    - Heart : blood-filled ellipse (slightly left of centre)
    - Ribs : thin bone ellipses (6 pairs, symmetric)
    - Spine : bone rectangle in the centre-back
    - Diaphragm / muscle strips at the base
    """

    def _build(self) -> None:
        # --- Background: air ---
        self.labels[:] = MATERIAL_LABELS["air"]

        # --- Thorax body outline: soft tissue ellipse ---
        body_rx, body_ry = 11.0, 14.0
        self._fill(self._ellipse_mask(0, 0, body_rx, body_ry), "soft_tissue")

        # --- Subcutaneous fat ring (slightly smaller ellipse overwrites centre) ---
        fat_rx, fat_ry = 10.2, 13.2
        self._fill(self._ellipse_mask(0, 0, fat_rx, fat_ry), "fat")

        # --- Chest wall muscle (inner soft-tissue, slightly smaller than fat) ---
        muscle_rx, muscle_ry = 9.4, 12.4
        self._fill(self._ellipse_mask(0, 0, muscle_rx, muscle_ry), "soft_tissue")

        # --- Lung field: inner air region (main lung parenchyma) ---
        # Right lung
        self._fill(self._ellipse_mask( 3.5,  1.0, 5.0, 8.0, angle_deg=5),  "lung")
        # Left lung
        self._fill(self._ellipse_mask(-3.5,  1.0, 4.5, 7.5, angle_deg=-5), "lung")

        # --- Heart: centred slightly left, blood-density ---
        self._fill(self._ellipse_mask(-1.2, -1.5, 3.2, 4.0, angle_deg=15), "blood")

        # --- Major vessels (aorta stub) ---
        self._fill(self._circle_mask(0.0, 2.5, 1.0), "blood")

        # --- Spine: bone column at centre-back ---
        spine_mask = self._ellipse_mask(0.0, -9.5, 1.5, 3.5)
        self._fill(spine_mask, "bone")

        # --- Ribs: 6 pairs, modelled as small bone ellipses ---
        rib_heights = [8.5, 6.5, 4.5, 2.5, 0.0, -2.5]
        rib_offsets = [5.5, 6.5, 7.5, 8.5, 9.0, 9.0]
        for y_centre, x_offset in zip(rib_heights, rib_offsets):
            for side in (+1, -1):
                self._fill(
                    self._ellipse_mask(
                        side * x_offset, y_centre,
                        rx=2.2, ry=0.55, angle_deg=side * 15,
                    ),
                    "bone",
                )

        # --- Sternum: bone strip at front centre ---
        self._fill(self._ellipse_mask(0.0, 6.0, 0.7, 3.5), "bone")

        # --- Clavicles: two short bone bars at the top ---
        for side in (+1, -1):
            self._fill(
                self._ellipse_mask(side * 4.5, 10.5, rx=3.8, ry=0.5, angle_deg=side * 10),
                "bone",
            )

        # --- Diaphragm: muscle band at base of lungs ---
        diaphragm_mask = (
            self._ellipse_mask(0, -4.5, 9.0, 1.5) &
            ~self._ellipse_mask(0, -4.5, 8.2, 1.1)
        )
        self._fill(diaphragm_mask, "muscle")

        # --- Trachea / carina: air column ---
        self._fill(self._ellipse_mask(0.0, 5.0, 0.6, 3.0), "air")

        # Restore lung over trachea where they overlap
        self._fill(
            self._ellipse_mask(0, 5.0, 0.6, 3.0) &
            (self._ygrid < 4.5),
            "air",
        )


# ---------------------------------------------------------------------------
# Bone / hand phantom
# ---------------------------------------------------------------------------

class BonePhantom(Phantom):
    """
    Simplified dorsal (PA) hand / forearm phantom.

    Anatomy:
    - Skin / soft tissue outline (narrow ellipse — forearm cross-section)
    - Five metacarpal bones (narrow bone ellipses)
    - Phalanges: proximal + distal for each finger
    - Thumb metacarpal + proximal phalanx
    - Interosseous muscle filling
    - Subcutaneous fat layer
    """

    def __init__(self, rows: int = 512, cols: int = 256, pixel_spacing_cm: float = 0.03) -> None:
        super().__init__(rows=rows, cols=cols, pixel_spacing_cm=pixel_spacing_cm)

    def _build(self) -> None:
        self.labels[:] = MATERIAL_LABELS["air"]

        # --- Hand / forearm outline ---
        self._fill(self._ellipse_mask(0, 0, 3.5, 7.5), "soft_tissue")

        # Subcutaneous fat layer (inner ellipse overwrites)
        self._fill(self._ellipse_mask(0, 0, 3.1, 7.1), "fat")

        # Muscle fills interior
        self._fill(self._ellipse_mask(0, 0, 2.6, 6.6), "muscle")

        # --- Metacarpals (5 bones, arranged laterally) ---
        # Positions: x from -2 to +2 cm (step 1 cm), y centred slightly below
        metacarpal_y = -1.0
        metacarpal_length = 3.2
        metacarpal_width = 0.28
        finger_x = np.linspace(-1.8, 1.8, 5)
        for x in finger_x:
            self._fill(
                self._ellipse_mask(x, metacarpal_y, metacarpal_width, metacarpal_length),
                "bone",
            )

        # --- Proximal phalanges ---
        prox_y = metacarpal_y + metacarpal_length + 0.6
        prox_length = 1.8
        for x in finger_x:
            self._fill(
                self._ellipse_mask(x, prox_y, metacarpal_width * 0.85, prox_length),
                "bone",
            )

        # --- Middle phalanges (not on thumb) ---
        mid_y = prox_y + prox_length + 0.4
        mid_length = 1.2
        for x in finger_x[1:]:   # skip thumb position
            self._fill(
                self._ellipse_mask(x, mid_y, metacarpal_width * 0.75, mid_length),
                "bone",
            )

        # --- Distal phalanges ---
        dist_y = mid_y + mid_length + 0.3
        dist_length = 0.9
        for x in finger_x[1:]:
            self._fill(
                self._ellipse_mask(x, dist_y, metacarpal_width * 0.65, dist_length),
                "bone",
            )

        # --- Thumb (wider, angled) ---
        thumb_x = finger_x[0] - 1.2
        self._fill(self._ellipse_mask(thumb_x, metacarpal_y - 0.8, 0.32, 2.0, angle_deg=20), "bone")
        self._fill(self._ellipse_mask(thumb_x - 0.3, metacarpal_y + 1.6, 0.28, 1.4, angle_deg=15), "bone")

        # --- Wrist / carpal bones (proximal end) ---
        carpal_positions = [(-1.5, -5.0), (-0.5, -5.2), (0.5, -5.2), (1.5, -5.0)]
        for cx, cy in carpal_positions:
            self._fill(self._ellipse_mask(cx, cy, 0.55, 0.50), "bone")

        # --- Joint cartilage between metacarpals and phalanges ---
        for x in finger_x:
            jy = metacarpal_y + metacarpal_length + 0.1
            self._fill(self._circle_mask(x, jy, 0.22), "cartilage")

        # --- Nail plates (superficial, distal end) ---
        nail_y = dist_y + dist_length + 0.1
        for x in finger_x[1:]:
            self._fill(self._ellipse_mask(x, nail_y, 0.30, 0.15), "bone")
