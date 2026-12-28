# DeepFER project report

## Objective

Build a seven-class facial expression image classifier using a custom CNN and
transfer learning. The work includes image integrity checks, balanced model
evaluation, an interactive inference interface, and a local webcam demo.

## Data integrity and cleaning

The supplied images are stored as 48 × 48 grayscale JPEGs in class-specific
train and validation directories. The audit checks file readability and
dimensions, hashes image bytes to detect exact duplicates, and verifies that
the same content does not cross from the training input into validation.
Identical files with conflicting emotion labels are excluded from training and
reported. The input dataset is read without modification. Detailed counts are
in reports/data_audit.md.

The image folders label the targets. No handcrafted feature selection is
applied; the CNN learns spatial facial features during training. Grad-CAM
provides a visual view of image regions associated with a prediction.

## Preprocessing

Images are converted to RGB. The custom CNN uses the native 48 × 48 resolution;
MobileNetV3 images are resized to 96 × 96. Training-only augmentation uses
horizontal flips, mild affine rotation/translation/scaling, and subtle
brightness/contrast changes. Inputs are normalized with ImageNet channel
statistics for a consistent transfer-learning pipeline. Labels follow the
fixed order angry, disgust, fear, happy, neutral, sad, surprise.

## Models

The baseline is a three-stage CNN with paired convolution and batch-normalized
GELU layers, max pooling, dropout, adaptive average pooling, and a seven-unit
softmax-at-inference output. The transfer model is MobileNetV3 Small initialized
with ImageNet weights. Its new seven-class classifier and final feature blocks
are fine-tuned with separate learning rates.

## Training and optimization

The trainer uses AdamW, class-weighted cross-entropy, label smoothing, gradient
clipping, ReduceLROnPlateau, and early stopping on validation macro-F1. Seeds
are set for Python, NumPy, and PyTorch. CUDA, Apple MPS, and CPU are supported;
CUDA mixed precision can be enabled with --amp.

The supplied validation split is used for checkpoint selection. Fifteen
percent of the cleaned training split is reserved with stratified sampling for
final test metrics. Exact duplicate images are collapsed before the split.
Person-level leakage cannot be ruled out because the dataset provides no
identity metadata.

## Evaluation and findings

The dataset audit found 35,887 image files and 34,034 unique byte-level hashes.
There are no corrupt images in the supplied set. It identified 510 duplicate
groups that cross the input train/validation folders and 57 groups whose
duplicate files have conflicting emotion labels. The audit report shows the
cleaned class counts.

Both models were trained for 20 epochs on the same image-level split with seed
42.

| Model | Input size | Best epoch | Validation accuracy | Validation macro-F1 | Test accuracy | Test macro-F1 | Test weighted-F1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Custom CNN | 48 × 48 | 20 | 0.5858 | 0.5156 | 0.5782 | 0.5048 | 0.5750 |
| MobileNetV3 Small | 96 × 96 | 20 | 0.4488 | 0.3989 | 0.4237 | 0.3682 | 0.4241 |

The custom CNN was selected for the demonstration app because it scored higher
on the held-out test split. Its test F1 was 0.815 for happy, 0.688 for surprise,
0.582 for neutral, 0.502 for angry, 0.473 for sad, 0.289 for fear, and 0.185
for disgust. Fear recall was 0.204. Disgust is underrepresented, and the
class-weighted loss produces more true positives at the cost of false positives
for that class.

These are image-level results from the supplied files, not a subject-independent
benchmark. The repository does not contain person identity metadata, and the
model should not be treated as a reliable measure of internal emotional state.
See the test reports and confusion matrices in artifacts/custom_cnn and
artifacts.

## Interpretation and practical limits

Grad-CAM highlights image regions that affected the model score. It is an
inspection aid, not a causal explanation. Visible expressions do not uniquely
determine someone's internal emotional state. Treat predictions as uncertain
dataset-label scores and avoid high-stakes use.

## Rubric mapping

| Evaluation area | Project implementation |
| --- | --- |
| Data integrity and cleaning | Decode checks, dimensions, SHA-256 duplicate detection, cross-split leakage detection, conflicting-label exclusions |
| Feature engineering and selection | Folder labels; features learned by CNN instead of handcrafted measurements |
| Preprocessing and transformation | RGB conversion, 48 × 48 or 96 × 96 resizing, normalization, training-only augmentation |
| Model development | Custom CNN baseline and MobileNetV3 transfer model |
| Training efficiency | Mini-batches, AdamW, differential learning rates, scheduler, early stopping, optional CUDA AMP |
| Metrics and validation | Stratified train holdout, existing validation split, accuracy, precision, recall, F1, confusion matrix |
| Innovative techniques | Transfer learning, label smoothing, class-weighted loss, Grad-CAM |
| Documentation and interpretability | This report, model card, dataset audit, notebook, Streamlit and webcam interfaces |

For a weighted criterion-by-criterion mapping, including current limitations
and links to the recorded evidence, see [rubric alignment](rubric_alignment.md).
