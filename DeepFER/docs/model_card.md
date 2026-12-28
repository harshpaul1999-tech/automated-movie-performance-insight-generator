# DeepFER model card

## Model purpose

DeepFER is an educational image classifier that predicts one of seven labels
from a face image: angry, disgust, fear, happy, neutral, sad, or surprise.
These are dataset categories for visible facial expression patterns.

## Current status

Evaluation reports and confusion matrices are included under artifacts/.
Training generates the custom CNN and MobileNetV3 Small checkpoints locally;
checkpoint files are not committed to the assignment repository. The custom
CNN is selected for the demo app based on its held-out test results.

## Training data

The supplied dataset contains 48 × 48 grayscale JPEG files arranged in class
folders, with separate train and validation directories. The audit identifies
corrupted files, exact duplicates, duplicate labels, and exact-image overlap
between the supplied splits. It does not infer demographic attributes or
identity. No person-level grouping information is available.

## Evaluation

Training selects checkpoints by validation macro-F1. A stratified holdout is
reserved from the cleaned training folder for final test reporting. Report
accuracy, macro precision/recall/F1, weighted precision/recall/F1, per-class
scores, and the confusion matrix. The split is image-level, not identity-level.

The selected custom CNN achieved 0.5782 test accuracy and 0.5048 test macro-F1.
MobileNetV3 Small achieved 0.4237 test accuracy and 0.3682 test macro-F1 on the
same split. The custom CNN test F1 was 0.185 for disgust and 0.289 for fear;
fear recall was 0.204. These results show substantial class-level differences
and should be read with the per-class reports.

## Limitations

- A facial expression label is not a reliable measurement of a person's inner
  emotional state, intent, satisfaction, or mental health.
- Performance may vary across image quality, pose, lighting, age, skin tone,
  culture, accessibility needs, and expression styles.
- The dataset is imbalanced, particularly for disgust.
- There is no identity metadata to support subject-independent evaluation.
- A webcam demo is a technical demonstration, not validated for safety-critical
  or high-stakes decisions.

## Appropriate use

Use the project for coursework, research exploration, and non-decision-making
demonstrations with informed consent. Do not use its output alone for diagnosis,
employment, education, access control, security, customer scoring, or other
decisions about a person.

## Transparency

The app displays model class scores and an optional Grad-CAM image. Grad-CAM
shows image regions that influenced a model score; it does not explain a
person's emotion or prove that a prediction is correct.
