<div align="center">

# 🌊 FloodNet
### Flood Detection & Post-Disaster Damage Assessment from Aerial Imagery

**Major Project — Space Technology & Earth Observation Track**

*An end-to-end AI application that segments flooded regions and assesses structural
damage from UAV/satellite imagery, using deep learning trained on the FloodNet dataset
(post–Hurricane Harvey aerial survey data).*

[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![PyTorch](https://img.shields.io/badge/PyTorch-U--Net-EE4C2C?logo=pytorch&logoColor=white)](https://pytorch.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-backend-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Dataset](https://img.shields.io/badge/Dataset-FloodNet-1D5273)](https://github.com/BinaLab/FloodNet-Challenge-EARTHVISION2021)
[![License](https://img.shields.io/badge/Academic-Project-6C7E85)]()

</div>

<br>

> **TL;DR** — upload an aerial photo → a U-Net segments it into 10 classes (water,
> flooded/non-flooded buildings & roads, vegetation, vehicles, pools) → the app reports
> a flood-severity score and per-class breakdown, live in the browser.

---

## Contents

- [Problem statement](#-problem-statement)
- [Dataset](#-dataset)
- [Repository structure](#-repository-structure)
- [Model & engineering justification](#-model--engineering-justification)
- [System architecture](#-system-architecture)
- [Setup & usage](#-setup--usage)
- [Deliverables checklist](#-deliverables-checklist)
- [Academic integrity & acknowledgements](#-academic-integrity--acknowledgements)

---

## 🎯 Problem Statement

After a flood disaster, emergency responders need to know **where** the flooding is,
**how severe** it is, and **which structures/roads** are affected — fast. Manual review
of aerial imagery is slow and doesn't scale to the thousands of images collected by
UAVs/satellites in the hours after a disaster.

| Existing approach | Limitation |
|---|---|
| Manual GIS annotation by analysts | Accurate, but far too slow for emergency response timelines |
| Satellite SAR flood-extent maps (NASA/ESA) | Good for large-area water extent, but low resolution — can't tell a flooded building from open water |
| Generic land-cover classifiers | Not trained to distinguish *flooded* vs *non-flooded* variants of the same object (e.g. a submerged road vs. a dry one) |

**Why deep learning is required:** flood boundaries are irregular and imagery varies in
lighting, angle, and occlusion. Telling a flooded road from a dry one requires
*pixel-level*, context-aware judgment — a textbook case for convolutional semantic
segmentation, which learns these visual cues from labeled examples instead of
hand-crafted rules.

## 🛰️ Dataset

**[FloodNet](https://github.com/BinaLab/FloodNet-Challenge-EARTHVISION2021)** —
high-resolution UAV imagery (DJI Mavic Pro) captured after Hurricane Harvey.

Reference: Rahnemoonfar et al., *"FloodNet: A High Resolution Aerial Imagery Dataset
for Post Flood Scene Understanding"* — [arXiv:2012.02951](https://arxiv.org/abs/2012.02951)

| | |
|---|---|
| **Images** | 2,343 total · ~60 / 20 / 20 train–val–test split |
| **Labeled subset** | ~1,445 images with full pixel-level masks |
| **Annotation** | Pixel-level semantic segmentation |
| **Classes (10)** | `Background` `Building-Flooded` `Building-Non-Flooded` `Road-Flooded` `Road-Non-Flooded` `Water` `Tree` `Vehicle` `Pool` `Grass` |

> **Getting the data:** the raw imagery (~4 GB) is distributed via the links in the
> [official FloodNet repo](https://github.com/BinaLab/FloodNet-Challenge-EARTHVISION2021)
> and is too large to bundle here. Download it, then run `data/prepare_data.py` — see
> [Setup & Usage](#-setup--usage) below.

## 📁 Repository Structure

```
floodnet-project/
├── data/
│   └── prepare_data.py       # resize, tiling, train/val/test split, mask sanity checks
├── model/
│   ├── dataset.py             # PyTorch Dataset + augmentations (Albumentations)
│   ├── model.py                # U-Net (ResNet-34 encoder) via segmentation_models_pytorch
│   ├── train.py                # training loop, checkpointing, mixed precision
│   └── evaluate.py            # mIoU, per-class IoU, pixel accuracy, confusion matrix
├── backend/
│   ├── app.py                  # FastAPI inference service
│   ├── model_utils.py         # loads trained checkpoint OR demo heuristic fallback
│   └── requirements.txt
├── frontend/
│   └── index.html              # upload UI + segmentation overlay + flood-severity gauge
├── docs/
│   └── API_DOCUMENTATION.md
├── Technical_Report.docx
├── Presentation.pptx
└── README.md
```

## 🧠 Model & Engineering Justification

| Decision | Choice | Justification |
|---|---|---|
| **Task framing** | Semantic segmentation (10-class) | Damage assessment needs pixel-precise, class-aware flood boundaries, not just an image-level flood/no-flood label |
| **Architecture** | U-Net, ResNet-34 encoder (ImageNet-pretrained) | Encoder–decoder + skip connections preserve fine boundary detail for thin classes (roads) and small objects (vehicles, pools); ResNet-34 balances accuracy and speed for near-real-time response use |
| **Loss function** | Combined Dice + weighted Cross-Entropy | FloodNet is heavily class-imbalanced (Background/Water/Trees dominate; Pool/Vehicle are rare) — Dice optimizes region overlap directly while weighted CE keeps rare classes from being ignored |
| **Augmentation** | Random crop, flip, rotation, brightness/contrast, coarse dropout (Albumentations) | UAV imagery varies in altitude, lighting, and orientation; improves generalization from a modestly sized labeled set |
| **Preprocessing** | Tile UAV images into 512×512 patches, normalize to ImageNet stats | Full UAV images are very high resolution; tiling bounds memory and multiplies effective samples |
| **Evaluation metric** | Mean IoU + per-class IoU + pixel accuracy | mIoU is the standard segmentation benchmark and the metric used by the original FloodNet challenge, enabling direct baseline comparison |
| **Backend stack** | FastAPI + Uvicorn | Async, typed, auto-generates OpenAPI docs — lightweight for a single-model inference service |
| **Frontend stack** | Vanilla HTML/CSS/JS (no build step) | Single static file that talks to the API — simplest possible integration for a course-project demo |
| **Serving strategy** | `state_dict` checkpoint loaded once at startup | Falls back to a documented HSV heuristic segmenter when no checkpoint is present, so the API is runnable and demonstrable even before training finishes |

## 🏗️ System Architecture

```mermaid
flowchart LR
    A["Frontend<br/>index.html"] -- "image upload" --> B["FastAPI Backend<br/>app.py"]
    B -- "tensor" --> C["U-Net Model<br/>ResNet-34 encoder"]
    C -- "class map" --> B
    B -- "mask + flood stats (JSON)" --> A
```

1. User uploads a UAV/aerial image in the browser.
2. Frontend `POST`s the image to `/predict`.
3. Backend preprocesses (resize/normalize), runs the segmentation model, and computes:
   - a color-coded segmentation mask (base64 PNG)
   - per-class pixel percentages
   - an overall flood-severity score (% of image classified as Water / Flooded-Building / Flooded-Road)
4. Frontend renders the mask overlay, a flood-stage gauge, and the class breakdown.

## 🚀 Setup & Usage

```bash
# 1 · Train (requires the downloaded FloodNet dataset — see data/prepare_data.py)
cd model
pip install -r ../requirements.txt
python train.py --data-dir /path/to/FloodNet --epochs 50 --batch-size 16

# 2 · Run the backend
cd ../backend
pip install -r requirements.txt
uvicorn app:app --host 0.0.0.0 --port 8000
# (if `uvicorn` isn't found on your PATH, use: python -m uvicorn app:app --port 8000)

# 3 · Open the frontend
open ../frontend/index.html   # or serve it and point it at the backend URL
```

The backend runs in **demo mode** out of the box (a documented HSV heuristic segmenter)
so the full app is testable immediately. Once you've trained the model, copy the
resulting checkpoint to `backend/checkpoints/best.pt` and the API automatically
switches to real inference — check `/health` to confirm which mode is active.

## ✅ Deliverables Checklist

- [x] GitHub Repository (this structure)
- [x] Technical Report — `Technical_Report.docx`
- [x] Presentation — `Presentation.pptx`
- [x] Working Demonstration — backend + frontend, runnable out-of-the-box in demo mode;
      switches to the trained model automatically once a checkpoint is supplied
- [x] API Documentation — `docs/API_DOCUMENTATION.md`

## 📜 Academic Integrity & Acknowledgements

- **Dataset** — Rahnemoonfar, M. et al., *FloodNet Challenge* — [BinaLab](https://github.com/BinaLab/FloodNet-Challenge-EARTHVISION2021) (cited above)
- **Model** — U-Net (Ronneberger et al., 2015), implemented via the open-source [`segmentation_models_pytorch`](https://github.com/qubvel/segmentation_models.pytorch) library (Yakubovskiy, 2019)
- **Context** — [NASA Disaster Program](https://disasters.nasa.gov/)

All third-party code and datasets used are cited here and in code comments; no external
solution repository was copied.

<br>

<div align="center">

*Built for the Space Technology & Earth Observation major project track.*

</div>
