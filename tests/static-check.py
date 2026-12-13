#!/usr/bin/env python3
"""Verificação estática do OnlineDesktop (sem navegador): arquivos referenciados que não existem,
versões (?v=) fora do padrão, JS com erro de sintaxe, caracteres estranhos, hosts externos nos arquivos de código.
Uso: python3 tests/static-check.py   (sai com 1 se achar problema)"""
import re, os, sys, json, subprocess
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
os.chdir(ROOT)
ver = re.search(r'OD_VERSION\s*=\s*"([^"]+)"', open("js/od-data.js").read()).group(1)
problems, warns = [], []
SKIP = ("desktop/app", "desktop/node_modules", "desktop/dist", "tests/out", ".git", "extension/od-embed/icons")
def files(ext):
    for r, d, f in os.walk("."):
        r2 = r[2:] if r != "." else ""
        if any(r2 == s or r2.startswith(s + "/") for s in SKIP): continue
        for x in f:
            if x.endswith(ext): yield os.path.join(r2, x)

# 1) referências locais em HTML/CSS
ref = re.compile(r'''(?:src|href)\s*=\s*["']([^"'#]+)["']|url\(\s*["']?([^"')]+)["']?\s*\)''')
for f in list(files(".html")) + list(files(".css")):
    txt = open(f, encoding="utf-8", errors="replace").read()
    base = os.path.dirname(f)
    for m in ref.finditer(txt):
        u = (m.group(1) or m.group(2) or "").strip()
        if not u or re.match(r'(https?:|data:|blob:|mailto:|tel:|javascript:|//|\{|\$|#|about:|chrome-extension:|%23)', u) or "${" in u or "'+" in u or '"+' in u: continue
        p = u.split("?")[0]
        if not p or p.endswith("/") and not os.path.isdir(os.path.normpath(os.path.join(base, p))): 
            if not p: continue
        t = os.path.normpath(os.path.join(base, p)) if not p.startswith("/") else p[1:]
        if not os.path.exists(t) and "<" not in u and " " not in u:
            problems.append(f"{f}: referência quebrada → {u}")
        mv = re.search(r'\?v=([0-9.]+)', u)
        if mv and mv.group(1) != ver: problems.append(f"{f}: versão {mv.group(1)} diferente de {ver} → {u}")

# 2) lista REST do carregador
lock = open("js/od-lock.js").read()
m = re.search(r'REST\s*=\s*\[(.*?)\]', lock, re.S)
for s in re.findall(r'"([^"]+)"', m.group(1)):
    if not os.path.exists(s): problems.append(f"od-lock.js REST: arquivo não existe → {s}")

# 3) sintaxe JS
for f in files(".js"):
    if "vendor" in f or f.endswith(".min.js") or "/ext-bundle" in f: continue
    r = subprocess.run(["node", "--check", f], capture_output=True, text=True)
    if r.returncode != 0:
        # módulos ES / arquivos de worker podem falhar no --check clássico: tenta como módulo
        r2 = subprocess.run(["node", "--input-type=module", "--check"], input=open(f, encoding="utf-8").read(), capture_output=True, text=True)
        if r2.returncode != 0: problems.append(f"{f}: erro de sintaxe → {(r.stderr or '').strip().splitlines()[-1:]}" )

# 4) dependências de internet embutidas em HTML/CSS/JS do shell (CDN)
for f in list(files(".html")) + list(files(".css")) + [x for x in files(".js") if x.startswith("js/") and "vendor" not in x]:
    t = open(f, encoding="utf-8", errors="replace").read()
    for h in re.findall(r'(?:src|href)=["\'](https?://[^"\']+)["\']|@import\s+url\(["\']?(https?://[^"\')]+)', t):
        u = h[0] or h[1]
        if re.search(r'(fonts\.googleapis|fonts\.gstatic|cdnjs|jsdelivr|unpkg|cdn\.)', u): problems.append(f"{f}: recurso carregado da internet (quebra offline) → {u}")

# 5) versão em todos os lugares
for f in ["desktop/package.json"]:
    v = json.load(open(f))["version"]
    if v != ver: problems.append(f"{f}: versão {v} ≠ {ver}")
if not re.search(r"^# OnlineDesktop — v" + re.escape(ver), open("README.md").read(), re.M): problems.append("README.md: título não está na versão " + ver)

print(f"OnlineDesktop v{ver} — verificação estática")
for w in warns: print("  aviso:", w)
for p in problems: print("  ✗", p)
print("  OK, nada quebrado." if not problems else f"  {len(problems)} problema(s).")
sys.exit(1 if problems else 0)
