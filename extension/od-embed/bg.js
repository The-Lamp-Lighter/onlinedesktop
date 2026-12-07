/* Regras: para quem estiver dentro de um iframe do OnlineDesktop, remove os cabeçalhos que proíbem
   ser embutido (X-Frame-Options e Content-Security-Policy). Escopo mínimo: só os sites da lista
   (SITES) e só quando o pedido vem de um endereço do OnlineDesktop (ORIGINS). */
const SITES = ["web.whatsapp.com"];
const DEFAULT_ORIGINS = ["localhost", "127.0.0.1"];

async function apply() {
  const { origins } = await chrome.storage.local.get("origins");
  const initiators = (origins && origins.length ? origins : DEFAULT_ORIGINS);
  const old = await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: old.map(r => r.id),
    addRules: [{
      id: 1, priority: 1,
      action: { type: "modifyHeaders", responseHeaders: [
        { header: "x-frame-options", operation: "remove" },
        { header: "content-security-policy", operation: "remove" },
        { header: "content-security-policy-report-only", operation: "remove" }
      ]},
      condition: { requestDomains: SITES, initiatorDomains: initiators, resourceTypes: ["sub_frame"] }
    },{
      id: 2, priority: 1,
      action: { type: "modifyHeaders", requestHeaders: [
        { header: "sec-fetch-dest", operation: "set", value: "document" },
        { header: "sec-fetch-site", operation: "set", value: "none" },
        { header: "sec-fetch-mode", operation: "set", value: "navigate" },
        { header: "sec-fetch-user", operation: "set", value: "?1" },
        { header: "referer", operation: "remove" }
      ]},
      condition: { requestDomains: SITES, initiatorDomains: initiators, resourceTypes: ["sub_frame"] }
    }]
  });
}
chrome.runtime.onInstalled.addListener(apply);
chrome.runtime.onStartup.addListener(apply);
chrome.storage.onChanged.addListener(apply);
