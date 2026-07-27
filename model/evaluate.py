"""
evaluate.py
===========
Standalone evaluation of a trained checkpoint on the FloodNet test split.
Reports: pixel accuracy, mean IoU, per-class IoU, and a confusion matrix.

USAGE:
    python evaluate.py --data-dir ./processed --checkpoint ./checkpoints/best.pt
"""
import argparse

import numpy as np
import torch
from sklearn.metrics import confusion_matrix
from torch.utils.data import DataLoader
from tqdm import tqdm

from dataset import FloodNetDataset, get_val_transform, NUM_CLASSES
from model import build_model

CLASS_NAMES = ["Background", "Building-Flooded", "Building-Non-Flooded", "Road-Flooded",
               "Road-Non-Flooded", "Water", "Tree", "Vehicle", "Pool", "Grass"]


@torch.no_grad()
def main(args):
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    ds = FloodNetDataset(args.data_dir, "test", get_val_transform(args.tile))
    loader = DataLoader(ds, batch_size=args.batch_size, shuffle=False, num_workers=4)

    model = build_model(NUM_CLASSES)
    model.load_state_dict(torch.load(args.checkpoint, map_location=device))
    model.to(device).eval()

    cm = np.zeros((NUM_CLASSES, NUM_CLASSES), dtype=np.int64)
    for images, masks in tqdm(loader, desc="evaluating"):
        images = images.to(device)
        preds = model(images).argmax(1).cpu().numpy().ravel()
        labels = masks.numpy().ravel()
        cm += confusion_matrix(labels, preds, labels=list(range(NUM_CLASSES)))

    pixel_acc = np.diag(cm).sum() / cm.sum()
    iou = np.diag(cm) / (cm.sum(0) + cm.sum(1) - np.diag(cm) + 1e-9)

    print(f"\nPixel Accuracy: {pixel_acc:.4f}")
    print(f"Mean IoU:       {iou.mean():.4f}\n")
    print(f"{'Class':<24}{'IoU':>8}")
    for name, val in zip(CLASS_NAMES, iou):
        print(f"{name:<24}{val:>8.4f}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--data-dir", required=True)
    ap.add_argument("--checkpoint", required=True)
    ap.add_argument("--tile", type=int, default=512)
    ap.add_argument("--batch-size", type=int, default=8)
    main(ap.parse_args())
