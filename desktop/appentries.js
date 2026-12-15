/* OnlineDesktop — programas instalados (arquivos .desktop do padrão freedesktop).
   Lê só texto: nome, comando (Exec), ícone, categorias. O comando NUNCA passa por shell: vira uma lista de argumentos. */
const fs = require("fs"), path = require("path"), osmod = require("os");

const MAXF = 64 * 1024, MAXN = 4000;
function dirs(env) {
  env = env || process.env;
  if (env.OD_APPS_DIRS) return String(env.OD_APPS_DIRS).split(path.delimiter).filter(Boolean);
  const home = env.HOME || osmod.homedir();
  const data = (env.XDG_DATA_HOME || path.join(home, ".local/share"));
  const sys = (env.XDG_DATA_DIRS || "/usr/local/share:/usr/share").split(":").filter(Boolean);
  return [path.join(data, "applications"), ...sys.map(d => path.join(d, "applications")), path.join(home, ".local/share/flatpak/exports/share/applications"), "/var/lib/flatpak/exports/share/applications"];
}
const iconDirs = env => {
  env = env || process.env;
  if (env.OD_APPS_DIRS) return String(env.OD_ICON_DIRS || "").split(path.delimiter).filter(Boolean);
  const home = env.HOME || osmod.homedir();
  return [path.join(home, ".local/share/icons"), ...(env.XDG_DATA_DIRS || "/usr/local/share:/usr/share").split(":").filter(Boolean).map(d => path.join(d, "icons")), "/usr/share/pixmaps"];
};

/* texto "chave=valor" do grupo [Desktop Entry]; devolve null se não for um aplicativo válido */
function parse(text) {
  const out = {}; let inMain = false;
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim(); if (!line || line[0] === "#") continue;
    if (line[0] === "[") { inMain = line === "[Desktop Entry]"; if (!inMain && Object.keys(out).length) break; continue; }
    if (!inMain) continue;
    const i = line.indexOf("="); if (i < 1) continue;
    out[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return out.Type === "Application" ? out : null;
}
const unesc = s => String(s).replace(/\\(s|n|t|r|\\|;)/g, (m, c) => ({ s: " ", n: "\n", t: "\t", r: "\r", "\\": "\\", ";": ";" }[c]));

/* Exec → lista de argumentos (aspas duplas, \\ dentro delas, códigos %f %U… removidos, %% vira %). Sem shell. */
function execArgv(exec) {
  const s = unesc(String(exec || "")), args = []; let cur = "", has = false, q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === "\\" && i + 1 < s.length && '"`$\\'.includes(s[i + 1])) cur += s[++i]; else if (c === '"') q = false; else cur += c; continue; }
    if (c === '"') { q = true; has = true; continue; }
    if (c === " " || c === "\t") { if (has || cur) args.push(cur); cur = ""; has = false; continue; }
    cur += c; has = true;
  }
  if (q) return null;
  if (has || cur) args.push(cur);
  const res = [];
  for (const a of args) {
    if (/^%[fFuUdDnNickvm]$/.test(a)) continue;           // argumento que é só um código: some
    const b = a.replace(/%%/g, "\u0000").replace(/%[fFuUdDnNickvm]/g, "").replace(/\u0000/g, "%");
    res.push(b);
  }
  return res.length && res[0] ? res : null;
}
const loc = (e, key, lang) => {
  const tags = lang === "es" ? ["es"] : lang === "en" ? ["en"] : ["pt_BR", "pt"];
  for (const t of tags) if (e[key + "[" + t + "]"]) return unesc(e[key + "[" + t + "]"]);
  return unesc(e[key] || "");
};
const onPath = (cmd, env) => {
  if (cmd.includes("/")) { try { fs.accessSync(cmd, fs.constants.X_OK); return true; } catch (x) { return false; } }
  for (const d of String((env || process.env).PATH || "").split(path.delimiter)) { if (!d) continue; try { fs.accessSync(path.join(d, cmd), fs.constants.X_OK); return true; } catch (x) {} }
  return false;
};

/* Programas que o OD já tem por conta própria (terminal, arquivos, configurações): não aparecem na lista do OS */
const HIDE_CATS = new Set(["TerminalEmulator", "FileManager", "Settings", "DesktopSettings", "HardwareSettings", "PackageManager", "Screensaver"]);
const HIDE_IDS = /^(foot|footclient|foot-server|xterm|uxterm|lxterminal|nm-connection-editor|pavucontrol|blueman-.*|org\.gnome\.Settings|systemsettings|nautilus|thunar|pcmanfm|dolphin)$/;
const isSystem = (id, cats) => HIDE_IDS.test(id) || cats.some(c => HIDE_CATS.has(c));

/* varre as pastas; a primeira pasta que tem um id vence (usuário antes do sistema) */
function scan(opt) {
  opt = opt || {}; const env = opt.env || process.env, lang = opt.lang || "pt-BR", seen = new Set(), out = [];
  for (const d of dirs(env)) {
    const walk = (dir, prefix, depth) => {
      let names; try { names = fs.readdirSync(dir, { withFileTypes: true }); } catch (x) { return; }
      for (const n of names) {
        if (out.length >= MAXN) return;
        if (n.isDirectory() && depth < 3) { walk(path.join(dir, n.name), prefix + n.name + "-", depth + 1); continue; }
        if (!n.name.endsWith(".desktop")) continue;
        const id = prefix + n.name.slice(0, -8);
        if (seen.has(id) || !/^[A-Za-z0-9._+-]{1,160}$/.test(id)) continue;
        const f = path.join(dir, n.name); let text;
        try { const st = fs.statSync(f); if (!st.isFile() || st.size > MAXF) continue; text = fs.readFileSync(f, "utf8"); } catch (x) { continue; }
        seen.add(id);                                                        // um arquivo escondido também "ocupa" o id
        const e = parse(text); if (!e) continue;
        if (/^true$/i.test(e.NoDisplay || "") || /^true$/i.test(e.Hidden || "")) continue;
        if (/^true$/i.test(e.Terminal || "")) continue;                      // programas de terminal: só quando houver terminal embutido
        const argv = execArgv(e.Exec); if (!argv) continue;
        if (opt.hideSystem && isSystem(id, (e.Categories || "").split(";").filter(Boolean))) continue;
        if (e.TryExec && !onPath(e.TryExec, env)) continue;
        const name = loc(e, "Name", lang).slice(0, 80); if (!name) continue;
        out.push({ id, name, comment: loc(e, "Comment", lang).slice(0, 160), argv, icon: (e.Icon || "").slice(0, 300), cats: (e.Categories || "").split(";").filter(Boolean).slice(0, 8), wm: (e.StartupWMClass || "").slice(0, 80), file: f, cwd: e.Path || "" });
      }
    };
    walk(d, "", 0);
  }
  out.sort((a, b) => a.name.localeCompare(b.name, lang));
  return out;
}

/* ícone → data URL (png/svg até 120 KB); procura nos temas e em pixmaps */
function findIcon(name, env) {
  if (!name) return null;
  const okExt = f => /\.(png|svg)$/i.test(f);
  const rd = f => { try { const st = fs.statSync(f); if (!st.isFile() || st.size > 120 * 1024) return null; const b = fs.readFileSync(f); return "data:" + (/\.svg$/i.test(f) ? "image/svg+xml" : "image/png") + ";base64," + b.toString("base64"); } catch (x) { return null; } };
  if (path.isAbsolute(name)) return okExt(name) ? rd(name) : null;
  if (!/^[A-Za-z0-9._+-]{1,120}$/.test(name)) return null;
  const sizes = ["scalable", "256x256", "128x128", "96x96", "64x64", "48x48", "512x512", "32x32"];
  for (const d of iconDirs(env)) {
    for (const ext of [".svg", ".png"]) { const r = rd(path.join(d, name + ext)); if (r) return r; }
    let themes; try { themes = fs.readdirSync(d); } catch (x) { continue; }
    themes.sort((a, b) => (a === "hicolor" ? -1 : b === "hicolor" ? 1 : 0));
    for (const th of themes.slice(0, 12)) for (const s of sizes) for (const ext of [".svg", ".png"]) {
      const r = rd(path.join(d, th, s, "apps", name + ext)); if (r) return r;
    }
  }
  return null;
}

module.exports = { scan, parse, execArgv, findIcon, dirs, unesc, isSystem };
