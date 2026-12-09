"""
PULSE / SPACE — VR server for Meta Quest 3

Sits next to the heart bridge (h6_to_touchdesigner.py):

  H6 strap -> h6_to_touchdesigner.py -> ws://localhost:8765
           -> this server -> http://<PC-IP>:8080   (page + live heart data on /ws)
           -> Quest 3 browser (WebXR)

It also saves every finished visitor session as a CSV in  pulse_sessions\\

Setup (once):  pip install aiohttp
Run:           python pulse_vr_server.py            (same Wi-Fi as the Quest)
               python pulse_vr_server.py --tunnel   (also opens an https link via cloudflared,
                                                     for networks where the Quest can't see the PC)
"""

import asyncio
import csv
import json
import re
import shutil
import socket
import sys
import time
from pathlib import Path

from aiohttp import web, ClientSession, WSMsgType

HERE = Path(__file__).resolve().parent
PAGE = HERE / "pulse_vr.html"
STRAP_PAGE = HERE / "pulse_strap.html"
VENDOR = HERE / "pulse_vr_vendor"
THREE_FILE = VENDOR / "three.module.min.js"
THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js"
PORT = 8080
BRIDGE = "ws://localhost:8765"
SESS_DIR = HERE / "pulse_sessions"

clients = set()
state = {"bridge": False, "strap_t": 0.0}


async def broadcast(text):
    for ws in list(clients):
        try:
            await ws.send_str(text)
        except Exception:
            clients.discard(ws)


async def bridge_loop():
    """Connect to the heart bridge and pass every reading on to the headset."""
    warned = False
    while True:
        try:
            async with ClientSession() as s:
                async with s.ws_connect(BRIDGE, heartbeat=None) as ws:
                    state["bridge"] = True
                    warned = False
                    print("  Heart bridge connected.")
                    await broadcast(json.dumps({"bridge": True}))
                    async for msg in ws:
                        if msg.type == WSMsgType.TEXT:
                            await broadcast(msg.data)
        except Exception:
            pass
        if state["bridge"]:
            print("  Heart bridge lost, retrying...")
        warned = True
        state["bridge"] = False
        if time.time() - state["strap_t"] > 5:          # the Edge strap page is not sending either
            await broadcast(json.dumps({"bridge": False}))
        await asyncio.sleep(2)


def save_session(m):
    SESS_DIR.mkdir(exist_ok=True)
    path = SESS_DIR / time.strftime("session-%Y%m%d-%H%M%S.csv")
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(m.get("header") or [])
        w.writerows(m.get("rows") or [])
    print(f"  Session saved: {path.name}   {m.get('summary', '')}")


async def ws_page(request):
    ws = web.WebSocketResponse(heartbeat=20)
    await ws.prepare(request)
    clients.add(ws)
    print(f"  Page connected from {request.remote}")
    await ws.send_str(json.dumps({"bridge": state["bridge"]}))
    try:
        async for msg in ws:
            if msg.type == WSMsgType.TEXT:
                try:
                    m = json.loads(msg.data)
                except ValueError:
                    continue
                if m.get("type") == "session":
                    save_session(m)
                elif m.get("type") == "hr":                  # from the Edge strap page (Web Bluetooth)
                    if time.time() - state["strap_t"] > 10:
                        print(f"  Strap is sending: {m.get('hr')} bpm")
                    state["strap_t"] = time.time()
                    out = json.dumps({"bridge": True, "hr": m.get("hr"), "rr": m.get("rr") or [], "hrv": m.get("hrv")})
                    for other in list(clients):
                        if other is not ws:
                            try:
                                await other.send_str(out)
                            except Exception:
                                clients.discard(other)
    finally:
        clients.discard(ws)
    return ws


NO_CACHE = {"Cache-Control": "no-store"}


async def index(_):
    return web.FileResponse(PAGE, headers=NO_CACHE)


async def strap(_):
    return web.FileResponse(STRAP_PAGE, headers=NO_CACHE)


async def three_js(_):
    if not THREE_FILE.exists():
        raise web.HTTPFound(THREE_URL)  # fall back to the CDN if the local copy is missing
    return web.FileResponse(THREE_FILE, headers={"Content-Type": "text/javascript"})


async def ensure_three():
    """Keep a local copy of three.js so the headset needs no internet."""
    if THREE_FILE.exists():
        return
    try:
        VENDOR.mkdir(exist_ok=True)
        async with ClientSession() as s:
            async with s.get(THREE_URL) as r:
                r.raise_for_status()
                THREE_FILE.write_bytes(await r.read())
        print("  three.js saved locally (works offline from now on).")
    except Exception as e:
        print(f"  (Could not save three.js locally: {e}. The page will load it from the internet.)")


async def tunnel():
    exe = shutil.which("cloudflared")
    if not exe and (HERE / "cloudflared.exe").exists():
        exe = str(HERE / "cloudflared.exe")
    if not exe:
        print("  --tunnel: cloudflared.exe not found. Put it in Downloads, or run: winget install Cloudflare.cloudflared")
        return
    proc = await asyncio.create_subprocess_exec(
        exe, "tunnel", "--url", f"http://localhost:{PORT}",
        stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.STDOUT)
    async for line in proc.stdout:
        m = re.search(rb"https://[a-z0-9-]+\.trycloudflare\.com", line)
        if m:
            url = m.group(0).decode()
            print("\n  ==============================================")
            print(f"  HTTPS link for the Quest:  {url}")
            print("  ==============================================\n")


def lan_ips():
    ips = set()
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ips.add(s.getsockname()[0])
        s.close()
    except OSError:
        pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ips.add(info[4][0])
    except OSError:
        pass
    return sorted(i for i in ips if not i.startswith("127.") and not i.startswith("169.254."))


async def main():
    await ensure_three()
    app = web.Application()
    app.router.add_get("/", index)
    app.router.add_get("/ws", ws_page)
    app.router.add_get("/vendor/three.module.min.js", three_js)
    app.router.add_get("/strap", strap)
    app.router.add_get("/{tail:.*}", index)   # any other address (e.g. /test, /sim) shows the page too
    runner = web.AppRunner(app)
    await runner.setup()
    await web.TCPSite(runner, "0.0.0.0", PORT).start()

    print("\n  PULSE / SPACE — VR server (keep this window open)")
    print(f"  Strap (open in Edge on this PC):  http://localhost:{PORT}/strap")
    print(f"  Preview on this PC:               http://localhost:{PORT}")
    for ip in lan_ips():
        print(f"  On the Quest:      http://{ip}:{PORT}")
        print(f"  Quick test, no strap: http://{ip}:{PORT}/test")
    print("  Sessions are saved in:", SESS_DIR, "\n")

    tasks = [bridge_loop()]
    if "--tunnel" in sys.argv:
        tasks.append(tunnel())
    await asyncio.gather(*tasks)


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("Stopped.")
