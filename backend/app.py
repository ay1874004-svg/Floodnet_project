"""
app.py
======
FastAPI backend for the FloodNet flood-detection application.

Endpoints:
  GET  /health        -> service + model status
  GET  /classes        -> the 10 FloodNet class names and colors
  POST /predict         -> upload an image, get back segmentation mask + flood report

Run:
    uvicorn app:app --host 0.0.0.0 --port 8000 --reload
"""
import base64
import io
import time

import cv2
import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from PIL import Image

from model_utils import (CLASS_COLORS, CLASS_NAMES, class_stats, colorize_mask,
                          flood_severity_label, load_segmenter)

app = FastAPI(
    title="FloodNet Flood Detection API",
    description="Semantic segmentation API for flood detection & damage assessment "
                 "from UAV/satellite imagery, trained on the FloodNet dataset.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

segmenter = load_segmenter()
MAX_SIDE = 1024  # cap inference resolution for latency


@app.get("/health")
def health():
    return {"status": "ok", "model_mode": segmenter.mode, "num_classes": len(CLASS_NAMES)}


@app.get("/classes")
def classes():
    return {
        "classes": [
            {"id": i, "name": name, "color_bgr": CLASS_COLORS[i]}
            for i, name in enumerate(CLASS_NAMES)
        ]
    }


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    if file.content_type not in ("image/jpeg", "image/png", "image/jpg"):
        raise HTTPException(status_code=400, detail="Upload a JPEG or PNG image.")

    t0 = time.time()
    raw = await file.read()
    try:
        pil_img = Image.open(io.BytesIO(raw)).convert("RGB")
    except Exception:
        raise HTTPException(status_code=400, detail="Could not decode image file.")

    image_rgb = np.array(pil_img)
    image_bgr = cv2.cvtColor(image_rgb, cv2.COLOR_RGB2BGR)

    # Downscale very large uploads to bound inference latency; the original aspect
    # ratio is preserved and the mask is resized back up for overlay purposes.
    h, w = image_bgr.shape[:2]
    scale = min(1.0, MAX_SIDE / max(h, w))
    infer_img = cv2.resize(image_bgr, (int(w * scale), int(h * scale))) if scale < 1.0 else image_bgr

    class_map = segmenter.predict(infer_img)
    if scale < 1.0:
        class_map = cv2.resize(class_map, (w, h), interpolation=cv2.INTER_NEAREST)

    overlay_bgr = colorize_mask(class_map)
    blended = cv2.addWeighted(image_bgr, 0.55, overlay_bgr, 0.45, 0)

    stats, flood_pct = class_stats(class_map)

    _, mask_png = cv2.imencode(".png", overlay_bgr)
    _, overlay_png = cv2.imencode(".png", blended)

    return JSONResponse({
        "model_mode": segmenter.mode,
        "inference_time_ms": round((time.time() - t0) * 1000, 1),
        "image_size": {"width": w, "height": h},
        "class_pixel_percentages": stats,
        "flood_percentage": flood_pct,
        "flood_severity": flood_severity_label(flood_pct),
        "segmentation_mask_png_base64": base64.b64encode(mask_png).decode("utf-8"),
        "overlay_png_base64": base64.b64encode(overlay_png).decode("utf-8"),
    })


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
