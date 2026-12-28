"""Grad-CAM visual explanations for the predicted class."""

from __future__ import annotations

import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image
from torch import nn


def gradcam_overlay(
    model: nn.Module,
    image_tensor: torch.Tensor,
    original_image: Image.Image,
    target_class: int,
    device: torch.device,
    opacity: float = 0.38,
) -> Image.Image:
    convolution_layers = [
        module for module in model.modules() if isinstance(module, nn.Conv2d)
    ]
    if not convolution_layers:
        raise ValueError("Grad-CAM requires a model with convolution layers.")
    target_layer = convolution_layers[-1]
    captured: dict[str, torch.Tensor] = {}

    def capture_activation(_module, _inputs, output):
        captured["activation"] = output
        output.register_hook(lambda gradient: captured.__setitem__("gradient", gradient))

    handle = target_layer.register_forward_hook(capture_activation)
    model.eval()
    model.zero_grad(set_to_none=True)
    try:
        inputs = image_tensor.unsqueeze(0).to(device)
        logits = model(inputs)
        logits[0, target_class].backward()
    finally:
        handle.remove()

    activation = captured.get("activation")
    gradient = captured.get("gradient")
    if activation is None or gradient is None:
        raise RuntimeError("Could not capture gradients for Grad-CAM.")
    weights = gradient.mean(dim=(2, 3), keepdim=True)
    heatmap = F.relu((weights * activation).sum(dim=1, keepdim=True))
    heatmap = F.interpolate(
        heatmap,
        size=(original_image.height, original_image.width),
        mode="bilinear",
        align_corners=False,
    )[0, 0]
    heatmap = heatmap.detach().cpu().numpy()
    heatmap = (heatmap - heatmap.min()) / max(float(heatmap.max() - heatmap.min()), 1e-8)

    import matplotlib

    colors = matplotlib.colormaps["magma"](heatmap)[..., :3]
    colors = (colors * 255).astype(np.uint8)
    base = np.asarray(original_image.convert("RGB"), dtype=np.float32)
    overlay = (1 - opacity) * base + opacity * colors.astype(np.float32)
    return Image.fromarray(np.clip(overlay, 0, 255).astype(np.uint8))
