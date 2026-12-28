"""Local OpenCV webcam demo. Predictions are refreshed at the selected interval."""

from __future__ import annotations

import argparse
import time

import cv2
from PIL import Image
import torch

from deepfer.inference import load_checkpoint, predict_tensor, prepare_image


def main() -> None:
    parser = argparse.ArgumentParser(description="Run DeepFER on a local webcam.")
    parser.add_argument(
        "--checkpoint",
        default="artifacts/custom_cnn/model_best.pt",
    )
    parser.add_argument("--camera", type=int, default=0)
    parser.add_argument("--interval", type=float, default=0.3)
    args = parser.parse_args()

    model, metadata, device = load_checkpoint(args.checkpoint)
    camera = cv2.VideoCapture(args.camera)
    camera.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
    camera.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
    if not camera.isOpened():
        raise RuntimeError(f"Could not open camera index {args.camera}.")

    cascade = cv2.CascadeClassifier(
        cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
    )
    cached_boxes = []
    cached_predictions = []
    last_inference = 0.0
    try:
        while True:
            success, frame = camera.read()
            if not success:
                break
            frame = cv2.flip(frame, 1)
            now = time.monotonic()
            if now - last_inference >= max(args.interval, 0.05):
                gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
                cached_boxes = list(
                    cascade.detectMultiScale(
                        gray,
                        scaleFactor=1.1,
                        minNeighbors=5,
                        minSize=(32, 32),
                    )
                )
                cached_predictions = []
                for x, y, width, height in cached_boxes:
                    margin_x = int(width * 0.15)
                    margin_y = int(height * 0.15)
                    left = max(0, x - margin_x)
                    top = max(0, y - margin_y)
                    right = min(frame.shape[1], x + width + margin_x)
                    bottom = min(frame.shape[0], y + height + margin_y)
                    crop = Image.fromarray(
                        cv2.cvtColor(frame[top:bottom, left:right], cv2.COLOR_BGR2RGB)
                    )
                    _, tensor, _ = prepare_image(
                        crop,
                        metadata["image_size"],
                        face_crop=False,
                    )
                    prediction = predict_tensor(
                        model,
                        tensor,
                        metadata["class_names"],
                        device,
                        top_k=1,
                    )[0]
                    cached_predictions.append(prediction)
                last_inference = now

            for box, prediction in zip(cached_boxes, cached_predictions):
                x, y, width, height = box
                text = (
                    f'{prediction["emotion"]} '
                    f'{prediction["probability"] * 100:.1f}%'
                )
                cv2.rectangle(frame, (x, y), (x + width, y + height), (60, 220, 120), 2)
                cv2.putText(
                    frame,
                    text,
                    (x, max(24, y - 10)),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.65,
                    (60, 220, 120),
                    2,
                    cv2.LINE_AA,
                )
            cv2.putText(
                frame,
                "Press Q to quit",
                (16, 28),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.65,
                (255, 255, 255),
                2,
                cv2.LINE_AA,
            )
            cv2.imshow("DeepFER webcam", frame)
            if cv2.waitKey(1) & 0xFF in (ord("q"), ord("Q")):
                break
    finally:
        camera.release()
        cv2.destroyAllWindows()


if __name__ == "__main__":
    main()
