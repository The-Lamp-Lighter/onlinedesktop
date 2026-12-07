#!/usr/bin/env python3
"""Gera extension/od-embed-extensao.zip (o que o OD oferece para baixar). Rode depois de mexer em extension/od-embed."""
import zipfile, os
src = os.path.join(os.path.dirname(__file__), "od-embed"); out = os.path.join(os.path.dirname(__file__), "od-embed-extensao.zip")
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for r, _, fs in os.walk(src):
        for f in sorted(fs): z.write(os.path.join(r, f), os.path.relpath(os.path.join(r, f), src))
print("ok", out)
