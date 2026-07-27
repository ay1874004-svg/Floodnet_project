"""
model_utils.py
==============
Inference utilities for the FloodNet backend.

Design: the API is meant to be runnable and demonstrable end-to-end even before a full
GPU training run of the U-Net (which requires the ~4GB FloodNet dataset the student
downloads separately, per data/prepare_data.py).

- If a trained PyTorch checkpoint exists at CHECKPOINT_PATH, it is loaded and used for
  real segmentation inference (this is what should be used for the actual submission
  once training is complete).
- Otherwise, the service falls back to a documented HSV color-thresholding heuristic
  that approximates flood-water detection, so the frontend/backend/API contract can be
  built, tested, and demoed without requiring a trained model to be present.

Both paths return the same output contract: a per-pixel class-id map over the 10
FloodNet classes, so the rest of the API/frontend code does not need to change when
you plug in the trained model.
"""
import os
from pathlib import Path

import cv2
import numpy as np

CLASS_NAMES = ["Background", "Building-Flooded", "Building-Non-Flooded", "Road-Flooded",
               "Road-Non-Flooded", "Water", "Tree", "Vehicle", "Pool", "Grass"]

# BGR display colors per class (for the overlay PNG)
CLASS_COLORS = {
    0: (40, 40, 40),        # Background - dark grey
    1: (0, 0, 255),         # Building-Flooded - red
    2: (180, 130, 70),      # Building-Non-Flooded - steel blue-ish
    3: (0, 128, 255),       # Road-Flooded - orange
    4: (140, 140, 140),     # Road-Non-Flooded - grey
    5: (255, 0, 0),         # Water - blue
    6: (0, 130, 0),         # Tree - green
    7: (0, 255, 255),       # Vehicle - yellow
    8: (255, 255, 0),       # Pool - cyan
    9: (0, 200, 100),       # Grass - light green
}

FLOOD_CLASS_IDS = {1, 3, 5}  # Building-Flooded, Road-Flooded, Water

CHECKPOINT_PATH = Path(os.environ.get("FLOODNET_CHECKPOINT", Path(__file__).parent / "checkpoints" / "best.pt"))


class BaseSegmenter:
    def predict(self, image_bgr: np.ndarray) -> np.ndarray:
        """Return an (H, W) int array of class ids in [0, 9]."""
        raise NotImplementedError

    @property
    def mode(self) -> str:
        raise NotImplementedError


class TorchSegmenter(BaseSegmenter):
    """Wraps the trained U-Net (model/model.py) for real inference."""

    def __init__(self, checkpoint_path: Path):
        import torch
        import sys
        sys.path.append(str(Path(__file__).parent.parent / "model"))
        from model import build_model  # noqa

        self.torch = torch
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.net = build_model(num_classes=len(CLASS_NAMES))
        self.net.load_state_dict(torch.load(checkpoint_path, map_location=self.device))
        self.net.to(self.device).eval()
        self.mean = np.array([0.485, 0.456, 0.406])
        self.std = np.array([0.229, 0.224, 0.225])

    @property
    def mode(self) -> str:
        return "trained_model"

    def predict(self, image_bgr: np.ndarray) -> np.ndarray:
        img = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2RGB).astype(np.float32) / 255.0
        img = (img - self.mean) / self.std
        tensor = self.torch.from_numpy(img.transpose(2, 0, 1)).float().unsqueeze(0).to(self.device)
        with self.torch.no_grad():
            logits = self.net(tensor)
            pred = logits.argmax(1).squeeze(0).cpu().numpy()
        return pred.astype(np.uint8)


class HeuristicSegmenter(BaseSegmenter):
    """
    Demo-mode fallback (no trained weights required).

    Approximates the FloodNet classes using classical computer-vision cues so the API
    contract, backend, and frontend can be fully exercised without a GPU or the full
    dataset. This is NOT a substitute for the trained model and is clearly labeled as
    'demo_heuristic' in every API response so it is never mistaken for real model output.

    Heuristic used:
      - Water: HSV hue in the blue/cyan band with reasonably high saturation.
      - Vegetation (Tree/Grass): green-dominant hue band, split into Tree vs Grass by
        texture (local variance -- trees have higher local contrast/canopy texture).
      - Built-up (Building/Road): low-saturation, grey/brown pixels, split into
        Building vs Road by shape compactness of the connected component.
      - Flooded variant of Building/Road: assigned when the component is adjacent to a
        detected Water region (a flooded structure is one that touches flood water).
    """

    @property
    def mode(self) -> str:
        return "demo_heuristic"

    def predict(self, image_bgr: np.ndarray) -> np.ndarray:
        h, w = image_bgr.shape[:2]
        hsv = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2HSV)
        hue, sat, val = hsv[..., 0], hsv[..., 1], hsv[..., 2]

        water_mask = ((hue >= 85) & (hue <= 135) & (sat > 40) & (val > 20)).astype(np.uint8)
        water_mask = cv2.morphologyEx(water_mask, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))

        green_mask = ((hue >= 35) & (hue <= 85) & (sat > 30)).astype(np.uint8)
        gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)
        local_var = cv2.Laplacian(gray, cv2.CV_32F)
        local_var = cv2.GaussianBlur(np.abs(local_var), (9, 9), 0)
        tree_mask = (green_mask & (local_var > np.percentile(local_var, 60))).astype(np.uint8)
        grass_mask = (green_mask & ~tree_mask.astype(bool)).astype(np.uint8)

        builtup_mask = (~water_mask.astype(bool) & ~green_mask.astype(bool)).astype(np.uint8)

        # Split built-up into road vs building by local shape: roads are elongated,
        # low-height connected components; buildings are more compact/blocky.
        num, labels, stats, _ = cv2.connectedComponentsWithStats(builtup_mask, connectivity=8)
        road_mask = np.zeros((h, w), dtype=np.uint8)
        building_mask = np.zeros((h, w), dtype=np.uint8)
        for i in range(1, num):
            x, y, cw, ch, area = stats[i]
            if area < 30:
                continue
            elongation = max(cw, ch) / max(1, min(cw, ch))
            comp = (labels == i)
            if elongation > 2.5:
                road_mask |= comp
            else:
                building_mask |= comp

        water_dilated = cv2.dilate(water_mask, np.ones((15, 15), np.uint8))
        flooded_building = (building_mask.astype(bool) & water_dilated.astype(bool))
        flooded_road = (road_mask.astype(bool) & water_dilated.astype(bool))

        out = np.zeros((h, w), dtype=np.uint8)  # 0 = Background
        out[grass_mask.astype(bool)] = 9
        out[tree_mask.astype(bool)] = 6
        out[road_mask.astype(bool)] = 4
        out[building_mask.astype(bool)] = 2
        out[flooded_road] = 3
        out[flooded_building] = 1
        out[water_mask.astype(bool)] = 5
        return out


def load_segmenter() -> BaseSegmenter:
    if CHECKPOINT_PATH.exists():
        try:
            return TorchSegmenter(CHECKPOINT_PATH)
        except Exception as e:  # pragma: no cover
            print(f"[warn] failed to load trained checkpoint ({e}); falling back to heuristic mode")
    return HeuristicSegmenter()


def colorize_mask(class_map: np.ndarray) -> np.ndarray:
    h, w = class_map.shape
    color = np.zeros((h, w, 3), dtype=np.uint8)
    for cls_id, bgr in CLASS_COLORS.items():
        color[class_map == cls_id] = bgr
    return color


def class_stats(class_map: np.ndarray) -> dict:
    total = class_map.size
    stats = {}
    for cls_id, name in enumerate(CLASS_NAMES):
        pct = float((class_map == cls_id).sum()) / total * 100.0
        stats[name] = round(pct, 2)
    flood_pct = sum(stats[CLASS_NAMES[c]] for c in FLOOD_CLASS_IDS)
    return stats, round(flood_pct, 2)


def flood_severity_label(flood_pct: float) -> str:
    if flood_pct < 2:
        return "No significant flooding detected"
    if flood_pct < 10:
        return "Minor flooding"
    if flood_pct < 30:
        return "Moderate flooding"
    return "Severe flooding"
