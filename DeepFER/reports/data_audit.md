# DeepFER dataset audit

This report is generated from the supplied image folders. Exact byte-level
duplicates are collapsed, the validation copy is retained when an image
appears in both input splits, and duplicate images with conflicting labels
are excluded from the training manifest.

## Integrity summary

- Image files scanned: 35,887
- Valid image files: 35,887
- Unique valid images: 34,034
- Images retained after cleaning: 33,977
- Corrupt images: 0
- Duplicate groups: 1,516 (1,459 with consistent labels)
- Exact duplicates crossing train/validation: 510
- Conflicting-label duplicate groups excluded: 57
- Nested mirror directories ignored: 1
- Kept image dimensions: {'48x48': 33977}

## Input class counts

| Emotion | Train | Validation |
| --- | ---: | ---: |
| Angry | 3,993 | 960 |
| Disgust | 436 | 111 |
| Fear | 4,103 | 1,018 |
| Happy | 7,164 | 1,825 |
| Neutral | 4,982 | 1,216 |
| Sad | 4,938 | 1,139 |
| Surprise | 3,205 | 797 |

## Cleaned class counts

| Emotion | Train | Validation |
| --- | ---: | ---: |
| Angry | 3,775 | 942 |
| Disgust | 351 | 107 |
| Fear | 3,799 | 1,003 |
| Happy | 6,974 | 1,820 |
| Neutral | 4,837 | 1,209 |
| Sad | 4,787 | 1,125 |
| Surprise | 2,489 | 759 |

The folder names provide the class labels. Feature extraction is learned
by the neural network; no handcrafted facial measurements are used.
The dataset contains no identity metadata, so subject-level separation
cannot be verified from these files alone.
