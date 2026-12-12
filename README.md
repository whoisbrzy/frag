# frag

Fragger is a static fragrance finder with 2,888 bottles, note-based recommendations, comparisons, and a personal shelf saved in your browser.

[Visit Fragger](https://fragger-scent-finder.saltymarmot32.chatgpt.site/)

From the repository folder, run `python3 serve.py` and open http://127.0.0.1:8765/. On first use, the launcher downloads the bottle photos from the published site and verifies their SHA-256 checksums. Subsequent runs reuse the local photos and work offline.

For static hosting, run `python3 serve.py --prepare-only` first. Publish the HTML, CSS, JavaScript, `fonts/`, and `photos/` directories.
