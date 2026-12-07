const D = ["localhost", "127.0.0.1", "the-lamp-lighter.github.io"], t = document.getElementById("t");
chrome.storage.local.get("origins").then(r => t.value = (r.origins && r.origins.length ? r.origins : D).join("\n"));
document.getElementById("s").onclick = async () => {
  const v = t.value.split(/\s+/).map(x => x.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/[\/:].*$/, "")).filter(Boolean);
  await chrome.storage.local.set({ origins: v }); document.getElementById("m").textContent = "Salvo ✓";
};
