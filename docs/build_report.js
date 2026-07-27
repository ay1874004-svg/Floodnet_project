const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell,
  WidthType, ShadingType, BorderStyle, ImageRun, AlignmentType, PageBreak,
  LevelFormat, convertInchesToTwip
} = require("docx");

const ACCENT = "1F4E79";
const ACCENT_LIGHT = "DCE6F1";
const TEXT_DIM = "555555";

function h1(text) {
  return new Paragraph({ text, heading: HeadingLevel.HEADING_1, spacing: { before: 320, after: 160 } });
}
function h2(text) {
  return new Paragraph({ text, heading: HeadingLevel.HEADING_2, spacing: { before: 240, after: 120 } });
}
function p(text, opts = {}) {
  return new Paragraph({
    children: [new TextRun({ text, ...opts })],
    spacing: { after: 160 },
  });
}
function bullet(text, level = 0) {
  return new Paragraph({
    text,
    numbering: { reference: "bullets", level },
    spacing: { after: 80 },
  });
}
function numbered(text, level = 0) {
  return new Paragraph({
    text,
    numbering: { reference: "numbers", level },
    spacing: { after: 80 },
  });
}

function cell(text, opts = {}) {
  const { bold = false, shade = null, width } = opts;
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    shading: shade ? { type: ShadingType.CLEAR, fill: shade } : undefined,
    margins: { top: 80, bottom: 80, left: 100, right: 100 },
    children: [new Paragraph({ children: [new TextRun({ text, bold, size: 20 })] })],
  });
}

function table(headerRow, rows, widths) {
  return new Table({
    columnWidths: widths,
    width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA },
    rows: [
      new TableRow({
        tableHeader: true,
        children: headerRow.map((t, i) => cell(t, { bold: true, shade: ACCENT_LIGHT, width: widths[i] })),
      }),
      ...rows.map(r => new TableRow({ children: r.map((t, i) => cell(t, { width: widths[i] })) })),
    ],
  });
}

const img = (path, w, h) => new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { before: 120, after: 120 },
  children: [new ImageRun({ type: "png", data: fs.readFileSync(path), transformation: { width: w, height: h } })],
});
const imgJpg = (path, w, h) => new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { before: 120, after: 120 },
  children: [new ImageRun({ type: "jpg", data: fs.readFileSync(path), transformation: { width: w, height: h } })],
});
const caption = (text) => new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 240 },
  children: [new TextRun({ text, italics: true, size: 18, color: TEXT_DIM })],
});

const doc = new Document({
  numbering: {
    config: [
      { reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } } } }] },
      { reference: "numbers", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } } } }] },
    ],
  },
  sections: [{
    properties: {
      page: {
        size: { width: 12240, height: 15840 },
        margin: { top: 1080, bottom: 1080, left: 1080, right: 1080 },
      },
    },
    children: [
      // ---------- TITLE PAGE ----------
      new Paragraph({ spacing: { before: 1600 } }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: "MAJOR PROJECT — TECHNICAL REPORT", bold: true, size: 44, color: ACCENT })],
      }),
      new Paragraph({ spacing: { before: 200 } }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: "FloodNet: Flood Detection & Post-Disaster Damage", bold: true, size: 32 })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        children: [new TextRun({ text: "Assessment from UAV / Satellite Imagery", bold: true, size: 32 })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 200 },
        children: [new TextRun({ text: "Track: Space Technology & Earth Observation", size: 24, color: TEXT_DIM })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: "End-to-End AI Application — Semantic Segmentation with Deep Learning", size: 22, color: TEXT_DIM })],
      }),
      new Paragraph({ children: [new PageBreak()] }),

      // ---------- 1. OBJECTIVE ----------
      h1("1. Objective"),
      p("This project develops an end-to-end AI application that detects flooded regions and assesses post-disaster damage from high-resolution aerial/UAV imagery. It demonstrates the full pipeline required by the major project guidelines: problem identification, AI/ML model development, backend integration, frontend/UI development, and documentation."),

      h2("1.1 Problem Statement"),
      p("Following a flood disaster, emergency responders need to rapidly identify where flooding has occurred, how severe it is, and which structures and roads are affected, in order to prioritize rescue and relief efforts. Reviewing thousands of aerial images manually does not scale to the urgency of a disaster-response timeline."),

      h2("1.2 Existing Solutions and Their Limitations"),
      bullet("Manual GIS annotation by trained analysts — accurate, but far too slow for time-critical emergency response."),
      bullet("Satellite SAR-based flood-extent products (e.g., NASA/ESA flood proxy maps) — provide large-area water extent quickly, but at coarse spatial resolution; they cannot distinguish a flooded building or road from open water, or assess damage at the structure level."),
      bullet("Generic land-cover classifiers — not trained to separate visually similar 'flooded' and 'non-flooded' variants of the same object class (e.g., a road under water vs. a dry road), which is exactly the distinction disaster response needs."),

      h2("1.3 Why AI / Deep Learning Is Required"),
      p("Flood boundaries are irregular and imagery varies with lighting, altitude, and viewing angle. The task requires pixel-level discrimination between visually similar classes (e.g., flooded vs. non-flooded buildings). Hand-crafted rules cannot generalize across this variability, whereas a convolutional semantic segmentation network can learn the relevant visual cues directly from labeled examples and generalize to unseen scenes."),

      // ---------- 2. DATASET ----------
      h1("2. Dataset"),
      p("This project uses the FloodNet dataset (Rahnemoonfar et al., 2021), high-resolution UAV imagery captured with a DJI Mavic Pro quadcopter after Hurricane Harvey."),
      table(
        ["Property", "Value"],
        [
          ["Total images", "2,343 (~60% train / 20% validation / 20% test)"],
          ["Annotation type", "Pixel-level semantic segmentation masks"],
          ["Classes (10)", "Background, Building-Flooded, Building-Non-Flooded, Road-Flooded, Road-Non-Flooded, Water, Tree, Vehicle, Pool, Grass"],
          ["Labeled subset", "~1,445 images have full pixel-level labels (remainder unlabeled, usable for semi-supervised extensions)"],
          ["Source", "github.com/BinaLab/FloodNet-Challenge-EARTHVISION2021"],
          ["Reference paper", "arXiv:2012.02951 — FloodNet: A High Resolution Aerial Imagery Dataset for Post Flood Scene Understanding"],
        ],
        [3200, 6100]
      ),
      p(""),
      p("Class imbalance: Background, Water, and Tree pixels dominate the dataset, while Pool and Vehicle are rare. This imbalance directly informs the loss-function design in Section 4.3.", { italics: true, color: TEXT_DIM, size: 20 }),

      // ---------- 3. PROBLEM-SELECTION APPROACH ----------
      h1("3. Problem Selection Approach"),
      p("Following the guideline to start from the problem rather than the dataset, the selection process was:"),
      numbered("Identify a real-world problem: rapid flood-extent and damage triage for disaster response."),
      numbered("Study existing solutions and their limitations (Section 1.2)."),
      numbered("Justify why AI is required (Section 1.3)."),
      numbered("Identify an appropriate dataset with pixel-level ground truth: FloodNet (Section 2)."),
      numbered("Design and implement the complete solution: data pipeline → model → backend API → frontend UI (Sections 4–6)."),

      // ---------- 4. AI/ML MODEL DEVELOPMENT ----------
      h1("4. AI/ML Model Development"),
      h2("4.1 Data Preprocessing"),
      p("Implemented in data/prepare_data.py."),
      bullet("UAV images are very high resolution (up to ~4000×3000 px); each image is tiled into 512×512 patches with reflection padding to bound GPU memory and multiply the effective number of training samples."),
      bullet("Images are normalized using ImageNet mean/std statistics to match the pretrained encoder's expected input distribution."),
      bullet("A dataset sanity check validates image/mask pair counts and flags unexpected label values before a training run begins."),

      h2("4.2 Model Architecture"),
      p("U-Net with a ResNet-34 encoder (ImageNet-pretrained), implemented via the open-source segmentation_models_pytorch library. See model/model.py."),
      table(
        ["Design Decision", "Justification"],
        [
          ["Task framing: semantic segmentation (10-class)", "Damage assessment needs pixel-precise, class-aware flood boundaries, not just an image-level flood/no-flood label."],
          ["Architecture: U-Net", "Encoder-decoder with skip connections preserves fine boundary detail needed to separate thin classes (roads) and small objects (vehicles, pools)."],
          ["Encoder: ResNet-34, ImageNet-pretrained", "Balances accuracy and inference speed for a near-real-time response tool; transfer learning speeds convergence given the modest labeled set (~1,445 images)."],
          ["Loss: 0.5×Dice + 0.5×class-weighted Cross-Entropy", "Dice directly optimizes region overlap and is robust to imbalance; weighted CE keeps gradient signal for rare classes (Pool, Vehicle)."],
          ["Augmentation: flip, rotate, brightness/contrast, coarse dropout", "UAV imagery varies in altitude, heading, and lighting; dropout simulates occlusion (debris, shadow) so the model does not over-rely on any single patch."],
          ["Optimizer: AdamW + cosine LR schedule", "Stable convergence for fine-tuning a pretrained CNN encoder with weight decay to limit overfitting on a modest dataset."],
        ],
        [3100, 6200]
      ),

      h2("4.3 Evaluation Metrics"),
      p("Implemented in model/evaluate.py."),
      bullet("Mean Intersection-over-Union (mIoU) — the standard segmentation benchmark, also used by the original FloodNet challenge, enabling direct comparison with published baselines."),
      bullet("Per-class IoU — surfaces performance on rare-but-critical classes (e.g., Building-Flooded) that a single aggregate metric could hide."),
      bullet("Pixel accuracy and a full confusion matrix — for detailed error analysis (e.g., confusion between Road-Flooded and Water at boundary pixels)."),
      p("Note: training to convergence requires the full downloaded FloodNet dataset and GPU compute, which are outside the scope of this environment. The training and evaluation code is complete and ready to run per the instructions in README.md; results should be reported here (mIoU, per-class IoU table, and a loss/mIoU curve) once training is executed.", { italics: true, color: TEXT_DIM, size: 20 }),

      // ---------- 5. BACKEND INTEGRATION ----------
      h1("5. Backend Integration"),
      p("Implemented as a FastAPI service (backend/app.py) exposing /health, /classes, and /predict endpoints. Full request/response contracts are documented in docs/API_DOCUMENTATION.md."),
      h2("5.1 Serving Strategy"),
      bullet("The model is loaded once at process startup, not per-request, to minimize latency."),
      bullet("If a trained checkpoint exists at backend/checkpoints/best.pt, the real U-Net is loaded (model_mode: \"trained_model\")."),
      bullet("If no checkpoint is present, the service automatically falls back to a documented HSV color-thresholding + connected-component heuristic (model_mode: \"demo_heuristic\"), so the full API/frontend integration is runnable and demonstrable without requiring GPU training to complete first. Every API response labels which mode produced it."),
      bullet("Large uploads are downscaled (max side 1024px) before inference to bound latency, then the predicted mask is resized back to the original resolution with nearest-neighbor interpolation to preserve hard class boundaries."),

      h2("5.2 Response Contract"),
      p("Each prediction returns: per-class pixel percentages, an aggregate flood percentage (Water + Building-Flooded + Road-Flooded), a human-readable severity bucket, and both a color-coded segmentation mask and an alpha-blended overlay image (both base64 PNG)."),

      // ---------- 6. FRONTEND ----------
      h1("6. Frontend / UI Development"),
      p("A single-page web UI (frontend/index.html — vanilla HTML/CSS/JS, no build step) lets a user upload an aerial image and view:"),
      bullet("The original image, the color-coded segmentation mask, and an overlay blend — toggled with one click."),
      bullet("A flood-severity summary card (percentage + severity label: none / minor / moderate / severe)."),
      bullet("A full per-class breakdown with proportional bars, matching the segmentation legend colors."),
      bullet("Live API health status, and the active model mode (trained_model vs. demo_heuristic), so the operator always knows whether they are viewing real model output or the fallback demo."),

      // ---------- 7. WORKING DEMONSTRATION ----------
      h1("7. Working Demonstration (Demo Mode)"),
      p("The figure below shows the running system (backend + frontend integration verified end-to-end) on a synthetic test scene: a built-up area beside open water. The heuristic demo segmenter correctly separates open water, flags the structure adjacent to the water as flooded, and classifies the distant structure and background vegetation correctly — validating the full data flow (upload → inference → color-coded mask → flood statistics) that the trained U-Net will use once training is complete."),
      imgJpg("assets/test_flood.jpg", 260, 173),
      caption("Input test image (synthetic scene: structures beside a water body)"),
      img("assets/overlay.png", 260, 173),
      caption("Output: segmentation overlay — blue = Water, red = Building-Flooded, steel-blue = Building-Non-Flooded, green = Grass"),
      p("Example API response for this image:", { bold: true }),
      table(
        ["Field", "Value"],
        [
          ["model_mode", "demo_heuristic"],
          ["flood_percentage", "36.77%"],
          ["flood_severity", "Severe flooding"],
          ["Water", "36.31%"],
          ["Building-Flooded", "0.46%"],
          ["Building-Non-Flooded", "2.75%"],
          ["Grass", "58.94%"],
          ["inference_time_ms", "~124 ms (CPU, demo mode)"],
        ],
        [3200, 6100]
      ),

      // ---------- 8. SYSTEM ARCHITECTURE ----------
      h1("8. System Architecture"),
      p("Frontend (browser) → POST image → FastAPI Backend → Segmentation Model (trained U-Net or demo heuristic) → JSON response (mask + flood statistics) → rendered back in the browser."),
      bullet("Frontend: static HTML/CSS/JS, communicates with the backend purely over HTTP/JSON + multipart form-data."),
      bullet("Backend: FastAPI + Uvicorn, stateless per request aside from the once-loaded model weights."),
      bullet("Model: PyTorch U-Net (ResNet-34 encoder), served via a thin adapter (model_utils.py) that decouples the API from the specific inference backend."),
      bullet("Deployment: any environment capable of running Python 3.10+ / Uvicorn; the model can be swapped to ONNX Runtime for lighter-weight deployment without changing the API contract."),

      // ---------- 9. TECHNOLOGY STACK ----------
      h1("9. Technology Stack Summary"),
      table(
        ["Layer", "Technology", "Reason"],
        [
          ["Model", "PyTorch, segmentation_models_pytorch (U-Net, ResNet-34)", "Mature, well-documented segmentation library with pretrained encoders"],
          ["Data pipeline", "OpenCV, Albumentations", "Fast image I/O/tiling and a rich, GPU-friendly augmentation library"],
          ["Backend", "FastAPI, Uvicorn", "Async, typed, auto-generated OpenAPI docs, minimal boilerplate for a single-model service"],
          ["Frontend", "HTML / CSS / vanilla JS", "Zero build step; keeps the deliverable a single portable file for a course project demo"],
          ["Evaluation", "scikit-learn (confusion matrix), NumPy", "Standard, auditable metric computation"],
        ],
        [2200, 3600, 3500]
      ),

      // ---------- 10. DELIVERABLES ----------
      h1("10. Deliverables"),
      bullet("GitHub Repository — full source tree (data pipeline, model, backend, frontend)."),
      bullet("Technical Report — this document."),
      bullet("Presentation — Presentation.pptx."),
      bullet("Working Demonstration — backend + frontend, runnable immediately in demo mode; switches to the trained model automatically once a checkpoint is supplied."),
      bullet("API Documentation — docs/API_DOCUMENTATION.md."),

      // ---------- 11. ACADEMIC INTEGRITY ----------
      h1("11. Academic Integrity & Acknowledgements"),
      bullet("Dataset: Rahnemoonfar, M., Chowdhury, T., Sarkar, A., Varshney, D., Yari, M., Murphy, R. (2021). FloodNet: A High Resolution Aerial Imagery Dataset for Post Flood Scene Understanding. arXiv:2012.02951."),
      bullet("Dataset repository: BinaLab/FloodNet-Challenge-EARTHVISION2021 (GitHub)."),
      bullet("Model architecture: U-Net (Ronneberger et al., 2015), implemented via the open-source segmentation_models_pytorch library (Yakubovskiy, 2019)."),
      bullet("Related resource consulted for context: NASA Disaster Program (disasters.nasa.gov)."),
      p("All code in this repository was written for this project; no external solution repository or Kaggle notebook was copied. Third-party libraries and datasets are cited above and in code comments per the academic integrity requirements.", { italics: true }),
    ],
  }],
});

Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync("Technical_Report.docx", buf);
  console.log("wrote Technical_Report.docx");
});
