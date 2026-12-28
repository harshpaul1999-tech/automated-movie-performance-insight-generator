"""Command-line dataset integrity audit."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import pandas as pd

from deepfer.data import audit_dataset


def render_report(summary: dict) -> str:
    lines = [
        "# DeepFER dataset audit",
        "",
        "This report is generated from the supplied image folders. Exact byte-level",
        "duplicates are collapsed, the validation copy is retained when an image",
        "appears in both input splits, and duplicate images with conflicting labels",
        "are excluded from the training manifest.",
        "",
        "## Integrity summary",
        "",
        f"- Image files scanned: {summary['image_files_scanned']:,}",
        f"- Valid image files: {summary['valid_image_files']:,}",
        f"- Unique valid images: {summary['unique_valid_images']:,}",
        f"- Images retained after cleaning: {summary['kept_images']:,}",
        f"- Corrupt images: {summary['corrupt_images']:,}",
        f"- Duplicate groups: {summary['duplicate_groups']:,} "
        f"({summary['consistent_duplicate_groups']:,} with consistent labels)",
        f"- Exact duplicates crossing train/validation: {summary['cross_split_duplicate_groups']:,}",
        f"- Conflicting-label duplicate groups excluded: {summary['conflicting_label_duplicate_groups']:,}",
        f"- Nested mirror directories ignored: {summary['nested_mirror_directories_ignored']:,}",
        f"- Kept image dimensions: {summary['kept_image_dimensions']}",
        "",
        "## Input class counts",
        "",
        "| Emotion | Train | Validation |",
        "| --- | ---: | ---: |",
    ]
    for emotion in summary["classes"]:
        train_count = summary["input_class_counts"]["train"].get(emotion, 0)
        validation_count = summary["input_class_counts"]["validation"].get(emotion, 0)
        lines.append(f"| {emotion.title()} | {train_count:,} | {validation_count:,} |")
    lines.extend(
        [
            "",
            "## Cleaned class counts",
            "",
            "| Emotion | Train | Validation |",
            "| --- | ---: | ---: |",
        ]
    )
    for emotion in summary["classes"]:
        train_count = summary["clean_class_counts"]["train"].get(emotion, 0)
        validation_count = summary["clean_class_counts"]["validation"].get(emotion, 0)
        lines.append(f"| {emotion.title()} | {train_count:,} | {validation_count:,} |")
    lines.extend(
        [
            "",
            "The folder names provide the class labels. Feature extraction is learned",
            "by the neural network; no handcrafted facial measurements are used.",
            "The dataset contains no identity metadata, so subject-level separation",
            "cannot be verified from these files alone.",
            "",
        ]
    )
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description="Audit and deduplicate DeepFER images.")
    parser.add_argument("--data-dir", required=True, help="Dataset root or its parent directory.")
    parser.add_argument("--output-dir", default="reports", help="Where audit files are written.")
    parser.add_argument(
        "--write-manifest",
        action="store_true",
        help="Also write a per-file CSV manifest with relative paths and cleaning decisions.",
    )
    args = parser.parse_args()

    root, rows, summary = audit_dataset(args.data_dir)
    output = Path(args.output_dir)
    output.mkdir(parents=True, exist_ok=True)
    summary["dataset_directory"] = root.name
    (output / "data_audit.json").write_text(
        json.dumps(summary, indent=2), encoding="utf-8"
    )
    (output / "data_audit.md").write_text(render_report(summary), encoding="utf-8")
    if args.write_manifest:
        pd.DataFrame(rows).to_csv(output / "data_manifest.csv", index=False)
    print(render_report(summary))
    print(f"Saved audit report in {output.resolve()}")


if __name__ == "__main__":
    main()
