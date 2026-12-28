"""Model architectures used by DeepFER."""

from __future__ import annotations

from torch import nn


class ConvBlock(nn.Module):
    def __init__(self, in_channels: int, out_channels: int, dropout: float) -> None:
        super().__init__()
        self.layers = nn.Sequential(
            nn.Conv2d(in_channels, out_channels, kernel_size=3, padding=1, bias=False),
            nn.BatchNorm2d(out_channels),
            nn.GELU(),
            nn.Conv2d(out_channels, out_channels, kernel_size=3, padding=1, bias=False),
            nn.BatchNorm2d(out_channels),
            nn.GELU(),
            nn.MaxPool2d(kernel_size=2),
            nn.Dropout2d(dropout),
        )

    def forward(self, inputs):
        return self.layers(inputs)


class CustomCNN(nn.Module):
    """Compact three-stage CNN with adaptive pooling and dropout."""

    def __init__(self, num_classes: int) -> None:
        super().__init__()
        self.features = nn.Sequential(
            ConvBlock(3, 32, 0.08),
            ConvBlock(32, 64, 0.12),
            ConvBlock(64, 128, 0.18),
        )
        self.pool = nn.AdaptiveAvgPool2d((1, 1))
        self.classifier = nn.Sequential(
            nn.Flatten(),
            nn.Linear(128, 128),
            nn.GELU(),
            nn.Dropout(0.4),
            nn.Linear(128, num_classes),
        )

    def forward(self, inputs):
        return self.classifier(self.pool(self.features(inputs)))


def create_model(
    model_name: str,
    num_classes: int,
    pretrained: bool = True,
    fine_tune_last_blocks: int = 2,
):
    """Create either the baseline CNN or an ImageNet MobileNetV3 transfer model."""
    if model_name == "custom_cnn":
        return CustomCNN(num_classes)
    if model_name != "mobilenet_v3_small":
        raise ValueError(f"Unknown model architecture: {model_name}")

    from torchvision.models import MobileNet_V3_Small_Weights, mobilenet_v3_small

    weights = MobileNet_V3_Small_Weights.DEFAULT if pretrained else None
    model = mobilenet_v3_small(weights=weights)
    input_features = model.classifier[-1].in_features
    model.classifier[-1] = nn.Linear(input_features, num_classes)

    if pretrained:
        for parameter in model.features.parameters():
            parameter.requires_grad = False
        for block in model.features[-fine_tune_last_blocks:]:
            for parameter in block.parameters():
                parameter.requires_grad = True
    return model
