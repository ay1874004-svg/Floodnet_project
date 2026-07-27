"""
dataset.py
==========
PyTorch Dataset for the tiled FloodNet data produced by data/prepare_data.py.

Justification for augmentation choices: UAV imagery is captured at varying altitude,
heading and time-of-day, so we apply geometric (flip/rotate) and photometric
(brightness/contrast) augmentation to make the model invariant to these factors.
CoarseDropout simulates occlusion (e.g. debris, cloud shadow) so the model doesn't
rely on any single local patch to make its prediction.
"""
from pathlib import Path

import albumentations as A
import cv2
import numpy as np
from albumentations.pytorch import ToTensorV2
from torch.utils.data import Dataset

IMAGENET_MEAN = (0.485, 0.456, 0.406)
IMAGENET_STD = (0.229, 0.224, 0.225)
NUM_CLASSES = 10


def get_train_transform(size: int = 512):
    return A.Compose([
        A.RandomCrop(size, size, pad_if_needed=True),
        A.HorizontalFlip(p=0.5),
        A.VerticalFlip(p=0.2),
        A.RandomRotate90(p=0.5),
        A.RandomBrightnessContrast(p=0.3),
        A.HueSaturationValue(p=0.2),
        A.CoarseDropout(num_holes_range=(1, 4), hole_height_range=(8, 32), hole_width_range=(8, 32), p=0.2),
        A.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
        ToTensorV2(),
    ])


def get_val_transform(size: int = 512):
    return A.Compose([
        A.PadIfNeeded(size, size),
        A.CenterCrop(size, size),
        A.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
        ToTensorV2(),
    ])


class FloodNetDataset(Dataset):
    def __init__(self, root: str, split: str, transform=None):
        self.img_dir = Path(root) / split / "images"
        self.mask_dir = Path(root) / split / "masks"
        self.images = sorted(self.img_dir.glob("*.jpg"))
        self.transform = transform

    def __len__(self):
        return len(self.images)

    def __getitem__(self, idx):
        img_path = self.images[idx]
        mask_path = self.mask_dir / (img_path.stem + ".png")

        image = cv2.cvtColor(cv2.imread(str(img_path)), cv2.COLOR_BGR2RGB)
        mask = cv2.imread(str(mask_path), cv2.IMREAD_GRAYSCALE)

        if self.transform:
            out = self.transform(image=image, mask=mask)
            image, mask = out["image"], out["mask"]

        return image, mask.long()
