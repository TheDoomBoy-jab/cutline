#!/usr/bin/env python3
"""Generate an image through a user-selected OpenAI-compatible images endpoint."""
import base64
import json
import os
from pathlib import Path
import sys
import tempfile
from urllib.request import Request, urlopen
from urllib.parse import urlparse

job = json.load(sys.stdin)
endpoint = os.environ["CUTLINE_IMAGE_ENDPOINT"]
target = urlparse(endpoint)
if target.scheme != "https" and not (target.scheme == "http" and target.hostname in {"localhost", "127.0.0.1", "::1"}):
    sys.exit("Use HTTPS or a local inference endpoint.")
headers = {"Content-Type": "application/json"}
if key := os.environ.get("CUTLINE_IMAGE_KEY"):
    headers["Authorization"] = "Bearer " + key
payload = {"model": os.environ["CUTLINE_IMAGE_MODEL"], "prompt": job["prompt"]}
if size := os.environ.get("CUTLINE_IMAGE_SIZE"):
    payload["size"] = size
request = Request(endpoint, data=json.dumps(payload).encode(), headers=headers)
with urlopen(request, timeout=300) as response:
    encoded = json.load(response)["data"][0]["b64_json"]
image = base64.b64decode(encoded, validate=True)
if image.startswith(b"\x89PNG\r\n\x1a\n"):
    suffix = ".png"
elif image.startswith(b"\xff\xd8\xff"):
    suffix = ".jpg"
else:
    sys.exit("Provider must return a base64 PNG or JPEG.")
with tempfile.NamedTemporaryFile(dir=Path.cwd(), prefix="motion-", suffix=suffix, delete=False) as output:
    output.write(image)
print(output.name)
