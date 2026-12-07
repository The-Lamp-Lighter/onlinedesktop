const DEFAULTS = ["localhost", "127.0.0.1"];
const norm = v => String(v || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/[\/:?#].*$/, "");
async function list() { const r = await chrome.storage.local.get("origins"); return r.origins && r.origins.length ? r.origins : DEFAULTS.slice(); }
async function addHost(h) { h = norm(h); if (!h) return; const l = await list(); if (!l.includes(h)) l.push(h); await chrome.storage.local.set({ origins: l }); return h; }
async function init() {
  const hEl = document.getElementById("h"), sEl = document.getElementById("s"), b = document.getElementById("b");
  let host = "";
  try { const [t] = await chrome.tabs.query({ active: true, currentWindow: true }); host = new URL(t.url).hostname; } catch (e) {}

  hEl.textContent = host ? "Aba atual: " + host : "Abra a aba do OnlineDesktop e clique no ícone de novo.";
  const l = await list();
  const render = () => { const on = host && l.includes(host); sEl.textContent = on ? "✓ Liberado para este site." : ""; b.style.display = host && !on ? "" : "none"; };
  render();
  b.onclick = async () => { await addHost(host); l.push(host); render(); sEl.textContent = "✓ Pronto! Recarregue o OnlineDesktop (Ctrl+F5) e abra o WhatsApp."; };
}
init();
