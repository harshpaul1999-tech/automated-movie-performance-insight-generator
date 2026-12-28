# DeepFER: Facial Emotion Recognition Using Deep Learning

[![Open the Colab assignment](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/harshpaul1999-tech/automated-movie-performance-insight-generator/blob/codex/deepfer-colab-assignment/DeepFER/notebooks/DeepFER_Colab_Assignment.ipynb)

DeepFER classifies facial expression images into seven dataset labels: angry,
disgust, fear, happy, neutral, sad, and surprise. It includes an integrity audit,
a custom CNN baseline, a MobileNetV3 transfer learning model, training and
evaluation tools, Grad-CAM visual explanations, and Streamlit and webcam demos.

The supplied images remain in the external images folder; this project reads
them in place and does not copy them into the repository.

## Dataset used

The loader expects this image-folder layout:

    images/
      train/
        angry/ ...
        disgust/ ...
        fear/ ...
        happy/ ...
        neutral/ ...
        sad/ ...
        surprise/ ...
      validation/
        angry/ ...
        ...

The supplied folder matches this layout. The additional nested
images/images/train and images/images/validation folders mirror the same
files; pass the outer directory so they are not counted twice.

The generated audit for the supplied dataset is in
[reports/data_audit.md](reports/data_audit.md) and
[reports/data_audit.json](reports/data_audit.json). The source has 35,887 image
files, all readable 48 × 48 grayscale JPEGs, and no corrupt images. It contains
34,034 unique byte-level image hashes, with 510 duplicate image groups crossing
the input train and validation folders and 57 duplicate groups carrying
conflicting emotion labels. The audit retains one copy of each consistent
image, prefers the validation copy for cross-split duplicates, and excludes
conflicting-label groups. The loader does not modify the original files.

The supplied validation folder remains the model validation set. A separate,
stratified 15% holdout is drawn from the cleaned training folder for final test
metrics. Exact-image duplicates are removed before this split. The dataset has
no identity metadata, so the project cannot guarantee that the same person is
absent from different splits.

### Class counts in the supplied data

| Emotion | Train | Validation |
| --- | ---: | ---: |
| Angry | 3,993 | 960 |
| Disgust | 436 | 111 |
| Fear | 4,103 | 1,018 |
| Happy | 7,164 | 1,825 |
| Neutral | 4,982 | 1,216 |
| Sad | 4,938 | 1,139 |
| Surprise | 3,205 | 797 |

Disgust is substantially underrepresented. Training uses class-weighted loss,
and the evaluation report includes macro and weighted scores so that the large
happy class does not dominate the headline metric.

## Setup

Use Python 3.10 or newer. From this directory:

    python3 -m venv .venv
    source .venv/bin/activate
    python -m pip install --upgrade pip
    pip install -r requirements.txt

Point commands at the supplied directory:

    export DEEPFER_DATA_DIR="/Users/harshpaul/Downloads/images-3"

Or pass --data-dir explicitly. The first MobileNetV3 training run downloads
its ImageNet initialization weights from torchvision. Use --from-scratch if
you want to train without downloading them.

## Google Colab assignment

Open [DeepFER_Colab_Assignment.ipynb](notebooks/DeepFER_Colab_Assignment.ipynb)
in Colab using the badge above. The notebook contains the full data audit,
preprocessing pipeline, custom CNN and MobileNetV3 Small model definitions,
training loop, evaluation, and optional Grad-CAM code. It is self-contained and
does not depend on this repository's Python package.

In the first notebook cell, upload a ZIP of the supplied `images-3` folder.
The ZIP should contain `train/` and `validation/` directories (optionally
inside a parent folder). The notebook identifies the outer valid dataset root,
so the nested mirror under `images/images/` is not counted twice. Select a GPU
runtime in Colab before training for better speed. The custom CNN is selected
by default; set `MODEL_NAME` to `mobilenet_v3_small` to run the transfer model.

The notebook follows the supplied [DeepFER project reference](https://github.com/ArchitDhodi/DeepFER-Facial-Emotion-Recognition-Using-Deep-Learning-and-Computer-Vision/blob/main/models.ipynb)
for the assignment's overall CNN and transfer-learning scope. Model code here
is implemented for this project and is not copied from the reference notebook.

## Audit and inspect the data

Run a byte-level image integrity audit, report duplicate labels, and produce
cleaned class counts:

    python -m deepfer.audit --data-dir "$DEEPFER_DATA_DIR"

To also write a per-file cleaning manifest:

    python -m deepfer.audit --data-dir "$DEEPFER_DATA_DIR" --write-manifest

Supported image extensions are JPG, JPEG, PNG, BMP, and WEBP. Hidden files and
unsupported files are ignored; unreadable images are reported; exact duplicates
are identified by SHA-256; and duplicate content with conflicting class labels
is excluded from the model manifest.

## Train and evaluate

The default model fine-tunes the final MobileNetV3 Small feature blocks and
replaces its classifier for seven classes. AdamW uses a lower learning rate for
the pretrained backbone than for the new classification head. The custom CNN is
available as a from-scratch baseline.

    python -m deepfer.train \
      --data-dir "$DEEPFER_DATA_DIR" \
      --model mobilenet_v3_small \
      --epochs 30 \
      --batch-size 64

Train the custom CNN for comparison:

    python -m deepfer.train \
      --data-dir "$DEEPFER_DATA_DIR" \
      --model custom_cnn \
      --output-dir artifacts/custom_cnn \
      --image-size 48 \
      --epochs 30 \
      --batch-size 128

The trainer detects CUDA, Apple Silicon MPS, or CPU automatically. It applies
small affine, horizontal-flip, brightness, and contrast augmentations to
training images only; normalizes inputs; uses class-weighted cross-entropy with
label smoothing; lowers the learning rate when validation macro-F1 plateaus;
and stops early when validation macro-F1 stops improving. Add --amp to use
mixed precision on CUDA.

The best checkpoint, epoch history, data audit, validation metrics, test
metrics, classification reports, and confusion matrices are written under
artifacts/. The evaluation includes accuracy, macro and weighted precision,
recall, F1, and per-class precision/recall/F1.

## Results from the supplied images

Both models were trained for 20 epochs with seed 42 on the same cleaned
training, validation, and held-out test split. The custom CNN uses the native
48 × 48 resolution. MobileNetV3 uses 96 × 96 input. The custom CNN was selected
for the app because it performed better on the held-out test split.

| Model | Best epoch | Validation accuracy | Validation macro-F1 | Test accuracy | Test macro-F1 | Test weighted-F1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Custom CNN | 20 | 0.5858 | 0.5156 | 0.5782 | 0.5048 | 0.5750 |
| MobileNetV3 Small | 20 | 0.4488 | 0.3989 | 0.4237 | 0.3682 | 0.4241 |

The class imbalance remains a limitation: the custom CNN's test F1 for disgust
is 0.185 and its fear recall is 0.204. Review the per-class reports and
confusion matrices before interpreting the overall accuracy.

Generated results are available in the [custom CNN test report](artifacts/custom_cnn/test_metrics.json),
[custom CNN test confusion matrix](artifacts/custom_cnn/test_confusion_matrix.png),
[MobileNetV3 test report](artifacts/test_metrics.json), and
[MobileNetV3 test confusion matrix](artifacts/test_confusion_matrix.png). Model
checkpoint files are generated by training and are not committed; the commands
above reproduce them locally.

## Predict and launch the app

After training:

    python -m deepfer.predict \
      --checkpoint artifacts/custom_cnn/model_best.pt \
      --image /path/to/face.jpg

The app, prediction CLI, and webcam script default to the selected custom CNN
checkpoint. Set DEEPFER_CHECKPOINT or pass --checkpoint to choose another model.

Launch the Streamlit interface for image upload or a browser camera capture:

    streamlit run app.py

The app shows class scores and can produce a Grad-CAM heatmap for the top
prediction. To run a local live webcam window:

    python -m deepfer.webcam --checkpoint artifacts/custom_cnn/model_best.pt

Use --camera 1 to choose a different camera index. Webcam performance depends
on hardware and camera input quality.

## Project files

    DeepFER/
      app.py
      deepfer/
        audit.py
        data.py
        explain.py
        inference.py
        metrics.py
        models.py
        predict.py
        train.py
        webcam.py
      notebooks/DeepFER_Facial_Emotion_Recognition.ipynb
      docs/model_card.md
      docs/project_report.md
      reports/data_audit.md
      reports/data_audit.json
      requirements.txt

## Reference and design notes

The user-provided [DeepFER reference repository](https://github.com/akshat-mishra-ds/DeepFER-Facial-Emotion-Recognition)
uses a custom CNN, MobileNetV2 transfer learning, and a Streamlit interface.
This implementation follows that project shape while using MobileNetV3 Small,
adding an explicit duplicate and label-conflict audit, a separate holdout test
split, class imbalance handling, per-class metrics, and Grad-CAM.

See [the project report](docs/project_report.md) for the evaluation plan and
[the model card](docs/model_card.md) for intended use and limits.
The supplied course criteria are mapped to project evidence, weights, and
current limitations in the [rubric alignment sheet](docs/rubric_alignment.md).
