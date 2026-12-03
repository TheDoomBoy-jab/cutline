"""Inspect an AE template or relink its footage to generated assets by item ID."""
import argparse
import json
import os
from pathlib import Path
import tempfile
import subprocess

from aep_tools import Project


def footage(items):
    for item in items:
        if item.type_name == "Folder":
            yield from footage(item.items)
        elif item.type_name == "Footage":
            yield item


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("project", type=Path)
    parser.add_argument("--replace", metavar="ID=FILE", action="append", default=[])
    parser.add_argument("--output", type=Path)
    parser.add_argument("--generate", metavar="ID=PROMPT", action="append", default=[])
    parser.add_argument("--generator", type=Path, help="Local provider adapter; reads JSON on stdin, prints a persistent media path")
    args = parser.parse_args()
    project = Project.open(args.project)
    slots = {item.id: item for item in footage(project.items)}
    if not args.replace and not args.generate:
        if args.output:
            parser.error("--output requires --replace")
        print(json.dumps({"compositions": [c.name for c in project.compositions],
                          "footage": {i: item.name for i, item in slots.items()}}, ensure_ascii=False))
        return
    if args.project.suffix.lower() != ".aep" or not args.output or args.output.suffix.lower() != ".aep":
        parser.error("Choose a binary .aep template and a new .aep output.")
    replacements = {}
    for entry in args.replace:
        key, sep, filename = entry.partition("=")
        path = Path(filename).resolve()
        if not sep or not key.isdecimal() or int(key) not in slots or not path.is_file():
            parser.error("Expected an existing footage ID and media file: " + entry)
        replacements[int(key)] = str(path)
    if args.output.exists():
        parser.error("Output already exists.")
    jobs = {}
    for entry in args.generate:
        key, sep, prompt = entry.partition("=")
        if not sep or not key.isdecimal() or int(key) not in slots or not prompt.strip():
            parser.error("Expected an existing footage ID and a prompt.")
        if int(key) in replacements or int(key) in jobs:
            parser.error("Specify an item only once.")
        jobs[int(key)] = prompt
    if jobs and not args.generator:
        parser.error("--generate requires --generator")
    for key, prompt in jobs.items():
        slot = slots[key]
        request = dict(prompt=prompt, width=slot.width, height=slot.height, name=slot.name)
        result = subprocess.run([str(args.generator.resolve())], input=json.dumps(request),
                                text=True, stdout=subprocess.PIPE, check=True)
        media = Path(result.stdout.strip()).resolve()
        if not media.is_file():
            parser.error("Generator did not return an existing media file.")
        replacements[key] = str(media)
    for key, value in replacements.items():
        slots[key].file = value
    with tempfile.TemporaryDirectory(dir=args.output.parent) as tmp:
        staged = Path(tmp) / "variant.aep"
        project.save(staged)
        restored = {i.id: i.file for i in footage(Project.open(staged).items)}
        if any(restored.get(k) != v for k, v in replacements.items()):
            raise RuntimeError("AEP-Tools could not persist every footage replacement.")
        os.link(staged, args.output)  # exclusive publication; never overwrite a template


if __name__ == "__main__":
    main()
