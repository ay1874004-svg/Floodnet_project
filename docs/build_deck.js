const pptxgen = require("pptxgenjs");

const BG = "0B1220";
const PANEL = "111C30";
const LINE = "22314A";
const INK = "DBE4F3";
const DIM = "8C9BC2";
const WATER = "3AA0FF";
const ALERT = "FF5A3C";
const OK = "37C98F";
const AMBER = "E0C34D";

function newDeck() {
  const p = new pptxgen();
  p.layout = "LAYOUT_WIDE"; // 13.3 x 7.5
  return p;
}

function bgSlide(pres) {
  const s = pres.addSlide();
  s.background = { color: BG };
  return s;
}

function kicker(s, text, x = 0.6, y = 0.42) {
  s.addText(text.toUpperCase(), {
    x, y, w: 8, h: 0.35, fontFace: "Consolas", fontSize: 12, color: WATER,
    charSpacing: 2, bold: true, margin: 0,
  });
}
function title(s, text, x = 0.6, y = 0.72, w = 10.5, size = 30) {
  s.addText(text, { x, y, w, h: 0.8, fontFace: "Arial", fontSize: size, color: INK, bold: true, margin: 0 });
}
function pageNum(s, pres, n) {
  s.addText(`${n}`, { x: 12.6, y: 7.05, w: 0.6, h: 0.3, fontFace: "Consolas", fontSize: 10, color: DIM, align: "right", margin: 0 });
}

const pres = newDeck();
let n = 0;

// ---------------- SLIDE 1: TITLE ----------------
{
  const s = bgSlide(pres);
  s.addText("FLOODNET", { x: 0.7, y: 2.35, w: 6, h: 0.4, fontFace: "Consolas", fontSize: 14, color: WATER, charSpacing: 3, bold: true, margin: 0 });
  s.addShape(pres.ShapeType.rect, { x: 0.7, y: 2.85, w: 0.55, h: 0.04, fill: { color: WATER }, line: { type: "none" } });
  s.addText("Flood Detection & Post-Disaster\nDamage Assessment", {
    x: 0.7, y: 3.0, w: 10.5, h: 1.8, fontFace: "Arial", fontSize: 40, color: INK, bold: true, margin: 0, lineSpacing: 46,
  });
  s.addText("Semantic segmentation of UAV/satellite imagery with deep learning\nSpace Technology & Earth Observation — Major Project", {
    x: 0.7, y: 4.85, w: 10, h: 0.8, fontFace: "Arial", fontSize: 15, color: DIM, margin: 0, lineSpacing: 22,
  });
  // simple decorative "satellite grid" motif, bottom-right quiet corner
  for (let i = 0; i < 6; i++) {
    s.addShape(pres.ShapeType.rect, { x: 10.6 + (i % 3) * 0.75, y: 5.6 + Math.floor(i / 3) * 0.75, w: 0.6, h: 0.6, fill: { color: PANEL }, line: { color: LINE, width: 1 } });
  }
  s.addShape(pres.ShapeType.rect, { x: 11.35, y: 6.35, w: 0.6, h: 0.6, fill: { color: WATER }, line: { type: "none" } });
}

// ---------------- SLIDE 2: PROBLEM ----------------
{
  const s = bgSlide(pres); n++;
  kicker(s, "01 · Problem");
  title(s, "Flood response is time-critical — imagery review isn't");
  const items = [
    ["Rapid triage is essential", "Responders must know where flooding is, how severe, and which structures are affected — within hours, not days."],
    ["Manual review doesn't scale", "Thousands of UAV/satellite images arrive after a disaster; analyst-by-analyst review is too slow."],
    ["Coarse tools miss the detail", "SAR-based flood-extent maps show water at large scale but can't tell a flooded road from a flooded building."],
  ];
  items.forEach((it, i) => {
    const x = 0.6 + i * 4.15;
    s.addShape(pres.ShapeType.roundRect, { x, y: 1.9, w: 3.85, h: 3.9, rectRadius: 0.08, fill: { color: PANEL }, line: { color: LINE, width: 1 } });
    s.addText(it[0], { x: x + 0.3, y: 2.15, w: 3.25, h: 0.9, fontFace: "Arial", fontSize: 18, color: INK, bold: true, margin: 0, lineSpacing: 22 });
    s.addText(it[1], { x: x + 0.3, y: 3.05, w: 3.25, h: 2.5, fontFace: "Arial", fontSize: 13.5, color: DIM, margin: 0, lineSpacing: 19 });
  });
  pageNum(s, pres, n);
}

// ---------------- SLIDE 3: WHY AI ----------------
{
  const s = bgSlide(pres); n++;
  kicker(s, "02 · Why deep learning");
  title(s, "Flood boundaries need pixel-level, class-aware judgment");
  s.addText(
    "A road under water and a dry road look almost identical from directly above except at their boundary. " +
    "Lighting, altitude, and viewing angle vary across every flight. Hand-crafted color/threshold rules cannot " +
    "generalize across this variability — a convolutional segmentation network can learn the relevant visual " +
    "cues directly from labeled examples.",
    { x: 0.6, y: 1.9, w: 6.6, h: 2.6, fontFace: "Arial", fontSize: 15.5, color: INK, margin: 0, lineSpacing: 24 }
  );
  s.addText("Classic rules → break on edge cases.  Learned features → generalize.", {
    x: 0.6, y: 4.7, w: 6.6, h: 0.5, fontFace: "Consolas", fontSize: 12.5, color: WATER, margin: 0,
  });
  // right side: mini "before/after" cards
  const cardY = 1.9;
  s.addShape(pres.ShapeType.roundRect, { x: 7.6, y: cardY, w: 5.1, h: 1.5, rectRadius: 0.08, fill: { color: PANEL }, line: { color: LINE, width: 1 } });
  s.addText("RULE-BASED THRESHOLD", { x: 7.9, y: cardY + 0.18, w: 4.5, h: 0.3, fontFace: "Consolas", fontSize: 11, color: DIM, charSpacing: 1 });
  s.addText("Fixed color/HSV cutoffs → fails under shadow,\nturbid water, mixed terrain", { x: 7.9, y: cardY + 0.55, w: 4.5, h: 0.8, fontFace: "Arial", fontSize: 13, color: INK, lineSpacing: 18 });
  s.addShape(pres.ShapeType.roundRect, { x: 7.6, y: cardY + 1.75, w: 5.1, h: 1.5, rectRadius: 0.08, fill: { color: PANEL }, line: { color: WATER, width: 1.25 } });
  s.addText("LEARNED SEGMENTATION (U-NET)", { x: 7.9, y: cardY + 1.93, w: 4.5, h: 0.3, fontFace: "Consolas", fontSize: 11, color: WATER, charSpacing: 1 });
  s.addText("Learns texture, context & boundary cues from\nlabeled examples → generalizes across scenes", { x: 7.9, y: cardY + 2.3, w: 4.5, h: 0.8, fontFace: "Arial", fontSize: 13, color: INK, lineSpacing: 18 });
  pageNum(s, pres, n);
}

// ---------------- SLIDE 4: DATASET ----------------
{
  const s = bgSlide(pres); n++;
  kicker(s, "03 · Dataset");
  title(s, "FloodNet — UAV imagery from Hurricane Harvey");
  const stats = [["2,343", "total images"], ["10", "segmentation classes"], ["~1,445", "pixel-labeled images"], ["60/20/20", "train / val / test split"]];
  stats.forEach((st, i) => {
    const x = 0.6 + i * 3.05;
    s.addText(st[0], { x, y: 1.95, w: 2.8, h: 0.7, fontFace: "Arial", fontSize: 30, color: WATER, bold: true, margin: 0 });
    s.addText(st[1], { x, y: 2.6, w: 2.8, h: 0.4, fontFace: "Consolas", fontSize: 11.5, color: DIM, margin: 0 });
  });
  s.addShape(pres.ShapeType.line, { x: 0.6, y: 3.25, w: 12.1, h: 0, line: { color: LINE, width: 1 } });

  s.addText("SEGMENTATION CLASSES", { x: 0.6, y: 3.5, w: 5, h: 0.3, fontFace: "Consolas", fontSize: 11, color: DIM, charSpacing: 1 });
  const classes = [
    ["Background", "282828"], ["Building-Flooded", "FF0000"], ["Building-Non-Flooded", "4682B4"],
    ["Road-Flooded", "FF8000"], ["Road-Non-Flooded", "8C8C8C"], ["Water", "3AA0FF"],
    ["Tree", "1E8449"], ["Vehicle", "F1C40F"], ["Pool", "17C9C9"], ["Grass", "27AE60"],
  ];
  classes.forEach((c, i) => {
    const col = i % 5, row = Math.floor(i / 5);
    const x = 0.6 + col * 2.45, y = 3.95 + row * 0.55;
    s.addShape(pres.ShapeType.rect, { x, y: y + 0.05, w: 0.18, h: 0.18, fill: { color: c[1] }, line: { type: "none" } });
    s.addText(c[0], { x: x + 0.3, y, w: 2.1, h: 0.32, fontFace: "Arial", fontSize: 11.5, color: INK, margin: 0 });
  });
  s.addText("Source: BinaLab/FloodNet-Challenge-EARTHVISION2021  ·  Rahnemoonfar et al., arXiv:2012.02951", {
    x: 0.6, y: 5.35, w: 11, h: 0.35, fontFace: "Consolas", fontSize: 10.5, color: DIM, margin: 0,
  });
  s.addText("Class imbalance (Background/Water/Tree dominate; Pool/Vehicle rare) directly shapes the loss-function design.", {
    x: 0.6, y: 5.75, w: 11.5, h: 0.5, fontFace: "Arial", fontSize: 13, italic: true, color: DIM, margin: 0,
  });
  pageNum(s, pres, n);
}

// ---------------- SLIDE 5: PIPELINE ----------------
{
  const s = bgSlide(pres); n++;
  kicker(s, "04 · Approach");
  title(s, "From raw UAV imagery to a trained segmentation model");
  const steps = [
    ["01", "Tile", "512×512 patches\nw/ reflection pad"],
    ["02", "Augment", "flip · rotate · color jitter\ncoarse dropout"],
    ["03", "Train", "U-Net (ResNet-34)\nDice + weighted CE"],
    ["04", "Evaluate", "mIoU · per-class IoU\nconfusion matrix"],
    ["05", "Serve", "FastAPI inference\n+ web UI"],
  ];
  steps.forEach((st, i) => {
    const x = 0.6 + i * 2.42;
    s.addShape(pres.ShapeType.roundRect, { x, y: 2.1, w: 2.15, h: 3.3, rectRadius: 0.08, fill: { color: PANEL }, line: { color: LINE, width: 1 } });
    s.addText(st[0], { x: x + 0.22, y: 2.3, w: 1.7, h: 0.5, fontFace: "Consolas", fontSize: 20, color: WATER, bold: true, margin: 0 });
    s.addText(st[1], { x: x + 0.22, y: 2.85, w: 1.7, h: 0.45, fontFace: "Arial", fontSize: 15, color: INK, bold: true, margin: 0 });
    s.addText(st[2], { x: x + 0.22, y: 3.35, w: 1.75, h: 1.9, fontFace: "Arial", fontSize: 11, color: DIM, margin: 0, lineSpacing: 15 });
    if (i < steps.length - 1) {
      s.addText("→", { x: x + 2.02, y: 3.35, w: 0.4, h: 0.6, fontFace: "Arial", fontSize: 18, color: DIM, align: "center", margin: 0 });
    }
  });
  pageNum(s, pres, n);
}

// ---------------- SLIDE 6: MODEL ARCHITECTURE ----------------
{
  const s = bgSlide(pres); n++;
  kicker(s, "05 · Model");
  title(s, "U-Net with a ResNet-34 encoder");
  s.addText(
    "Encoder-decoder with skip connections preserves fine boundary detail — critical for separating " +
    "thin classes (roads) and small objects (vehicles, pools) at the pixel level.",
    { x: 0.6, y: 1.85, w: 7.2, h: 1.0, fontFace: "Arial", fontSize: 14, color: DIM, margin: 0, lineSpacing: 19 }
  );
  const rows = [
    ["Encoder", "ResNet-34, ImageNet-pretrained", "Speed/accuracy trade-off; transfer learning aids a modest labeled set"],
    ["Decoder", "U-Net upsampling + skip connections", "Recovers spatial detail lost during downsampling"],
    ["Loss", "0.5 × Dice + 0.5 × weighted Cross-Entropy", "Handles heavy class imbalance (rare Pool/Vehicle classes)"],
    ["Optimizer", "AdamW, cosine LR schedule", "Stable fine-tuning with weight decay to limit overfitting"],
  ];
  let y = 3.0;
  rows.forEach((r) => {
    s.addShape(pres.ShapeType.rect, { x: 0.6, y, w: 12.1, h: 0.78, fill: { color: PANEL }, line: { color: LINE, width: 0.75 } });
    s.addText(r[0], { x: 0.85, y: y + 0.08, w: 1.7, h: 0.6, fontFace: "Consolas", fontSize: 12.5, color: WATER, bold: true, valign: "middle", margin: 0 });
    s.addText(r[1], { x: 2.6, y: y + 0.08, w: 3.6, h: 0.6, fontFace: "Arial", fontSize: 12.5, color: INK, valign: "middle", margin: 0 });
    s.addText(r[2], { x: 6.35, y: y + 0.08, w: 6.15, h: 0.6, fontFace: "Arial", fontSize: 11.5, color: DIM, valign: "middle", margin: 0 });
    y += 0.9;
  });
  pageNum(s, pres, n);
}

// ---------------- SLIDE 7: SYSTEM ARCHITECTURE ----------------
{
  const s = bgSlide(pres); n++;
  kicker(s, "06 · System architecture");
  title(s, "End-to-end request flow");
  const boxes = [
    ["Frontend", "HTML / CSS / JS\nupload UI + overlay viewer"],
    ["Backend API", "FastAPI + Uvicorn\n/predict · /health · /classes"],
    ["Segmentation Model", "PyTorch U-Net\n(ResNet-34 encoder)"],
  ];
  boxes.forEach((b, i) => {
    const x = 0.7 + i * 4.35;
    s.addShape(pres.ShapeType.roundRect, { x, y: 2.6, w: 3.7, h: 1.9, rectRadius: 0.08, fill: { color: PANEL }, line: { color: i === 1 ? WATER : LINE, width: i === 1 ? 1.25 : 1 } });
    s.addText(b[0], { x: x + 0.25, y: 2.85, w: 3.2, h: 0.45, fontFace: "Arial", fontSize: 16, color: INK, bold: true, margin: 0 });
    s.addText(b[1], { x: x + 0.25, y: 3.35, w: 3.2, h: 1.0, fontFace: "Arial", fontSize: 11.5, color: DIM, margin: 0, lineSpacing: 16 });
    if (i < boxes.length - 1) {
      s.addText("→", { x: x + 3.72, y: 3.3, w: 0.6, h: 0.6, fontFace: "Arial", fontSize: 22, color: WATER, align: "center", margin: 0 });
    }
  });
  s.addText("image upload  →  multipart POST  →  tensor  →  class map  →  mask + flood stats (JSON)  →  rendered overlay", {
    x: 0.7, y: 5.0, w: 11.9, h: 0.5, fontFace: "Consolas", fontSize: 11.5, color: DIM, align: "center", margin: 0,
  });
  s.addText("Falls back automatically to a documented HSV heuristic segmenter when no trained checkpoint is present — API + UI are demonstrable end-to-end at all times.", {
    x: 0.7, y: 5.7, w: 11.9, h: 0.6, fontFace: "Arial", fontSize: 12.5, italic: true, color: DIM, align: "center", margin: 0,
  });
  pageNum(s, pres, n);
}

// ---------------- SLIDE 8: DEMO ----------------
{
  const s = bgSlide(pres); n++;
  kicker(s, "07 · Working demonstration");
  title(s, "Upload → segmentation → flood report");
  s.addImage({ path: "assets/test_flood.jpg", x: 0.7, y: 2.0, w: 3.6, h: 2.4 });
  s.addText("INPUT", { x: 0.7, y: 4.45, w: 3.6, h: 0.3, fontFace: "Consolas", fontSize: 10.5, color: DIM, align: "center" });
  s.addImage({ path: "assets/overlay.png", x: 4.55, y: 2.0, w: 3.6, h: 2.4 });
  s.addText("SEGMENTATION OVERLAY", { x: 4.55, y: 4.45, w: 3.6, h: 0.3, fontFace: "Consolas", fontSize: 10.5, color: DIM, align: "center" });

  const cardX = 8.55;
  s.addShape(pres.ShapeType.roundRect, { x: cardX, y: 2.0, w: 4.05, h: 2.9, rectRadius: 0.08, fill: { color: PANEL }, line: { color: ALERT, width: 1.25 } });
  s.addText("FLOOD-AFFECTED AREA", { x: cardX + 0.3, y: 2.25, w: 3.5, h: 0.3, fontFace: "Consolas", fontSize: 10.5, color: DIM, charSpacing: 1 });
  s.addText("36.8%", { x: cardX + 0.3, y: 2.55, w: 3.5, h: 0.7, fontFace: "Arial", fontSize: 34, color: ALERT, bold: true, margin: 0 });
  s.addText("Severe flooding", { x: cardX + 0.3, y: 3.2, w: 3.5, h: 0.4, fontFace: "Arial", fontSize: 13, color: DIM, margin: 0 });
  s.addShape(pres.ShapeType.line, { x: cardX + 0.3, y: 3.7, w: 3.45, h: 0, line: { color: LINE, width: 1 } });
  const miniStats = [["Water", "36.3%"], ["Building-Flooded", "0.5%"], ["Grass", "58.9%"]];
  miniStats.forEach((m, i) => {
    s.addText(m[0], { x: cardX + 0.3, y: 3.85 + i * 0.35, w: 2.4, h: 0.3, fontFace: "Arial", fontSize: 11.5, color: INK, margin: 0 });
    s.addText(m[1], { x: cardX + 2.6, y: 3.85 + i * 0.35, w: 1.1, h: 0.3, fontFace: "Consolas", fontSize: 11.5, color: DIM, align: "right", margin: 0 });
  });
  s.addText("Verified end-to-end: FastAPI backend + web frontend, ~124ms inference (CPU, demo mode).", {
    x: 0.7, y: 4.9, w: 11.9, h: 0.5, fontFace: "Arial", fontSize: 12.5, italic: true, color: DIM, margin: 0,
  });
  pageNum(s, pres, n);
}

// ---------------- SLIDE 9: TECH STACK ----------------
{
  const s = bgSlide(pres); n++;
  kicker(s, "08 · Technology stack");
  title(s, "Tools chosen for each layer");
  const stack = [
    ["Model", "PyTorch · segmentation_models_pytorch"],
    ["Data pipeline", "OpenCV · Albumentations"],
    ["Backend", "FastAPI · Uvicorn"],
    ["Frontend", "HTML · CSS · vanilla JS"],
    ["Evaluation", "scikit-learn · NumPy"],
  ];
  stack.forEach((r, i) => {
    const y = 2.0 + i * 0.85;
    s.addShape(pres.ShapeType.rect, { x: 0.7, y, w: 11.9, h: 0.65, fill: { color: PANEL }, line: { color: LINE, width: 0.75 } });
    s.addText(r[0], { x: 1.0, y, w: 2.8, h: 0.65, fontFace: "Arial", fontSize: 14, color: WATER, bold: true, valign: "middle", margin: 0 });
    s.addText(r[1], { x: 3.9, y, w: 8.4, h: 0.65, fontFace: "Consolas", fontSize: 12.5, color: INK, valign: "middle", margin: 0 });
  });
  pageNum(s, pres, n);
}

// ---------------- SLIDE 10: DELIVERABLES ----------------
{
  const s = bgSlide(pres); n++;
  kicker(s, "09 · Deliverables & integrity");
  title(s, "Everything submitted");
  const deliv = ["GitHub Repository", "Technical Report", "Presentation", "Working Demonstration", "API Documentation"];
  deliv.forEach((d, i) => {
    const x = 0.7 + (i % 3) * 4.05;
    const y = 2.0 + Math.floor(i / 3) * 1.15;
    s.addShape(pres.ShapeType.roundRect, { x, y, w: 3.75, h: 0.9, rectRadius: 0.08, fill: { color: PANEL }, line: { color: OK, width: 1 } });
    s.addText("✓", { x: x + 0.2, y, w: 0.5, h: 0.9, fontFace: "Arial", fontSize: 18, color: OK, valign: "middle", margin: 0 });
    s.addText(d, { x: x + 0.65, y, w: 3.0, h: 0.9, fontFace: "Arial", fontSize: 13.5, color: INK, valign: "middle", margin: 0 });
  });
  s.addShape(pres.ShapeType.line, { x: 0.7, y: 4.5, w: 11.9, h: 0, line: { color: LINE, width: 1 } });
  s.addText("ACKNOWLEDGEMENTS", { x: 0.7, y: 4.7, w: 5, h: 0.3, fontFace: "Consolas", fontSize: 11, color: DIM, charSpacing: 1 });
  s.addText(
    "Dataset: Rahnemoonfar et al. (2021), FloodNet — BinaLab (arXiv:2012.02951)\n" +
    "Model: U-Net (Ronneberger et al., 2015) via segmentation_models_pytorch (Yakubovskiy, 2019)\n" +
    "Context: NASA Disaster Program (disasters.nasa.gov)",
    { x: 0.7, y: 5.05, w: 11.5, h: 1.2, fontFace: "Arial", fontSize: 12.5, color: DIM, margin: 0, lineSpacing: 19 }
  );
  pageNum(s, pres, n);
}

pres.writeFile({ fileName: "Presentation.pptx" }).then(() => console.log("wrote Presentation.pptx"));
