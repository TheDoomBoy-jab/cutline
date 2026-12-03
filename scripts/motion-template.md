## Animate a Cutline edit

In Captions & posting pack, export the motion script and an edited MP4 with the caption overlay off. In After Effects, run the JSX from File → Scripts → Run Script File. Choose that MP4 and optionally a generated image or video for the opening. The new composition contains timed, editable text with position keyframes.

## Automate an existing template

Install AEP-Tools in a Python 3.10+ environment with Rust available for its native extension.

    pip install 'git+https://github.com/ChenxingM/AEP-Tools.git@471b0fd8efbcc0a5b4e72db27b373835fbbf6725'
    python scripts/motion-template.py template.aep

Use a footage ID from the inventory. To use a rendered clip from any model, replace its existing footage item.

    python scripts/motion-template.py template.aep --replace '42=opening.mp4' --output variant.aep

To generate an image first, configure CUTLINE_IMAGE_ENDPOINT (full images/generations URL), CUTLINE_IMAGE_MODEL, optionally CUTLINE_IMAGE_SIZE and CUTLINE_IMAGE_KEY for your provider. The included adapter expects a base64 JPEG or PNG response. Generated images stay in the working directory so the AE project can resolve them.

    python scripts/motion-template.py template.aep --generate '42=Paper shapes unfolding on a cobalt background' --generator scripts/generate-motion-image.py --output variant.aep

For another provider or video model, supply an executable adapter. It receives JSON containing prompt, name, width and height on stdin. It waits for generation and prints the persistent output media path on stdout. The template command reopens the saved project to verify each changed reference. Binary AEP supports write-back. AEPX supports inventory. Open the resulting project in After Effects to preview or render.
