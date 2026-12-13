/* Testes da ponte do sistema (desktop/system.js) — sem navegador e sem hardware.
   1) analisadores com saídas reais de nmcli/wpctl/bluetoothctl/brightnessctl/sysfs
   2) o motor Linux inteiro contra as ferramentas falsas de tests/fakebin
   3) o motor mock (o que a interface usa nos testes)
   Uso: node tests/sys-unit.js */
const path = require("path"), fs = require("fs"), os = require("os"), assert = require("assert");
const STATE = fs.mkdtempSync(path.join(os.tmpdir(), "odfake-"));
process.env.PATH = path.join(__dirname, "fakebin") + path.delimiter + process.env.PATH;
process.env.FAKE_STATE = STATE;
const { createSystem, parsers: P } = require("../desktop/system.js");
let pass = 0, bad = 0;
const t = async (name, fn) => { try { await fn(); pass++; console.log("  ✓ " + name); } catch (e) { bad++; console.log("  ✗ " + name + "\n      " + String(e.message).split("\n").slice(0, 4).join("\n      ")); } };

(async () => {
  console.log("\n[analisadores]");
  await t("nmcli terse: separa por ':' e respeita '\\:'", () => { assert.deepStrictEqual(P.terse("*:VIVO\\:1A2B:41:WPA2"), ["*", "VIVO:1A2B", "41", "WPA2"]); assert.deepStrictEqual(P.terse("a\\\\b:c"), ["a\\b", "c"]); });
  await t("lista de Wi-Fi: tira ocultas, junta repetidas, em uso primeiro", () => {
    const l = P.wifiList("*:Casa-5G:78:WPA2\n :Cafe Livre:55:\n :VIVO\\:1A2B:41:WPA2\n :Casa-5G:60:WPA2\n ::30:WPA2\n", new Set(["Casa-5G"]));
    assert.deepStrictEqual(l.map(n => n.ssid), ["Casa-5G", "Cafe Livre", "VIVO:1A2B"]); assert.strictEqual(l[0].inUse, true); assert.strictEqual(l[0].known, true); assert.strictEqual(l[1].secure, false); assert.strictEqual(l[2].secure, true); });
  await t("wpctl get-volume (normal e mudo)", () => { assert.deepStrictEqual(P.wpctlVolume("Volume: 0.45\n"), { volume: 45, muted: false }); assert.deepStrictEqual(P.wpctlVolume("Volume: 1.00 [MUTED]"), { volume: 100, muted: true }); assert.strictEqual(P.wpctlVolume("erro"), null); });
  await t("wpctl status: acha as saídas e a padrão", () => {
    const s = `PipeWire 'pipewire-0' [1.0.5, u@h, cookie:1]\n └─ Clients:\n        32. WirePlumber   [1.0.5, u@h, pid:1000]\n\nAudio\n ├─ Devices:\n │      47. Built-in Audio       [alsa]\n │  \n ├─ Sinks:\n │  *   51. Built-in Audio Analog Stereo        [vol: 0.45]\n │      60. USB Headset Analog Stereo           [vol: 1.00 MUTED]\n │  \n ├─ Sink endpoints:\n │  \n ├─ Sources:\n │  *   52. Built-in Audio Analog Stereo        [vol: 1.00]\n │  \n └─ Streams:\n\nVideo\n ├─ Devices:\n`;
    assert.deepStrictEqual(P.wpctlSinks(s), [{ id: "51", name: "Built-in Audio Analog Stereo", default: true }, { id: "60", name: "USB Headset Analog Stereo", default: false }]); });
  await t("pactl: volume e saídas", () => { assert.strictEqual(P.pactlVolume("Volume: front-left: 29491 /  45% / -20.87 dB,   front-right: 29491 /  45% / -20.87 dB"), 45);
    assert.deepStrictEqual(P.pactlSinks("0\talsa_output.pci-0000_00_1f.3.analog-stereo\tPipeWire\ts32le 2ch 48000Hz\tRUNNING\n", "alsa_output.pci-0000_00_1f.3.analog-stereo\n").map(x => x.default), [true]); });
  await t("brightnessctl -m", () => { assert.deepStrictEqual(P.brightness("intel_backlight,backlight,4500,50%,9000\n"), { device: "intel_backlight", value: 50, max: 9000 }); assert.strictEqual(P.brightness(""), null); });
  await t("bluetoothctl: show/devices/info", () => {
    assert.strictEqual(P.btShow("No default controller available"), null); assert.deepStrictEqual(P.btShow("Controller 00:11:22:33:44:55 (public)\n\tPowered: yes\n"), { powered: true });
    assert.deepStrictEqual(P.btDevices("Device aa:bb:cc:11:22:33 Fone JBL Tune\nDevice AA:BB:CC:44:55:66 Mouse\n"), [{ mac: "AA:BB:CC:11:22:33", name: "Fone JBL Tune" }, { mac: "AA:BB:CC:44:55:66", name: "Mouse" }]);
    assert.deepStrictEqual(P.btInfo("Device AA (public)\n\tName: X\n\tIcon: audio-headset\n\tPaired: yes\n\tTrusted: yes\n\tConnected: yes\n\tBattery Percentage: 0x64 (100)\n"), { paired: true, connected: true, trusted: true, icon: "audio-headset", battery: 100 }); });
  await t("os-release", () => assert.strictEqual(P.osRelease('NAME="Arch Linux"\nPRETTY_NAME="Arch Linux"\nID=arch\n').PRETTY_NAME, "Arch Linux"));

  console.log("\n[bateria via sysfs falso]");
  const SYS = path.join(STATE, "ps"); const wr = (d, f, v) => { fs.mkdirSync(path.join(SYS, d), { recursive: true }); fs.writeFileSync(path.join(SYS, d, f), String(v) + "\n"); };
  wr("BAT0", "type", "Battery"); wr("BAT0", "capacity", 62); wr("BAT0", "status", "Discharging"); wr("BAT0", "energy_now", 30000000); wr("BAT0", "energy_full", 48000000); wr("BAT0", "power_now", 9000000); wr("AC", "type", "Mains"); wr("AC", "online", 0);
  await t("descarregando: % e minutos", () => { const b = P.battery(SYS); assert.strictEqual(b.percent, 62); assert.strictEqual(b.status, "discharging"); assert.strictEqual(b.charging, false); assert.strictEqual(b.minutes, 200); assert.strictEqual(b.ac, false); });
  wr("BAT0", "status", "Charging"); wr("AC", "online", 1);
  await t("carregando: minutos até encher e tomada", () => { const b = P.battery(SYS); assert.strictEqual(b.charging, true); assert.strictEqual(b.minutes, 120); assert.strictEqual(b.ac, true); });
  await t("sem bateria (desktop/VM)", () => { assert.strictEqual(P.battery(path.join(STATE, "nada")), null); const d = path.join(STATE, "so-ac"); fs.mkdirSync(path.join(d, "AC"), { recursive: true }); fs.writeFileSync(path.join(d, "AC", "type"), "Mains\n"); fs.writeFileSync(path.join(d, "AC", "online"), "1\n"); assert.strictEqual(P.battery(d).present, false); });
  wr("BAT0", "status", "Discharging"); wr("AC", "online", 0);

  console.log("\n[motor Linux contra as ferramentas falsas]");
  const wrap = o => ({ call: (m, ...a) => o.call(m, a) }); // a interface manda os argumentos numa lista
  const sys = wrap(createSystem({ env: Object.assign({}, process.env, { OD_OS: "1", OD_SYSFS: SYS, SWAYSOCK: "/tmp/x" }) }));
  const c = await sys.call("caps");
  await t("caps detecta tudo", () => { for (const k of ["audio", "brightness", "network", "wifi", "bluetooth", "battery", "power", "keyboard", "timezone", "any", "os"]) assert.strictEqual(c[k], true, k); });
  let st = await sys.call("status");
  await t("status inicial", () => { assert.strictEqual(st.audio.volume, 45); assert.strictEqual(st.audio.sinks.length, 2); assert.strictEqual(st.audio.sinks.find(s => s.default).id, "51"); assert.strictEqual(st.brightness.value, 60); assert.strictEqual(st.battery.percent, 62);
    assert.strictEqual(st.network.wifi.connected.ssid, "Casa-5G"); assert.strictEqual(st.network.wifi.enabled, true); assert.strictEqual(st.bluetooth.powered, true); assert.deepStrictEqual(st.bluetooth.connected, ["Fone JBL Tune"]); });
  const fresh = async () => { await new Promise(r => setTimeout(r, 1300)); return sys.call("status"); };
  await t("volume, mudo e saída de áudio", async () => { assert.strictEqual((await sys.call("setVolume", 80)).ok, true); assert.strictEqual((await sys.call("setMute", true)).ok, true); assert.strictEqual((await sys.call("setSink", "60")).ok, true);
    st = await fresh(); assert.strictEqual(st.audio.volume, 80); assert.strictEqual(st.audio.muted, true); assert.strictEqual(st.audio.sinks.find(s => s.default).id, "60"); assert.strictEqual((await sys.call("setVolume", 500)).volume, 100); assert.strictEqual((await sys.call("setSink", "abc; rm")).ok, false); });
  await t("brilho nunca vai a zero", async () => { await sys.call("setBrightness", 0); st = await fresh(); assert.strictEqual(st.brightness.value, 1); await sys.call("setBrightness", 85); st = await fresh(); assert.strictEqual(st.brightness.value, 85); });
  await t("varredura de Wi-Fi", async () => { const r = await sys.call("wifiScan"); assert.strictEqual(r.ok, true); assert.deepStrictEqual(r.networks.map(n => n.ssid), ["Casa-5G", "Cafe Livre", "VIVO:1A2B"]); assert.strictEqual(r.networks[0].known, true); });
  await t("Wi-Fi: senha errada falha e não deixa perfil", async () => { const r = await sys.call("wifiConnect", "VIVO:1A2B", "senhaerrada"); assert.strictEqual(r.ok, false); assert.strictEqual(r.error, "badpassword"); const k = JSON.parse(fs.readFileSync(path.join(STATE, "state.json"))).known; assert.ok(!k.includes("VIVO:1A2B"), "perfil errado ficou guardado"); });
  await t("Wi-Fi: senha certa conecta (senha vai por stdin, não na linha de comando)", async () => { const r = await sys.call("wifiConnect", "VIVO:1A2B", "12345678"); assert.strictEqual(r.ok, true); const log = fs.readFileSync(path.join(STATE, "calls.log"), "utf8"); assert.ok(!log.includes("12345678"), "senha apareceu nos argumentos"); st = await fresh(); assert.strictEqual(st.network.wifi.connected.ssid, "VIVO:1A2B"); });
  await t("Wi-Fi: rede aberta, esquecer, desconectar, desligar", async () => { assert.strictEqual((await sys.call("wifiConnect", "Cafe Livre")).ok, true); assert.strictEqual((await sys.call("wifiForget", "VIVO:1A2B")).ok, true); assert.strictEqual((await sys.call("wifiForget", "nunca-vi")).error, "unknown");
    assert.strictEqual((await sys.call("wifiDisconnect")).ok, true); st = await fresh(); assert.strictEqual(st.network.wifi.connected, null); assert.strictEqual((await sys.call("wifiEnable", false)).ok, true); st = await fresh(); assert.strictEqual(st.network.wifi.enabled, false); await sys.call("wifiEnable", true); });
  await t("Wi-Fi: entradas perigosas são recusadas", async () => { for (const s of ["-x", "a\nb", "", "x".repeat(40)]) assert.strictEqual((await sys.call("wifiConnect", s, "12345678")).error, "invalid", JSON.stringify(s)); assert.strictEqual((await sys.call("wifiConnect", "ok", "curta")).error, "badpassword"); });
  await t("Bluetooth: listar, varrer, parear+conectar, desconectar, esquecer", async () => {
    let r = await sys.call("btDevices"); assert.strictEqual(r.devices.length, 2); assert.strictEqual(r.devices.find(d => d.connected).name, "Fone JBL Tune");
    r = await sys.call("btScan"); assert.ok(r.devices.some(d => d.mac === "DE:AD:BE:EF:00:01" && !d.paired));
    assert.strictEqual((await sys.call("btConnect", "DE:AD:BE:EF:00:01")).ok, true); r = await sys.call("btDevices"); const k = r.devices.find(d => d.mac === "DE:AD:BE:EF:00:01"); assert.ok(k.paired && k.connected);
    assert.strictEqual((await sys.call("btDisconnect", "DE:AD:BE:EF:00:01")).ok, true); assert.strictEqual((await sys.call("btForget", "DE:AD:BE:EF:00:01")).ok, true);
    assert.strictEqual((await sys.call("btConnect", "xx; reboot")).error, "invalid"); assert.strictEqual((await sys.call("btConnect", "AA:BB:CC:99:99:99")).ok, false); });
  await t("Bluetooth: desligar", async () => { assert.strictEqual((await sys.call("btEnable", false)).ok, true); st = await fresh(); assert.strictEqual(st.bluetooth.powered, false); await sys.call("btEnable", true); });
  await t("energia: só ações da lista, via systemctl", async () => { assert.strictEqual((await sys.call("power", "suspend")).ok, true); assert.strictEqual((await sys.call("power", "poweroff")).ok, true); assert.strictEqual((await sys.call("power", "rm -rf")).error, "invalid"); assert.strictEqual(fs.readFileSync(path.join(STATE, "power.log"), "utf8"), "suspend\npoweroff\n"); });
  await t("teclado e fuso horário", async () => { assert.strictEqual((await sys.call("kbSet", "us(intl)")).ok, true); assert.strictEqual((await sys.call("kbSet", "zz")).error, "invalid"); assert.deepStrictEqual(await sys.call("tzGet"), { ok: true, tz: "America/Sao_Paulo" });
    assert.strictEqual((await sys.call("tzSet", "Europe/Lisbon")).ok, true); assert.strictEqual((await sys.call("tzGet")).tz, "Europe/Lisbon"); assert.strictEqual((await sys.call("tzSet", "Mars/Olympus")).error, "invalid"); assert.strictEqual((await sys.call("tzSet", "../../etc")).error, "invalid"); });
  await t("informações do sistema", async () => { const i = await sys.call("info"); assert.ok(i.kernel && i.cores > 0 && i.memTotal > 0 && i.disk.total > 0); });
  await t("comando desconhecido é recusado", async () => { assert.strictEqual((await sys.call("rm")).error, "unknown"); assert.strictEqual((await sys.call("constructor")).error, "unknown"); assert.strictEqual((await sys.call("__mock", {})).error, "unknown"); });

  console.log("\n[fora do modo OS: não pode desligar o computador de quem só está testando]");
  const dev = wrap(createSystem({ env: Object.assign({}, process.env, { OD_OS: "", OD_SYSFS: SYS }) }));
  await t("power indisponível sem modo OS", async () => { const cc = await dev.call("caps"); assert.strictEqual(cc.power, false); const rd = () => { try { return fs.readFileSync(path.join(STATE, "power.log"), "utf8"); } catch (e) { return ""; } }; const before = rd(); assert.strictEqual((await dev.call("power", "poweroff")).error, "unavailable"); assert.strictEqual(rd(), before); });

  console.log("\n[motor mock]");
  const mk = wrap(createSystem({ mock: true }));
  await t("mock: tudo disponível e consistente", async () => { const cc = await mk.call("caps"); assert.ok(cc.mock && cc.wifi && cc.bluetooth && cc.battery && cc.power);
    await mk.call("setVolume", 20); assert.strictEqual((await mk.call("status")).audio.volume, 20);
    assert.strictEqual((await mk.call("wifiConnect", "VIVO-1A2B", "errada123")).error, "badpassword"); assert.strictEqual((await mk.call("wifiConnect", "VIVO-1A2B", "12345678")).ok, true);
    assert.strictEqual((await mk.call("power", "reboot")).mock, true); assert.deepStrictEqual((await mk.call("__mock", {})).power, ["reboot"]); });
  console.log("\n" + pass + " ok, " + bad + " falhas");
  try { fs.rmSync(STATE, { recursive: true, force: true }); } catch (e) {}
  process.exit(bad ? 1 : 0);
})();
