#!/usr/bin/env python3
"""Serve a SiteCraft capture directory locally with proper MIME types for WebGL/fonts/assets."""
import http.server
import mimetypes
import os
import re
import shutil
import socketserver
import sys

EXTRA_MIMES = {
    ".glb": "model/gltf-binary",
    ".gltf": "model/gltf+json",
    ".bin": "application/octet-stream",
    ".hdr": "application/octet-stream",
    ".glsl": "text/plain; charset=utf-8",
    ".woff2": "font/woff2",
    ".woff": "font/woff",
    ".webp": "image/webp",
    ".avif": "image/avif",
    ".svg": "image/svg+xml",
}


def fix_bare_js_imports(capture_dir: str) -> int:
    """Create bare-name copies for hash-prefixed JS chunks referenced by dynamic import()."""
    created = 0
    import_re = re.compile(r"""['"]\./([a-zA-Z0-9._-]+\.m?js)['"]""")
    for root, _, files in os.walk(capture_dir):
        js_files = [f for f in files if f.endswith((".js", ".mjs"))]
        if not js_files:
            continue
        for fname in js_files:
            fpath = os.path.join(root, fname)
            try:
                text = open(fpath, "r", encoding="utf-8", errors="ignore").read()
            except OSError:
                continue
            for target in import_re.findall(text):
                target_path = os.path.join(root, target)
                if os.path.exists(target_path):
                    continue
                matches = [f for f in js_files if f.endswith("_" + target) or f.endswith("-" + target)]
                if matches:
                    shutil.copy2(os.path.join(root, matches[0]), target_path)
                    created += 1
    return created


def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: serve_capture.py <capture_dir> [port]", file=sys.stderr)
        sys.exit(1)

    capture_dir = os.path.abspath(sys.argv[1])
    port = int(sys.argv[2]) if len(sys.argv) > 2 else 8811

    if not os.path.isdir(capture_dir):
        print(f"Directory not found: {capture_dir}", file=sys.stderr)
        sys.exit(1)

    for ext, mime in EXTRA_MIMES.items():
        mimetypes.add_type(mime, ext)

    fixed = fix_bare_js_imports(capture_dir)
    if fixed:
        print(f"[sitecraft] Fixed {fixed} dynamic JS import chunk path(s).")

    os.chdir(capture_dir)

    class Handler(http.server.SimpleHTTPRequestHandler):
        def end_headers(self) -> None:
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("0.0.0.0", port), Handler) as httpd:
        print(f"[sitecraft] Serving {capture_dir} at http://localhost:{port}/")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
