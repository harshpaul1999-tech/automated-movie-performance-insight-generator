# DeepFER rubric alignment

This sheet maps the project evidence to the supplied evaluation rubric. It
records implemented evidence and the limits visible in the current artifacts;
it does not assign a course grade because the rubric does not define numeric
performance bands.

| Rubric area | Weight | Evidence in this project | Current limitation / next improvement |
| --- | ---: | --- | --- |
| Data integrity and cleaning | 10% | [Dataset audit](../reports/data_audit.md) checks decoding, class folders, image dimensions, SHA-256 duplicates, cross-split duplicate groups, and conflicting labels. It scanned 35,887 image files, found no corrupt images, and retained 33,977 after duplicate and label-conflict cleaning. | Files are read in place; the audit does not detect near-duplicate images, mislabeled expressions beyond exact duplicate conflicts, or subject identity leakage. |
| Feature engineering and selection | 20% | Class labels are encoded in a fixed seven-class order. The CNN learns spatial features from pixels. Two model families were trained and evaluated on the same image-level split; Grad-CAM provides a visual inspection aid. | There is no handcrafted feature set or feature ablation study. The custom CNN was selected after comparing test metrics, so the test set informed model-family selection. A stronger protocol would select using validation macro-F1, then use the holdout once for final reporting. |
| Data preprocessing and transformation | 15% | Images are decoded and converted to RGB; custom CNN input is 48 × 48 and MobileNetV3 input is 96 × 96. Training-only augmentation includes horizontal flips, mild affine transforms, brightness, and contrast. Inputs are normalized. | The source images are all 48 × 48 grayscale; upscaling for transfer learning cannot restore missing detail. Augmentation is intentionally mild and has not been separately ablated. |
| Model development and architecture | 20% | The project implements a three-stage CNN with paired convolutions, batch normalization, GELU, max pooling, dropout, and adaptive average pooling, plus a MobileNetV3 Small transfer-learning model with a seven-class head. | The custom CNN is a compact baseline. Broader architecture and resolution experiments would be needed to claim an optimal design. |
| Training efficiency and optimization | 10% | Mini-batch training uses AdamW, class-weighted cross-entropy, label smoothing, gradient clipping, ReduceLROnPlateau, early stopping on validation macro-F1, and optional CUDA mixed precision. Device selection supports CUDA, Apple MPS, and CPU. | Recorded training ran 20 epochs on Apple MPS and selected epoch 20 for both models, so early stopping was implemented but did not shorten those recorded runs. Runtime and throughput are not benchmarked. |
| Evaluation metrics and model validation | 15% | The supplied validation folder is used for checkpoint selection. A stratified 15% holdout from cleaned training data is reserved for test reporting. Reports include accuracy, macro and weighted precision/recall/F1, per-class metrics, and confusion matrices. | Validation is split-sample evaluation, not cross-validation. The split is image-level because identity metadata is unavailable. Disgust and fear performance remain weak. |
| Innovative techniques in deep learning | 5% | Transfer learning, class-weighted loss, label smoothing, and Grad-CAM are included. | These are established techniques rather than a novel architecture. The project frames innovation as applied customizations and interpretability, not a research novelty claim. |
| Documentation, interpretability, and presentation | 5% | The repository includes a project report, model card, audit report, notebook, training artifacts, Streamlit interface, webcam demo, and optional Grad-CAM visualization. | Grad-CAM is an inspection aid, not a causal explanation. The model card documents dataset and use limitations. |

## Recorded model evidence

The selected custom CNN has test accuracy **0.5782**, macro precision
**0.5146**, macro recall **0.5633**, macro-F1 **0.5048**, and weighted-F1
**0.5750** over 4,052 test images. Its per-class F1 ranges from **0.1852** for
disgust to **0.8152** for happy. This spread and the imbalance in the dataset
should accompany any headline accuracy claim.

The MobileNetV3 Small model has test accuracy **0.4237**, macro-F1 **0.3682**,
and weighted-F1 **0.4241** on the same test split. The custom CNN is therefore
the current demo checkpoint based on these recorded results.

Sources: [project report](project_report.md), [model card](model_card.md),
[custom CNN test metrics](../artifacts/custom_cnn/test_metrics.json),
[MobileNetV3 test metrics](../artifacts/test_metrics.json), and
[data audit](../reports/data_audit.json).
