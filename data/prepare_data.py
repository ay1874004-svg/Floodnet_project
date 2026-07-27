"""
prepare_data.py
================
Prepares the FloodNet dataset for training.

WHY THIS STEP EXISTS (engineering justification):
UAV images in FloodNet are very high resolution (up to ~4000x3000 px). Feeding full
resolution images to a segmentation network is memory-prohibitive and unnecessary --
the network only needs a resolution fine enough to resolve object boundaries. We tile
each image into fixed-size patches, which (a) bounds GPU memory usage, (b) multiplies
the effective number of training samples, and (c) lets us batch-train efficiently.

HOW TO GET THE DATA:
1. Download the FloodNet dataset from the official repo:
   https://github.com/BinaLab/FloodNet-Challenge-EARTHVISION2021
   (Track 1: Image Classification and Semantic Segmentation -- follow the Google Drive
   / OneDrive links in that repo's README; the raw files are too large to host here.)
2. Extract it so you have a directory structured like:
     FloodNet/
       train/
         train-org-img/*.jpg
         train-label-img/*.png
       val/
         val-org-img/*.jpg
         val-label-img/*.png
       test/
         test-org-img/*.jpg
         test-label-img/*.png
3. Run this script:
     python prepare_data.py --raw-dir /path/to/FloodNet --out-dir ./processed --tile 512

USAGE:
    python prepare_data.py --raw-dir /path/to/FloodNet --out-dir ./processed --tile 512
"""
import argparse
import os
from pathlib import Path

import cv2
import numpy as np
from tqdm import tqdm

# FloodNet semantic segmentation classes (label pixel value -> class name)
CLASS_NAMES = {
    0: "Background",
    1: "Building-Flooded",
    2: "Building-Non-Flooded",
    3: "Road-Flooded",
    4: "Road-Non-Flooded",
    5: "Water",
    6: "Tree",
    7: "Vehicle",
    8: "Pool",
    9: "Grass",
}

# Classes counted toward "flood severity" in downstream reporting
FLOOD_CLASS_IDS = {1, 3, 5}  # Building-Flooded, Road-Flooded, Water


def tile_image_mask(image: np.ndarray, mask: np.ndarray, tile: int, stride: int):
    """Yield (image_tile, mask_tile) pairs covering the full image with the given tile
    size and stride. Pads the final row/column with reflection padding so no border
    region is dropped."""
    h, w = image.shape[:2]
    pad_h = (-(h - tile) % stride) if h > tile else max(0, tile - h)
    pad_w = (-(w - tile) % stride) if w > tile else max(0, tile - w)
    image = cv2.copyMakeBorder(image, 0, pad_h, 0, pad_w, cv2.BORDER_REFLECT_101)
    mask = cv2.copyMakeBorder(mask, 0, pad_h, 0, pad_w, cv2.BORDER_REFLECT_101)
    H, W = image.shape[:2]
    for y in range(0, H - tile + 1, stride):
        for x in range(0, W - tile + 1, stride):
            yield image[y:y + tile, x:x + tile], mask[y:y + tile, x:x + tile]


def process_split(raw_dir: Path, out_dir: Path, split: str, tile: int, stride: int):
    img_dir = raw_dir / split / f"{split}-org-img"
    lbl_dir = raw_dir / split / f"{split}-label-img"
    if not img_dir.exists():
        print(f"[skip] {img_dir} not found -- did you download the dataset?")
        return

    out_img = out_dir / split / "images"
    out_lbl = out_dir / split / "masks"
    out_img.mkdir(parents=True, exist_ok=True)
    out_lbl.mkdir(parents=True, exist_ok=True)

    img_paths = sorted(img_dir.glob("*.jpg")) + sorted(img_dir.glob("*.JPG"))
    n_tiles = 0
    for img_path in tqdm(img_paths, desc=f"tiling {split}"):
        stem = img_path.stem
        lbl_path = lbl_dir / f"{stem}_lab.png"
        if not lbl_path.exists():
            lbl_path = lbl_dir / f"{stem}.png"
        if not lbl_path.exists():
            continue

        image = cv2.imread(str(img_path))
        mask = cv2.imread(str(lbl_path), cv2.IMREAD_GRAYSCALE)
        if image is None or mask is None:
            continue

        for i, (img_tile, mask_tile) in enumerate(tile_image_mask(image, mask, tile, stride)):
            cv2.imwrite(str(out_img / f"{stem}_{i:03d}.jpg"), img_tile)
            cv2.imwrite(str(out_lbl / f"{stem}_{i:03d}.png"), mask_tile)
            n_tiles += 1

    print(f"{split}: {len(img_paths)} source images -> {n_tiles} tiles")


def sanity_check(out_dir: Path):
    """Basic dataset sanity checks -- catches misaligned image/mask pairs or corrupt
    files before a long training run wastes GPU time on bad data."""
    for split in ["train", "val", "test"]:
        img_dir = out_dir / split / "images"
        lbl_dir = out_dir / split / "masks"
        if not img_dir.exists():
            continue
        imgs = sorted(img_dir.glob("*.jpg"))
        lbls = sorted(lbl_dir.glob("*.png"))
        assert len(imgs) == len(lbls), f"{split}: image/mask count mismatch"
        sample_mask = cv2.imread(str(lbls[0]), cv2.IMREAD_GRAYSCALE) if lbls else None
        if sample_mask is not None:
            uniq = np.unique(sample_mask)
            bad = [v for v in uniq if v not in CLASS_NAMES]
            if bad:
                print(f"[warn] {split}: unexpected label values {bad} in {lbls[0].name}")
        print(f"[ok] {split}: {len(imgs)} tiles verified")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--raw-dir", type=Path, required=True, help="Path to the downloaded FloodNet dataset root")
    ap.add_argument("--out-dir", type=Path, default=Path("./processed"), help="Where to write tiled dataset")
    ap.add_argument("--tile", type=int, default=512, help="Tile size in pixels")
    ap.add_argument("--stride", type=int, default=None, help="Tiling stride (default = tile size, i.e. no overlap)")
    args = ap.parse_args()

    stride = args.stride or args.tile
    for split in ["train", "val", "test"]:
        process_split(args.raw_dir, args.out_dir, split, args.tile, stride)
    sanity_check(args.out_dir)
