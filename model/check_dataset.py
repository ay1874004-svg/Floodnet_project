from pathlib import Path

image_dir = Path("../dataset/FloodNet/Train/Labeled/image")
mask_dir = Path("../dataset/FloodNet/Train/Labeled/mask")

images = {p.stem: p for p in image_dir.glob("*.jpg")}
masks = {p.stem.replace("_lab", ""): p for p in mask_dir.glob("*.png")}

print("Images :", len(images))
print("Masks  :", len(masks))

matched = set(images.keys()) & set(masks.keys())

print("Matched:", len(matched))

missing_masks = set(images.keys()) - set(masks.keys())
missing_images = set(masks.keys()) - set(images.keys())

print("Images without mask :", len(missing_masks))
print("Masks without image :", len(missing_images))

if missing_masks:
    print("\nFirst 10 images without masks:")
    print(list(sorted(missing_masks))[:10])

if missing_images:
    print("\nFirst 10 masks without images:")
    print(list(sorted(missing_images))[:10])