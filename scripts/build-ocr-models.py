"""Builds public/ocr/*.onnx from PaddlePaddle's PP-OCRv6 tiny models (Apache-2.0).

Keeps only printable ASCII in the recogniser's output layer.
Needs: pip install onnx numpy pyyaml
"""

import json
import urllib.request
from pathlib import Path

import numpy as np
import onnx
import yaml
from onnx import numpy_helper

OUT = Path(__file__).resolve().parent.parent / "public" / "ocr"
REPO = "https://huggingface.co/PaddlePaddle"
DETECT = f"{REPO}/PP-OCRv6_tiny_det_onnx/resolve/2ba1506c0380b8f0b03dd142459aac66d4421f6c"
READ = f"{REPO}/PP-OCRv6_tiny_rec_onnx/resolve/2612ab37152ae0a677521bae4e1e3d4fb4cf7c30"


def fetch(url):
    with urllib.request.urlopen(url) as response:
        return response.read()


OUT.mkdir(parents=True, exist_ok=True)
(OUT / "card-detect-v1.onnx").write_bytes(fetch(f"{DETECT}/inference.onnx"))

characters = yaml.safe_load(fetch(f"{READ}/inference.yml"))["PostProcess"]["character_dict"]
alphabet = ["", *[str(character) for character in characters], " "]
keep = [0] + [i for i, c in enumerate(alphabet) if len(c) == 1 and " " <= c <= "~"]

model = onnx.load_from_string(fetch(f"{READ}/inference.onnx"))
for tensor in model.graph.initializer:
    if tensor.name not in ("linear_1.w_0", "linear_1.b_0"):
        continue
    weights = numpy_helper.to_array(tensor)
    assert weights.shape[-1] == len(alphabet)
    tensor.CopyFrom(numpy_helper.from_array(np.ascontiguousarray(weights[..., keep]), tensor.name))
model.graph.output[0].type.tensor_type.shape.dim[-1].dim_value = len(keep)
del model.graph.value_info[:]
onnx.checker.check_model(model)
onnx.save(model, str(OUT / "card-read-v1.onnx"))
(OUT / "alphabet-v1.json").write_text(json.dumps([alphabet[i] for i in keep]), encoding="utf-8")
