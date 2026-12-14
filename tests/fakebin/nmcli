#!/usr/bin/env python3
"""Ferramentas falsas (wpctl, nmcli, bluetoothctl, brightnessctl, systemctl, timedatectl, swaymsg) para testar a ponte do sistema
sem hardware. Imitam o formato de saída das reais e guardam o estado em $FAKE_STATE (uma pasta)."""
import sys, os, json, time
name = os.path.basename(sys.argv[0]); a = sys.argv[1:]
D = os.environ.get("FAKE_STATE", "/tmp/od-fake"); os.makedirs(D, exist_ok=True)
F = os.path.join(D, "state.json")
S = json.load(open(F)) if os.path.exists(F) else {
  "vol": 45, "mute": False, "sink": "51", "bright": 60, "wifi_on": True, "cur": "Casa-5G", "known": ["Casa-5G"],
  "bt_on": True, "bt": {"AA:BB:CC:11:22:33": {"name": "Fone JBL Tune", "paired": True, "connected": True, "icon": "audio-headset", "trusted": True},
                        "AA:BB:CC:44:55:66": {"name": "Mouse MX", "paired": True, "connected": False, "icon": "input-mouse", "trusted": True}},
  "nearby": {"DE:AD:BE:EF:00:01": {"name": "Teclado K380", "paired": False, "connected": False, "icon": "input-keyboard", "trusted": False}},
  "tz": "America/Sao_Paulo"}
def save(): json.dump(S, open(F, "w"))
def log(l): open(os.path.join(D, "calls.log"), "a").write(l + "\n")
log(name + " " + " ".join(a))
NETS = [("Casa-5G", 78, "WPA2"), ("Cafe Livre", 55, ""), ("VIVO:1A2B", 41, "WPA2"), ("Casa-5G", 60, "WPA2"), ("", 30, "WPA2")]
def esc(s): return s.replace("\\", "\\\\").replace(":", "\\:")
def out(s): sys.stdout.write(s if s.endswith("\n") or not s else s + "\n")

if name == "wpctl":
    if a[:1] == ["get-volume"]: out("Volume: %.2f%s" % (S["vol"] / 100, " [MUTED]" if S["mute"] else ""))
    elif a[:1] == ["set-volume"]: S["vol"] = int(a[-1].rstrip("%")); save()
    elif a[:1] == ["set-mute"]: S["mute"] = a[-1] == "1"; save()
    elif a[:1] == ["set-default"]: S["sink"] = a[1]; save()
    elif a[:1] == ["status"]:
        d = S["sink"]
        out(""" ├─ Devices:
 │      47. Built-in Audio                      [alsa]
 │  
 ├─ Sinks:
 │  %s   51. Built-in Audio Analog Stereo        [vol: %.2f]
 │  %s   60. USB Headset Analog Stereo           [vol: 1.00]
 │  
 ├─ Sources:
 │  *   52. Built-in Audio Analog Stereo        [vol: 1.00]
""" % ("*" if d == "51" else " ", S["vol"] / 100, "*" if d == "60" else " "))
elif name == "brightnessctl":
    if "-m" in a: out("intel_backlight,backlight,%d,%d%%,1000" % (S["bright"] * 10, S["bright"]))
    elif "set" in a: S["bright"] = int(a[-1].rstrip("%")); save()
elif name == "nmcli":
    j = " ".join(a)
    if j.startswith("-t -f DEVICE,TYPE,STATE,CONNECTION dev"):
        out("lo:loopback:unmanaged:")
        out("wlan0:wifi:%s:%s" % ("connected" if S["cur"] and S["wifi_on"] else "disconnected", esc(S["cur"] or "")))
    elif j == "radio wifi": out("enabled" if S["wifi_on"] else "disabled")
    elif j.startswith("radio wifi "): S["wifi_on"] = a[2] == "on"; (S.update(cur=None) if a[2] == "off" else 0); save()
    elif "dev wifi list" in j:
        for s, sig, sec in NETS: out("%s:%s:%d:%s" % ("*" if s == S["cur"] and sig > 60 else " ", esc(s), sig, sec))
    elif j.startswith("-t -f NAME,TYPE connection show"):
        for k in S["known"]: out("%s:802-11-wireless" % esc(k)); 
        out("Wired connection 1:802-3-ethernet")
    elif a[:1] == ["--ask"] and "connect" in a:
        ssid = a[-1]; pw = sys.stdin.readline().strip()
        if pw != "12345678": sys.stderr.write("Error: Connection activation failed: (7) Secrets were required, but not provided.\n"); sys.exit(4)
        S["cur"] = ssid; S["known"] = sorted(set(S["known"] + [ssid])); save()
    elif a[:2] == ["dev", "wifi"] and a[2] == "connect":
        S["cur"] = a[3]; save()
    elif a[:2] == ["connection", "up"]: S["cur"] = a[3]; save()
    elif a[:2] == ["connection", "delete"]:
        if a[3] in S["known"]: S["known"].remove(a[3])
        if S["cur"] == a[3]: S["cur"] = None
        save()
    elif a[:2] == ["dev", "disconnect"]: S["cur"] = None; save()
elif name == "bluetoothctl":
    if a[:1] == ["show"]: out("Controller 00:11:22:33:44:55 (public)\n\tName: test\n\tPowered: %s\n" % ("yes" if S["bt_on"] else "no"))
    elif a[:1] == ["power"]: S["bt_on"] = a[1] == "on"; save()
    elif a[:1] == ["devices"]:
        for m, d in S["bt"].items(): out("Device %s %s" % (m, d["name"]))
    elif a[:1] == ["info"]:
        d = S["bt"].get(a[1]) or S["nearby"].get(a[1])
        if not d: sys.stdout.write("Device %s not available\n" % a[1]); sys.exit(1)
        out("Device %s (public)\n\tName: %s\n\tIcon: %s\n\tPaired: %s\n\tTrusted: %s\n\tConnected: %s" % (a[1], d["name"], d["icon"], "yes" if d["paired"] else "no", "yes" if d["trusted"] else "no", "yes" if d["connected"] else "no"))
    elif "scan" in a:
        time.sleep(0.2)
        for m, d in S["nearby"].items(): S["bt"].setdefault(m, d)
        save(); out("Discovery started")
    elif a[:1] == ["pair"]:
        d = S["nearby"].pop(a[1], None) or S["bt"].get(a[1]); S["bt"][a[1]] = d; d["paired"] = True; save(); out("Pairing successful")
    elif a[:1] == ["trust"]: S["bt"][a[1]]["trusted"] = True; save(); out("trust succeeded")
    elif a[:1] == ["connect"]:
        if a[1] in S["bt"]: S["bt"][a[1]]["connected"] = True; save(); out("Attempting to connect to %s\nConnection successful" % a[1])
        else: out("Failed to connect: org.bluez.Error.Failed"); sys.exit(1)
    elif a[:1] == ["disconnect"]: S["bt"][a[1]]["connected"] = False; save(); out("Successful disconnected")
    elif a[:1] == ["remove"]: S["bt"].pop(a[1], None); save(); out("Device has been removed")
elif name == "systemctl": open(os.path.join(D, "power.log"), "a").write(a[0] + "\n")
elif name == "timedatectl":
    if a[:1] == ["show"]: out(S["tz"])
    elif a[:1] == ["list-timezones"]: out("\n".join(["America/Sao_Paulo", "America/Manaus", "Europe/Lisbon", "UTC"]))
    elif a[:1] == ["set-timezone"]: S["tz"] = a[1]; save()
elif name == "swaymsg": pass
