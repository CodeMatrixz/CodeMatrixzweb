"""Package the existing frontend and the Code Matrixz Worker for Sites."""
import argparse
import base64
import gzip
import json
import mimetypes
import shutil
import runpy
import tarfile
import tempfile
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[1]
FRONTEND = PROJECT / "dist"
WORKER = PROJECT / "worker"
MIME_TYPES = {
    ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json",
    ".webp": "image/webp", ".woff": "font/woff", ".woff2": "font/woff2", ".hdr": "application/octet-stream",
}


def asset_record(path):
    raw = path.read_bytes()
    encoded = gzip.compress(raw, compresslevel=9, mtime=0)
    use_gzip = len(encoded) < len(raw)
    media_type = MIME_TYPES.get(path.suffix) or mimetypes.guess_type(path)[0] or "application/octet-stream"
    if media_type.startswith("text/") or media_type in ("application/json", "application/manifest+json"):
        media_type += "; charset=utf-8"
    return [media_type, base64.b64encode(encoded if use_gzip else raw).decode(), use_gzip]


def compose_worker(destination):
    assets = {
        "/" + path.relative_to(FRONTEND).as_posix(): asset_record(path)
        for path in sorted(FRONTEND.rglob("*"))
        if path.is_file() and not path.relative_to(FRONTEND).parts[0] == "server"
    }
    business = json.loads((PROJECT / "src/business.json").read_text())
    with destination.open("w", encoding="utf-8") as output:
        output.write("const assets=" + json.dumps(assets, separators=(",", ":")) + ";\n")
        output.write("const business=" + json.dumps(business, separators=(",", ":")) + ";\n")
        for module in ("intake.js", "admin.js", "index.js"):
            text = (WORKER / module).read_text()
            output.writelines(line for line in text.splitlines(keepends=True) if not line.startswith("import "))
            output.write("\n")
    return len(assets)


def main():
    argument_parser = argparse.ArgumentParser(description=__doc__)
    argument_parser.add_argument("archive", type=Path)
    argument_parser.add_argument("--worker-copy", type=Path, help="Optional standalone Worker file for local validation.")
    args = argument_parser.parse_args()
    runpy.run_path(str(PROJECT / "scripts/footer.py"))
    with tempfile.TemporaryDirectory(dir=args.archive.parent) as directory:
        stage = Path(directory)
        worker = stage / "dist/server/index.js"
        worker.parent.mkdir(parents=True)
        count = compose_worker(worker)
        if args.worker_copy:
            shutil.copyfile(worker, args.worker_copy)
        with tarfile.open(args.archive, mode="w:gz", compresslevel=9) as archive:
            archive.add(PROJECT / ".openai/hosting.json", arcname=".openai/hosting.json")
            archive.add(PROJECT / "drizzle", arcname="drizzle")
            archive.add(worker, arcname="dist/server/index.js")
        print(f"Packaged {count} frontend assets and a {worker.stat().st_size:,}-byte Worker.")


if __name__ == "__main__":
    main()
