"""Run Fragger locally, or prepare its images for static hosting."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from urllib.request import urlopen
import argparse

root = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--prepare-only", action="store_true")
parser.add_argument("--port", type=int, default=8765)
args = parser.parse_args()
photos = root / "photos"
photos.mkdir(exist_ok=True)
def prepare_photo(line):
    digest, filename = line.split()
    if not filename.endswith(".jpg") or not filename[:-4].isdigit():
        raise ValueError("Invalid photo filename")
    path = photos / filename
    if path.exists() and sha256(path.read_bytes()).hexdigest() == digest:
        return
    url = "https://fragger-scent-finder.saltymarmot32.chatgpt.site/photos/" + filename
    with urlopen(url, timeout=30) as response:
        data = response.read()
    if sha256(data).hexdigest() != digest:
        raise ValueError(f"Unexpected photo contents for {filename}")
    path.write_bytes(data)

with ThreadPoolExecutor(max_workers=8) as pool:
    list(pool.map(prepare_photo, (root / "photos.sha256").read_text().splitlines()))
if not args.prepare_only:
    with ThreadingHTTPServer(("127.0.0.1", args.port), partial(SimpleHTTPRequestHandler, directory=root)) as server:
        print(f"Fragger is running at http://127.0.0.1:{args.port}/", flush=True)
        server.serve_forever()
