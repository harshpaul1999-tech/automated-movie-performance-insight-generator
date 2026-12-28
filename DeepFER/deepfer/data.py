"""Image-folder discovery, integrity checks, cleaning, and transforms."""

from __future__ import annotations

import hashlib
from collections import Counter, defaultdict
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from PIL import Image

EMOTION_CLASSES = (
    "angry",
    "disgust",
    "fear",
    "happy",
    "neutral",
    "sad",
    "surprise",
)
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}
IMAGENET_MEAN = (0.485, 0.456, 0.406)
IMAGENET_STD = (0.229, 0.224, 0.225)


@dataclass(frozen=True)
class Sample:
    path: Path
    emotion: str
    split: str
    sha256: str

    @property
    def label(self) -> int:
        return EMOTION_CLASSES.index(self.emotion)


class EmotionImageDataset:
    """Lazily load RGB images from a cleaned sample manifest."""

    def __init__(self, samples: list[Sample], transform: Any = None) -> None:
        self.samples = samples
        self.transform = transform

    def __len__(self) -> int:
        return len(self.samples)

    def __getitem__(self, index: int) -> tuple[Any, int]:
        sample = self.samples[index]
        with Image.open(sample.path) as image:
            image = image.convert("RGB")
        if self.transform is not None:
            image = self.transform(image)
        return image, sample.label


def resolve_data_root(data_dir: str | Path) -> Path:
    """Accept either the directory containing train/validation or its parent."""
    requested = Path(data_dir).expanduser()
    for candidate in (requested, requested / "images"):
        if (candidate / "train").is_dir() and (candidate / "validation").is_dir():
            return candidate.resolve()
    raise FileNotFoundError(
        "Expected train/<emotion> and validation/<emotion> folders under "
        f"{requested}. Pass the image dataset directory (or its parent)."
    )


def _sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as image_file:
        for chunk in iter(lambda: image_file.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def audit_dataset(data_dir: str | Path) -> tuple[Path, list[dict[str, Any]], dict[str, Any]]:
    """Scan one train/validation tree and produce a de-duplicated manifest.

    The original validation copy wins when identical image bytes occur in both
    input splits, so no exact image can leak from training into validation.
    Any exact-image group with conflicting emotion labels is excluded in full.
    """
    root = resolve_data_root(data_dir)
    rows: list[dict[str, Any]] = []
    valid_by_hash: dict[str, list[dict[str, Any]]] = defaultdict(list)
    scanned_by_split: dict[str, Counter[str]] = {
        "train": Counter(),
        "validation": Counter(),
    }

    for split in ("train", "validation"):
        split_root = root / split
        for path in sorted(split_root.rglob("*")):
            if not path.is_file():
                continue
            relative_path = path.relative_to(root).as_posix()
            row: dict[str, Any] = {
                "path": relative_path,
                "split": split,
                "emotion": "",
                "sha256": "",
                "width": None,
                "height": None,
                "mode": "",
                "status": "",
            }
            if path.name.startswith("."):
                row["status"] = "ignored_hidden_file"
            elif path.suffix.lower() not in IMAGE_EXTENSIONS:
                row["status"] = "ignored_unsupported_file"
            else:
                relative_to_split = path.relative_to(split_root)
                emotion = relative_to_split.parts[0] if relative_to_split.parts else ""
                row["emotion"] = emotion
                if emotion not in EMOTION_CLASSES:
                    row["status"] = "ignored_unknown_class"
                else:
                    scanned_by_split[split][emotion] += 1
                    try:
                        with Image.open(path) as image:
                            width, height = image.size
                            mode = image.mode
                            image.verify()
                        image_hash = _sha256(path)
                        row.update(
                            sha256=image_hash,
                            width=width,
                            height=height,
                            mode=mode,
                            status="candidate",
                        )
                        valid_by_hash[image_hash].append(row)
                    except Exception as error:  # PIL can raise several decode errors.
                        row["status"] = "corrupt_image"
                        row["error"] = type(error).__name__
            rows.append(row)

    for path in sorted(root.iterdir()):
        if path.name in {"train", "validation"}:
            continue
        if path.is_dir():
            nested_mirror = (
                path.name == "images"
                and (path / "train").is_dir()
                and (path / "validation").is_dir()
            )
            rows.append(
                {
                    "path": path.relative_to(root).as_posix(),
                    "split": "root",
                    "emotion": "",
                    "sha256": "",
                    "width": None,
                    "height": None,
                    "mode": "",
                    "status": (
                        "ignored_nested_mirror"
                        if nested_mirror
                        else "ignored_unexpected_directory"
                    ),
                }
            )
        elif path.is_file():
            rows.append(
                {
                    "path": path.relative_to(root).as_posix(),
                    "split": "root",
                    "emotion": "",
                    "sha256": "",
                    "width": None,
                    "height": None,
                    "mode": "",
                    "status": (
                        "ignored_hidden_file"
                        if path.name.startswith(".")
                        else "ignored_root_file"
                    ),
                }
            )

    cross_split_groups = 0
    conflicting_groups = 0
    same_label_duplicate_groups = 0
    for image_hash, group in valid_by_hash.items():
        labels = {row["emotion"] for row in group}
        splits = {row["split"] for row in group}
        if len(splits) > 1:
            cross_split_groups += 1
        if len(labels) > 1:
            conflicting_groups += 1
            for row in group:
                row["status"] = "excluded_conflicting_label"
            continue

        if len(group) > 1:
            same_label_duplicate_groups += 1

        canonical = min(
            group,
            key=lambda row: (row["split"] != "validation", row["path"]),
        )
        canonical["status"] = "kept"
        for row in group:
            if row is canonical:
                continue
            row["status"] = (
                "excluded_cross_split_duplicate"
                if row["split"] != canonical["split"]
                else "excluded_duplicate"
            )

    status_counts = Counter(row["status"] for row in rows)
    original_class_counts = {
        split: dict(sorted(scanned_by_split[split].items()))
        for split in ("train", "validation")
    }
    cleaned_class_counts: dict[str, Counter[str]] = {
        "train": Counter(),
        "validation": Counter(),
    }
    for row in rows:
        if row["status"] == "kept":
            cleaned_class_counts[row["split"]][row["emotion"]] += 1

    dimensions = Counter(
        f'{row["width"]}x{row["height"]}'
        for row in rows
        if row["status"] == "kept"
    )
    summary: dict[str, Any] = {
        "dataset_directory": root.name,
        "classes": list(EMOTION_CLASSES),
        "image_files_scanned": sum(
            sum(scanned_by_split[s].values()) for s in scanned_by_split
        ),
        "valid_image_files": sum(len(group) for group in valid_by_hash.values()),
        "unique_valid_images": len(valid_by_hash),
        "kept_images": status_counts["kept"],
        "corrupt_images": status_counts["corrupt_image"],
        "hidden_files_ignored": status_counts["ignored_hidden_file"],
        "nested_mirror_directories_ignored": status_counts["ignored_nested_mirror"],
        "unsupported_files_ignored": status_counts["ignored_unsupported_file"],
        "unknown_class_files_ignored": status_counts["ignored_unknown_class"],
        "duplicate_groups": sum(
            len(group) > 1 for group in valid_by_hash.values()
        ),
        "consistent_duplicate_groups": same_label_duplicate_groups,
        "duplicate_extra_copies_removed": sum(
            len(group) - 1 for group in valid_by_hash.values()
        ),
        "cross_split_duplicate_groups": cross_split_groups,
        "conflicting_label_duplicate_groups": conflicting_groups,
        "input_class_counts": original_class_counts,
        "clean_class_counts": {
            split: dict(sorted(cleaned_class_counts[split].items()))
            for split in ("train", "validation")
        },
        "kept_image_dimensions": dict(sorted(dimensions.items())),
        "status_counts": dict(sorted(status_counts.items())),
    }
    return root, rows, summary


def clean_samples(rows: list[dict[str, Any]], root: Path) -> list[Sample]:
    return [
        Sample(
            path=root / row["path"],
            emotion=row["emotion"],
            split=row["split"],
            sha256=row["sha256"],
        )
        for row in rows
        if row["status"] == "kept"
    ]


def image_transforms(image_size: int, training: bool) -> Any:
    from torchvision import transforms

    operations: list[Any] = [transforms.Resize((image_size, image_size))]
    if training:
        operations.extend(
            [
                transforms.RandomHorizontalFlip(p=0.5),
                transforms.RandomAffine(
                    degrees=10,
                    translate=(0.05, 0.05),
                    scale=(0.9, 1.1),
                ),
                transforms.ColorJitter(brightness=0.12, contrast=0.12),
            ]
        )
    operations.extend(
        [
            transforms.ToTensor(),
            transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
        ]
    )
    return transforms.Compose(operations)
