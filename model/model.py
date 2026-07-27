"""
model.py
========
Segmentation model definition.

Architecture choice: U-Net with a ResNet-34 encoder pretrained on ImageNet, via
`segmentation_models_pytorch` (open-source, MIT licensed -- cited in README).

Why U-Net + ResNet-34 (engineering justification):
  - U-Net's encoder-decoder with skip connections recovers fine spatial detail lost
    during downsampling, which matters here because "flooded" vs "non-flooded" is
    often decided by boundary pixels (e.g., a road's edge touching water).
  - ResNet-34 is a good accuracy/speed trade-off for a course-project deployment
    target (CPU-friendly for inference, GPU-friendly for training) compared to
    heavier encoders (ResNet-101, EfficientNet-B7) that would slow the demo API.
  - ImageNet pretraining is important because FloodNet's labeled set is small
    (~1,445 labeled images) -- transfer learning from natural images significantly
    speeds convergence and improves generalization versus training from scratch.
"""
import segmentation_models_pytorch as smp
import torch.nn as nn

NUM_CLASSES = 10


def build_model(num_classes: int = NUM_CLASSES, encoder: str = "resnet34") -> nn.Module:
    model = smp.Unet(
        encoder_name=encoder,
        encoder_weights="imagenet",
        in_channels=3,
        classes=num_classes,
    )
    return model


if __name__ == "__main__":
    import torch
    m = build_model()
    x = torch.randn(1, 3, 512, 512)
    y = m(x)
    print("output shape:", y.shape)  # (1, 10, 512, 512)
