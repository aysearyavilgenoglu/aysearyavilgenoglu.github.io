# PULSE / SPACE — VR version (Meta Quest 3)

*Final version, 16 December 2026*

The final presentation takes place in an open lobby, and projection is not possible there. So the room moved into a headset. The visitor wears a COOSPO H6 chest strap and puts on a Meta Quest 3. Inside the headset they are in a dark room that reacts to their heartbeat.

**Online demo:** [`./`](./) runs on a simulated heart. Open it in the Quest browser and press *Enter VR*, or press *Preview on this screen* on a laptop.

## The experience (~3 min)

| phase | time | what happens |
|---|---|---|
| arrive | 30 s | darkness, one light pulsing with your own heartbeat, your heartbeat as sound; personal baseline is measured |
| rise | 65 s | the geodesic room closes in, particles stream toward you, a drone rises, spatial whooshes pass your head |
| peak | 20 s | shards orbit your head |
| release | 70 s | breathing guide (4 s in, 6 s out), the room opens, colours cool |
| mirror | — | your heart-rate curve: arrival, peak, after breathing |

**False heart-rate feedback.** The heartbeat you hear is your own, played 18–22 % faster while the room closes in and 12 % slower while you breathe (after Valins, 1966). `?fb=0` turns this off.

**Five visuals**, switched inside VR: Room (new) · Flow · Pulse · Bloom · Thermal. The four original visuals were rebuilt in 3D around the visitor. Their flat versions can also be shown on a curved virtual projection screen.

**Speed follows the heart.** After the presentation the link between heart rate and motion was rebuilt. Speed is now exponential around the visitor's own rhythm (the reference follows the pulse down as they settle, so a new rise is still felt): about 0.3× when calm, 1× at baseline, 3.5× when excited, and every beat adds a short push. `?gain=` sets the strength, `?range=` sets how many bpm count as excited (default 10). The speed is saved in the session CSV as `motion_speed`.

## Controls in VR

A/X next visual · B/Y previous · thumbstick ↑↓ speed · thumbstick click pause · right grip heart panel · left grip inside/screen view · trigger start / reset

## Live setup (with the chest strap)

```
H6 strap → Edge on the PC (Web Bluetooth, local/pulse_strap.html)
         → local/pulse_vr_server.py (aiohttp, http://<PC-IP>:8080)
         → Quest 3 browser (WebXR)
```

1. Put the files in `local/` into one folder on the PC (`pip install aiohttp`), then run `start_pulse_vr.bat`.
2. In Edge, open `localhost:8080/strap` and connect the strap.
3. In the Quest browser, open `chrome://flags` → *Insecure origins treated as secure* → add `http://<PC-IP>:8080` → Relaunch.
4. Open `http://<PC-IP>:8080` on the Quest and press Enter VR.

Every session is saved as a CSV (`pulse_sessions/`).

## Problems so far

- **Bluetooth on Windows:** Smart App Control blocked the Python Bluetooth library (bleak/winrt) used by the TouchDesigner bridge. Fix: the strap is now read in Edge with Web Bluetooth, and the data is relayed through the local server.
- **WebXR needs a secure page.** A page served from the PC over plain http only works on the Quest after the browser flag is set. The Quest browser also tried to upgrade the address to https.
- **Network:** the PC and the Quest must be on the same Wi-Fi, and university networks may block devices from seeing each other. Plan: use a phone hotspot.
- **The chest strap needs skin contact.** Swapping it between visitors in a lobby is slow. The page now renews its connection when no heartbeat arrives for 6 seconds.
