"""Shared checkpoint loading and image prediction helpers."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import numpy as np
import torch
from PIL import Image
from torchvision import transforms

from deepfer.data import EMOTION_CLASSES, IMAGENET_MEAN, IMAGENET_STD
from deepfer.models import create_model


def choose_device(requested: str = "auto") -> torch.device:
    if requested != "auto":
        return torch.device(requested)
    if torch.cuda.is_available():
        return torch.device("cuda")
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return torch.device("mps")
    return torch.device("cpu")


def load_checkpoint(
    checkpoint_path: str | Path,
    device: str = "auto",
) -> tuple[torch.nn.Module, dict[str, Any], torch.device]:
    selected_device = choose_device(device)
    checkpoint = torch.load(
        Path(checkpoint_path),
        map_location=selected_device,
        weights_only=True,
    )
    class_names = checkpoint.get("class_names", list(EMOTION_CLASSES))
    model = create_model(
        model_name=checkpoint["model_name"],
        num_classes=len(class_names),
        pretrained=False,
    )
    model.load_state_dict(checkpoint["state_dict"])
    model.to(selected_device).eval()
    metadata = {
        "model_name": checkpoint["model_name"],
        "class_names": class_names,
        "image_size": int(checkpoint.get("image_size", 96)),
        "epoch": checkpoint.get("epoch"),
        "validation_macro_f1": checkpoint.get("validation_macro_f1"),
    }
    return model, metadata, selected_device


def crop_largest_face(image: Image.Image) -> tuple[Image.Image, bool]:
    """Crop the largest visible face when OpenCV's bundled Haar cascade finds one."""
    rgb = np.asarray(image.convert("RGB"))
    try:
        import cv2

        gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        cascade = cv2.CascadeClassifier(
            str(Path(cv2.data.haarcascades) / "haarcascade_frontalface_default.xml")
        )
        faces = cascade.detectMultiScale(
            gray,
            scaleFactor=1.1,
            minNeighbors=5,
            minSize=(24, 24),
        )
        if len(faces) == 0:
            return image.convert("RGB"), False
        x, y, width, height = max(faces, key=lambda box: int(box[2]) * int(box[3]))
        margin_x = int(width * 0.15)
        margin_y = int(height * 0.15)
        left = max(0, int(x) - margin_x)
        top = max(0, int(y) - margin_y)
        right = min(rgb.shape[1], int(x + width) + margin_x)
        bottom = min(rgb.shape[0], int(y + height) + margin_y)
        return Image.fromarray(rgb[top:bottom, left:right]), True
    except (ImportError, AttributeError, OSError):
        return image.convert("RGB"), False


def prepare_image(
    image: Image.Image,
    image_size: int,
    face_crop: bool = True,
) -> tuple[Image.Image, torch.Tensor, bool]:
    prepared = image.convert("RGB")
    found_face = False
    if face_crop:
        prepared, found_face = crop_largest_face(prepared)
    transform = transforms.Compose(
        [
            transforms.Resize((image_size, image_size)),
            transforms.ToTensor(),
            transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
        ]
    )
    model_input = prepared.convert("L").convert("RGB")
    return prepared, transform(model_input), found_face


@torch.inference_mode()
def predict_tensor(
    model: torch.nn.Module,
    image_tensor: torch.Tensor,
    class_names: list[str],
    device: torch.device,
    top_k: int = 3,
) -> list[dict[str, float | str]]:
    logits = model(image_tensor.unsqueeze(0).to(device))
    probabilities = torch.softmax(logits, dim=1)[0]
    values, indices = torch.topk(
        probabilities,
        k=min(top_k, len(class_names)),
    )
    return [
        {"emotion": class_names[int(index)], "probability": float(value)}
        for value, index in zip(values.cpu(), indices.cpu())
    ]
