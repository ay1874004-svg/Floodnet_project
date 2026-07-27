"""
train.py
========
Training loop for the FloodNet segmentation model.

Loss justification: FloodNet is heavily class-imbalanced (Background/Water/Trees
dominate pixel counts; Pool/Vehicle are rare). Pure cross-entropy would let the model
ignore rare-but-important classes (e.g. missing small flooded pools). We combine:
  - Dice loss: directly optimizes region overlap (IoU-like), robust to imbalance.
  - Class-weighted Cross-Entropy: keeps per-pixel gradient signal for rare classes,
    with weights set to the inverse class frequency computed from the training set.

USAGE:
    python train.py --data-dir ./processed --epochs 50 --batch-size 16 --lr 1e-4
"""
import argparse
import json
import time
from pathlib import Path

import segmentation_models_pytorch as smp
import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from tqdm import tqdm

from dataset import FloodNetDataset, get_train_transform, get_val_transform, NUM_CLASSES
from model import build_model


def compute_class_weights(loader, num_classes, device):
    counts = torch.zeros(num_classes, dtype=torch.float64)
    for _, mask in tqdm(loader, desc="computing class weights"):
        for c in range(num_classes):
            counts[c] += (mask == c).sum().item()
    freq = counts / counts.sum()
    weights = 1.0 / torch.log(1.02 + freq)  # bounded inverse-log weighting
    weights = weights / weights.sum() * num_classes
    return weights.float().to(device)


def train(args):
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Using device: {device}")

    train_ds = FloodNetDataset(args.data_dir, "train", get_train_transform(args.tile))
    val_ds = FloodNetDataset(args.data_dir, "val", get_val_transform(args.tile))
    train_loader = DataLoader(train_ds, batch_size=args.batch_size, shuffle=True,
                               num_workers=args.workers, pin_memory=True)
    val_loader = DataLoader(val_ds, batch_size=args.batch_size, shuffle=False,
                             num_workers=args.workers, pin_memory=True)

    model = build_model(NUM_CLASSES, args.encoder).to(device)

    class_weights = compute_class_weights(train_loader, NUM_CLASSES, device) if args.class_weights else None
    ce_loss = nn.CrossEntropyLoss(weight=class_weights)
    dice_loss = smp.losses.DiceLoss(mode="multiclass")

    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=1e-4)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=args.epochs)
    scaler = torch.cuda.amp.GradScaler(enabled=device.type == "cuda")

    ckpt_dir = Path(args.out_dir)
    ckpt_dir.mkdir(parents=True, exist_ok=True)
    best_miou = 0.0
    history = []

    for epoch in range(1, args.epochs + 1):
        model.train()
        running_loss = 0.0
        t0 = time.time()
        for images, masks in tqdm(train_loader, desc=f"epoch {epoch}/{args.epochs} [train]"):
            images, masks = images.to(device), masks.to(device)
            optimizer.zero_grad()
            with torch.cuda.amp.autocast(enabled=device.type == "cuda"):
                logits = model(images)
                loss = 0.5 * ce_loss(logits, masks) + 0.5 * dice_loss(logits, masks)
            scaler.scale(loss).backward()
            scaler.step(optimizer)
            scaler.update()
            running_loss += loss.item() * images.size(0)
        scheduler.step()
        train_loss = running_loss / len(train_ds)

        val_miou, val_per_class = evaluate_miou(model, val_loader, device, NUM_CLASSES)
        history.append({"epoch": epoch, "train_loss": train_loss, "val_miou": val_miou,
                         "time_s": round(time.time() - t0, 1)})
        print(f"epoch {epoch}: train_loss={train_loss:.4f} val_mIoU={val_miou:.4f}")

        torch.save(model.state_dict(), ckpt_dir / "last.pt")
        if val_miou > best_miou:
            best_miou = val_miou
            torch.save(model.state_dict(), ckpt_dir / "best.pt")

    with open(ckpt_dir / "history.json", "w") as f:
        json.dump(history, f, indent=2)
    print(f"Training complete. Best val mIoU = {best_miou:.4f}")


@torch.no_grad()
def evaluate_miou(model, loader, device, num_classes):
    model.eval()
    intersection = torch.zeros(num_classes)
    union = torch.zeros(num_classes)
    for images, masks in loader:
        images, masks = images.to(device), masks.to(device)
        preds = model(images).argmax(1)
        for c in range(num_classes):
            pred_c, mask_c = (preds == c), (masks == c)
            intersection[c] += (pred_c & mask_c).sum().item()
            union[c] += (pred_c | mask_c).sum().item()
    iou = intersection / union.clamp(min=1)
    return iou.mean().item(), iou.tolist()


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--data-dir", required=True)
    ap.add_argument("--out-dir", default="./checkpoints")
    ap.add_argument("--epochs", type=int, default=50)
    ap.add_argument("--batch-size", type=int, default=16)
    ap.add_argument("--lr", type=float, default=1e-4)
    ap.add_argument("--tile", type=int, default=512)
    ap.add_argument("--encoder", default="resnet34")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--class-weights", action="store_true", default=True)
    train(ap.parse_args())
