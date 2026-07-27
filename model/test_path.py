from pathlib import Path

path = Path("../dataset/FloodNet/Train/Labeled/image")

print("Exists :", path.exists())
print("Absolute Path :", path.resolve())

if path.exists():
    print("Files :", len(list(path.glob("*.jpg"))))