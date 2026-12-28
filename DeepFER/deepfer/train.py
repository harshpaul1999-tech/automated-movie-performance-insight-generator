"""Train, validate, and hold out a test set for DeepFER."""

from __future__ import annotations

import argparse
import csv
import json
import os
import platform
import random
from collections import Counter
from pathlib import Path
from typing import Any

import numpy as np
import torch
import torchvision
from sklearn.model_selection import train_test_split
from torch import nn
from torch.utils.data import DataLoader

from deepfer.data import (
    EMOTION_CLASSES,
    EmotionImageDataset,
    audit_dataset,
    clean_samples,
    image_transforms,
)
from deepfer.metrics import classification_metrics, save_evaluation
from deepfer.models import create_model


def seed_everything(seed: int) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)
    if hasattr(torch.backends, "cudnn"):
        torch.backends.cudnn.deterministic = True
        torch.backends.cudnn.benchmark = False


def select_device(requested: str) -> torch.device:
    if requested != "auto":
        return torch.device(requested)
    if torch.cuda.is_available():
        return torch.device("cuda")
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return torch.device("mps")
    return torch.device("cpu")


def run_epoch(
    model: nn.Module,
    loader: DataLoader,
    criterion: nn.Module,
    device: torch.device,
    optimizer: torch.optim.Optimizer | None = None,
    use_amp: bool = False,
    scaler: Any = None,
) -> tuple[float, dict[str, Any], list[int], list[int]]:
    training = optimizer is not None
    model.train(training)
    total_loss = 0.0
    total_items = 0
    true_labels: list[int] = []
    predicted_labels: list[int] = []
    if scaler is None:
        if hasattr(torch, "amp") and hasattr(torch.amp, "GradScaler"):
            scaler = torch.amp.GradScaler("cuda", enabled=use_amp)
        else:
            scaler = torch.cuda.amp.GradScaler(enabled=use_amp)

    for images, labels in loader:
        images = images.to(device, non_blocking=True)
        labels = labels.to(device, non_blocking=True)
        if training:
            optimizer.zero_grad(set_to_none=True)

        with torch.set_grad_enabled(training):
            with torch.autocast(device_type="cuda", enabled=use_amp):
                logits = model(images)
                loss = criterion(logits, labels)
            if training:
                scaler.scale(loss).backward()
                scaler.unscale_(optimizer)
                nn.utils.clip_grad_norm_(model.parameters(), max_norm=2.0)
                scaler.step(optimizer)
                scaler.update()

        count = labels.size(0)
        total_loss += float(loss.detach().item()) * count
        total_items += count
        true_labels.extend(labels.detach().cpu().tolist())
        predicted_labels.extend(logits.argmax(dim=1).detach().cpu().tolist())

    metrics, _ = classification_metrics(
        true_labels,
        predicted_labels,
        list(EMOTION_CLASSES),
    )
    mean_loss = total_loss / max(total_items, 1)
    return mean_loss, metrics, true_labels, predicted_labels


def make_loader(
    samples,
    image_size: int,
    training: bool,
    batch_size: int,
    workers: int,
    device: torch.device,
) -> DataLoader:
    dataset = EmotionImageDataset(
        samples,
        transform=image_transforms(image_size=image_size, training=training),
    )
    return DataLoader(
        dataset,
        batch_size=batch_size,
        shuffle=training,
        num_workers=workers,
        pin_memory=device.type == "cuda",
        persistent_workers=workers > 0,
    )


def save_history(history: list[dict[str, Any]], output: Path) -> None:
    if not history:
        return
    with (output / "training_history.csv").open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=list(history[0].keys()))
        writer.writeheader()
        writer.writerows(history)


def parser() -> argparse.ArgumentParser:
    command = argparse.ArgumentParser(description="Train the DeepFER emotion classifier.")
    command.add_argument(
        "--data-dir",
        default=os.environ.get("DEEPFER_DATA_DIR", "data/images"),
        help="Dataset root with train/ and validation/ class folders.",
    )
    command.add_argument("--output-dir", default="artifacts")
    command.add_argument(
        "--model",
        choices=("mobilenet_v3_small", "custom_cnn"),
        default="mobilenet_v3_small",
    )
    command.add_argument("--image-size", type=int, default=96)
    command.add_argument("--epochs", type=int, default=30)
    command.add_argument("--batch-size", type=int, default=64)
    command.add_argument("--workers", type=int, default=0)
    command.add_argument("--learning-rate", type=float, default=1e-3)
    command.add_argument("--weight-decay", type=float, default=1e-4)
    command.add_argument("--test-size", type=float, default=0.15)
    command.add_argument("--patience", type=int, default=6)
    command.add_argument("--seed", type=int, default=42)
    command.add_argument("--device", default="auto", help="auto, cpu, cuda, or mps.")
    command.add_argument("--label-smoothing", type=float, default=0.05)
    command.add_argument("--amp", action="store_true", help="Use mixed precision on CUDA.")
    command.add_argument(
        "--from-scratch",
        action="store_true",
        help="Initialize MobileNetV3 without ImageNet weights.",
    )
    return command


def main() -> None:
    args = parser().parse_args()
    seed_everything(args.seed)
    device = select_device(args.device)
    output = Path(args.output_dir)
    output.mkdir(parents=True, exist_ok=True)

    root, audit_rows, audit_summary = audit_dataset(args.data_dir)
    (output / "data_audit.json").write_text(
        json.dumps(audit_summary, indent=2), encoding="utf-8"
    )
    all_samples = clean_samples(audit_rows, root)
    train_pool = [sample for sample in all_samples if sample.split == "train"]
    validation_samples = [
        sample for sample in all_samples if sample.split == "validation"
    ]
    train_samples, test_samples = train_test_split(
        train_pool,
        test_size=args.test_size,
        random_state=args.seed,
        stratify=[sample.label for sample in train_pool],
    )
    if not train_samples or not validation_samples or not test_samples:
        raise ValueError("Training, validation, and test splits must all contain images.")

    print(
        f"Using {len(train_samples):,} train, {len(validation_samples):,} validation, "
        f"and {len(test_samples):,} held-out test images on {device}."
    )
    train_loader = make_loader(
        train_samples, args.image_size, True, args.batch_size, args.workers, device
    )
    validation_loader = make_loader(
        validation_samples,
        args.image_size,
        False,
        args.batch_size,
        args.workers,
        device,
    )
    test_loader = make_loader(
        test_samples, args.image_size, False, args.batch_size, args.workers, device
    )

    model = create_model(
        model_name=args.model,
        num_classes=len(EMOTION_CLASSES),
        pretrained=(args.model == "mobilenet_v3_small" and not args.from_scratch),
    ).to(device)

    class_counts = Counter(sample.label for sample in train_samples)
    class_weights = torch.tensor(
        [
            len(train_samples) / (len(EMOTION_CLASSES) * max(class_counts[index], 1))
            for index in range(len(EMOTION_CLASSES))
        ],
        dtype=torch.float32,
        device=device,
    )
    criterion = nn.CrossEntropyLoss(
        weight=class_weights,
        label_smoothing=args.label_smoothing,
    )

    backbone_parameters = [
        parameter
        for name, parameter in model.named_parameters()
        if parameter.requires_grad and name.startswith("features.")
    ]
    head_parameters = [
        parameter
        for name, parameter in model.named_parameters()
        if parameter.requires_grad and not name.startswith("features.")
    ]
    backbone_rate = (
        args.learning_rate * 0.1
        if args.model == "mobilenet_v3_small"
        else args.learning_rate
    )
    parameter_groups = []
    if backbone_parameters:
        parameter_groups.append({"params": backbone_parameters, "lr": backbone_rate})
    if head_parameters:
        parameter_groups.append({"params": head_parameters, "lr": args.learning_rate})
    optimizer = torch.optim.AdamW(
        parameter_groups,
        weight_decay=args.weight_decay,
    )
    scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(
        optimizer,
        mode="max",
        factor=0.5,
        patience=2,
    )
    use_amp = args.amp and device.type == "cuda"
    if hasattr(torch, "amp") and hasattr(torch.amp, "GradScaler"):
        scaler = torch.amp.GradScaler("cuda", enabled=use_amp)
    else:
        scaler = torch.cuda.amp.GradScaler(enabled=use_amp)
    best_score = -1.0
    best_epoch = 0
    stale_epochs = 0
    history: list[dict[str, Any]] = []
    checkpoint_path = output / "model_best.pt"

    for epoch in range(1, args.epochs + 1):
        train_loss, train_metrics, _, _ = run_epoch(
            model, train_loader, criterion, device, optimizer, use_amp, scaler
        )
        validation_loss, validation_metrics, _, _ = run_epoch(
            model, validation_loader, criterion, device
        )
        validation_f1 = validation_metrics["macro_f1"]
        scheduler.step(validation_f1)
        row = {
            "epoch": epoch,
            "train_loss": train_loss,
            "train_accuracy": train_metrics["accuracy"],
            "train_macro_f1": train_metrics["macro_f1"],
            "validation_loss": validation_loss,
            "validation_accuracy": validation_metrics["accuracy"],
            "validation_macro_f1": validation_f1,
            "learning_rate": optimizer.param_groups[-1]["lr"],
        }
        history.append(row)
        print(
            f"Epoch {epoch:02d}/{args.epochs} "
            f"train loss={train_loss:.4f} macro-F1={train_metrics['macro_f1']:.4f} "
            f"validation loss={validation_loss:.4f} macro-F1={validation_f1:.4f}"
        )

        if validation_f1 > best_score:
            best_score = validation_f1
            best_epoch = epoch
            stale_epochs = 0
            torch.save(
                {
                    "state_dict": model.state_dict(),
                    "model_name": args.model,
                    "class_names": list(EMOTION_CLASSES),
                    "image_size": args.image_size,
                    "epoch": epoch,
                    "validation_macro_f1": best_score,
                },
                checkpoint_path,
            )
        else:
            stale_epochs += 1
        if stale_epochs >= args.patience:
            print(f"Early stopping after {epoch} epochs.")
            break

    save_history(history, output)
    checkpoint = torch.load(checkpoint_path, map_location=device, weights_only=True)
    model.load_state_dict(checkpoint["state_dict"])
    for split_name, loader in (
        ("validation", validation_loader),
        ("test", test_loader),
    ):
        loss, metrics, true_labels, predicted_labels = run_epoch(
            model, loader, criterion, device
        )
        metrics["loss"] = loss
        metrics["sample_count"] = len(true_labels)
        save_evaluation(
            metrics,
            classification_metrics(true_labels, predicted_labels, list(EMOTION_CLASSES))[1],
            output,
            split_name,
        )
        print(
            f"{split_name.title()} accuracy={metrics['accuracy']:.4f}, "
            f"macro-F1={metrics['macro_f1']:.4f}, weighted-F1={metrics['weighted_f1']:.4f}"
        )

    (output / "training_summary.json").write_text(
        json.dumps(
            {
                "model": args.model,
                "device": str(device),
                "python_version": platform.python_version(),
                "torch_version": torch.__version__,
                "torchvision_version": torchvision.__version__,
                "best_epoch": best_epoch,
                "best_validation_macro_f1": best_score,
                "train_count": len(train_samples),
                "validation_count": len(validation_samples),
                "test_count": len(test_samples),
                "class_names": list(EMOTION_CLASSES),
                "image_size": args.image_size,
                "seed": args.seed,
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    print(f"Saved best model and evaluation reports in {output.resolve()}")


if __name__ == "__main__":
    main()
