#!/usr/bin/env python3
"""Gera apps/ressonancia/ext-bundle.js com os arquivos da extensão (o Ressonância monta o .zip no navegador).
Rode de novo sempre que mexer na pasta ressonancia-audio:  python3 extension/build-bundle.py"""
import base64, json, os
root = os.path.join(os.path.dirname(__file__), "ressonancia-audio")
files = {}
for d, _, fs in os.walk(root):
    for f in sorted(fs):
        full = os.path.join(d, f); rel = "ressonancia-audio/" + os.path.relpath(full, root).replace(os.sep, "/")
        raw = open(full, "rb").read()
        files[rel] = {"b": base64.b64encode(raw).decode()}
out = os.path.join(os.path.dirname(__file__), "..", "apps", "ressonancia", "ext-bundle.js")
open(out, "w").write("/* gerado por extension/build-bundle.py — não edite à mão */\nwindow.RZ_EXT=" + json.dumps({"v": json.load(open(os.path.join(root, "manifest.json")))["version"], "files": files}) + ";\n")
print("ok", len(files), "arquivos")
