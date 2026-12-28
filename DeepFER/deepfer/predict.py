"""Predict emotion scores for one image from the command line."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image

from deepfer.inference import load_checkpoint, predict_tensor, prepare_image


def main() -> None:
    parser = argparse.ArgumentParser(description="Classify a face image with DeepFER.")
    parser.add_argument(
        "--checkpoint",
        default="artifacts/custom_cnn/model_best.pt",
    )
    parser.add_argument("--image", required=True)
    parser.add_argument("--no-face-crop", action="store_true")
    args = parser.parse_args()

    model, metadata, device = load_checkpoint(args.checkpoint)
    with Image.open(Path(args.image)) as image:
        prepared, tensor, face_found = prepare_image(
            image,
            image_size=metadata["image_size"],
            face_crop=not args.no_face_crop,
        )
    predictions = predict_tensor(
        model,
        tensor,
        metadata["class_names"],
        device,
        top_k=len(metadata["class_names"]),
    )
    print(
        json.dumps(
            {
                "image": str(Path(args.image)),
                "face_crop_applied": face_found,
                "top_prediction": predictions[0],
                "probabilities": predictions,
                "note": "Scores describe learned expression categories, not a person's internal state.",
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
