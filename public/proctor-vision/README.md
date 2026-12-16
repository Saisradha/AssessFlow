# In-browser face visibility checks

`blaze-face-v1.tflite` is the [pinned BlazeFace short-range model](https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite) distributed in the [Google MediaPipe Face Detector guide](https://ai.google.dev/edge/mediapipe/solutions/vision/face_detector). The WebAssembly runtime is provided by the pinned `@mediapipe/tasks-vision` dependency at build time.
The [model card](https://storage.googleapis.com/mediapipe-assets/MediaPipe%20BlazeFace%20Model%20Card%20%28Short%20Range%29.pdf) identifies the model license as Apache 2.0; see LICENSE in this directory.

The exam uses the model only to check whether a face is visible, not to identify or match a person. Frames are analyzed in the student's browser; the new visibility checks send only a text reason to the existing proctoring log.
