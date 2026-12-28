"""Streamlit image and camera-capture interface for DeepFER."""

from __future__ import annotations

import os
from pathlib import Path

import pandas as pd
import streamlit as st
from PIL import Image

from deepfer.explain import gradcam_overlay
from deepfer.inference import load_checkpoint, predict_tensor, prepare_image

st.set_page_config(page_title="DeepFER", page_icon="🙂", layout="centered")
st.title("DeepFER")
st.caption("Facial expression image classifier")

checkpoint_path = Path(
    os.environ.get(
        "DEEPFER_CHECKPOINT",
        "artifacts/custom_cnn/model_best.pt",
    )
)
if not checkpoint_path.is_file():
    st.warning("Train a model before using the app.")
    st.code(
        "python -m deepfer.train --data-dir /path/to/images",
        language="bash",
    )
    st.stop()


@st.cache_resource
def get_model(path: str):
    return load_checkpoint(path)


model, metadata, device = get_model(str(checkpoint_path.resolve()))
st.caption(f"Model: {metadata['model_name']} · running on {device}")

input_mode = st.radio("Choose an image source", ("Upload an image", "Capture with camera"))
if input_mode == "Upload an image":
    source = st.file_uploader(
        "Choose a face image",
        type=("jpg", "jpeg", "png", "webp"),
    )
else:
    source = st.camera_input("Take a picture")

use_face_crop = st.checkbox("Crop the largest detected face", value=True)
show_explanation = st.checkbox("Show a Grad-CAM explanation", value=False)

if source is not None:
    image = Image.open(source).convert("RGB")
    face_image, tensor, face_found = prepare_image(
        image,
        metadata["image_size"],
        face_crop=use_face_crop,
    )
    predictions = predict_tensor(
        model,
        tensor,
        metadata["class_names"],
        device,
        top_k=len(metadata["class_names"]),
    )
    st.image(
        face_image,
        caption="Image evaluated by the model",
        width="stretch",
        alt="Face image evaluated by DeepFER",
    )
    if use_face_crop and not face_found:
        st.info("No face was detected; the full image was classified.")
    st.subheader(f"Predicted expression: {predictions[0]['emotion'].title()}")
    st.bar_chart(
        pd.DataFrame(
            {
                "Expression": [item["emotion"].title() for item in predictions],
                "Score": [item["probability"] for item in predictions],
            }
        ).set_index("Expression")
    )
    if show_explanation:
        target_index = metadata["class_names"].index(predictions[0]["emotion"])
        explanation = gradcam_overlay(
            model,
            tensor,
            face_image,
            target_index,
            device,
        )
        st.image(
            explanation,
            caption="Grad-CAM highlights image regions that influenced this model score.",
            width="stretch",
            alt="Grad-CAM heatmap overlay for the model prediction",
        )
    st.caption(
        "These are model scores for visible expression patterns. They do not establish "
        "a person's internal emotional state or diagnose a health condition."
    )
