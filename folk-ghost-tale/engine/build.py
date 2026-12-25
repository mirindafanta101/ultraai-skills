"""story.json -> build.json (timings, lip sync) + mix.wav + subtitles.srt.   python build.py story.json [out_dir]
Voices come only from UltraAI Video Studio: env ULTRAAI_TTS = JSON argv prefix of the app's voice tool (see CONTRACT.md 1).
Aspect: env ULTRAAI_ASPECT > story.json "aspect" > the style's native size (CONTRACT.md 2)."""
import hashlib, json, math, os, re, subprocess, sys, time, wave
from pathlib import Path
import numpy as np
SR, FPS = 48000, 30
ROOT = Path(__file__).resolve().parent.parent
CACHE = Path(os.environ.get("CUTOUT_CACHE") or ROOT / ".cache" / "tts").resolve()
STYLE = json.loads((ROOT / "engine/style.json").read_text(encoding="utf8"))
# UltraAI: the user's settings the build keeps whatever story.json says (ULTRAAI_OPTIONS = a JSON file): subtitles, music, sfx, narrator
def app_options():
    p = os.environ.get("ULTRAAI_OPTIONS")
    if not p: return {}
    try: return json.loads(Path(p).read_text(encoding="utf8"))
    except Exception as e: raise SystemExit(f"ULTRAAI_OPTIONS could not be read: {e}")
APP = app_options()
MUSIC_GAIN = {"low": .55, "mid": 1., "high": 1.6}
def apply_app(st, default_mood, moods):
    mo = APP.get("music") or {}
    if mo.get("on") is False: st["mood"] = "none"
    elif mo.get("mood"): st["mood"] = mo["mood"] if mo["mood"] in moods else {"eerie": "tense", "pulse": "tense"}.get(mo["mood"], default_mood)
    elif mo.get("on") and st.get("mood") == "none": st["mood"] = default_mood
    if mo.get("volume") in MUSIC_GAIN: st["music_gain"] = MUSIC_GAIN[mo["volume"]]
    if (APP.get("narrator") or {}).get("on") is False:
        bad = [l["text"] for sh in st["shots"] for l in sh.get("lines", []) if not l.get("who")]
        if bad: raise SystemExit(f"the user turned the narrator off: give every line a speaker (\"who\"); {len(bad)} line(s) have none, e.g. {bad[0][:60]}")
sfx_on = lambda: (APP.get("sfx") or {}).get("on") is not False
plain = lambda s: re.sub(r"[*~]", "", s)   # *gold* ~red~ marks are for the picture only
spoken = lambda l: l.get("say") or plain(l["text"])
# Frame sizes per aspect (before the story's "scale"). The native one is style.json "size".
SIZES = {"16:9": [1280, 720], "9:16": [720, 1280], "1:1": [960, 960], "4:5": [864, 1080]}
NO_TTS = "Voices come from UltraAI Video Studio (Gemini). Run this skill from the app."

def ffdec(p, af=None):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), *(["-af", af] if af else []), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()

def tts_key(text, v):
    """Cache file of one line: sha1 of '<voice dict as JSON, sorted keys>|<spoken text>', first 20 hex digits, .wav."""
    key = json.dumps(v, sort_keys=True, ensure_ascii=False) + "|" + text
    return CACHE / (hashlib.sha1(key.encode("utf8")).hexdigest()[:20] + ".wav")

def tts_cmd():
    """argv prefix of the app's voice tool from ULTRAAI_TTS. Unset or malformed: stop. There is no other voice source."""
    raw = os.environ.get("ULTRAAI_TTS", "").strip()
    if not raw: raise SystemExit(NO_TTS)
    try: cmd = json.loads(raw)
    except ValueError: cmd = None
    if not (isinstance(cmd, list) and cmd and all(isinstance(a, str) and a for a in cmd)): raise SystemExit("ULTRAAI_TTS must be a JSON array of strings (the voice tool's argv). " + NO_TTS)
    return cmd

def tts_all(jobs, out):
    """Write <out>/tts-jobs.json with the lines not cached yet, run the app's voice tool once (no shell), check every file."""
    cmd = tts_cmd(); CACHE.mkdir(parents=True, exist_ok=True); todo = {}
    for t, v, who in jobs:
        f = tts_key(t, v)
        if not (f.exists() and f.stat().st_size) and str(f) not in todo: todo[str(f)] = {"text": t, "voice": v, "who": who, "file": str(f)}
    if not todo: return
    jf = out / "tts-jobs.json"; jf.write_text(json.dumps({"jobs": list(todo.values())}, ensure_ascii=False, indent=1), encoding="utf8")
    t0 = time.time(); r = subprocess.run([*cmd, str(jf)], shell=False, capture_output=True, text=True, encoding="utf8", errors="replace")
    if r.stdout.strip(): print("  " + r.stdout.strip(), flush=True)
    missing = [j["text"] for j in todo.values() if not (Path(j["file"]).exists() and Path(j["file"]).stat().st_size)]
    if r.returncode or missing:
        raise SystemExit(f"voice tool failed (exit {r.returncode}): {(r.stderr or '').strip()[-1500:]}" + ("\nno voice for:\n - " + "\n - ".join(missing) if missing else ""))
    print(f"  {len(todo)} voices in {time.time()-t0:.1f}s", flush=True)

def aspect_of(st):
    """ULTRAAI_ASPECT > story.json "aspect" > native. Returns (aspect, frame size, native size)."""
    native = STYLE["size"]; nat = next((k for k, s in SIZES.items() if s == native), f"{native[0]}:{native[1]}")
    a = (os.environ.get("ULTRAAI_ASPECT") or "").strip() or st.get("aspect") or nat
    if a == nat: return a, native, native
    if a not in SIZES: raise SystemExit(f"unknown aspect '{a}' (use one of {', '.join(SIZES)})")
    return a, SIZES[a], native

def place_src(src_dir, sid, s):
    """A story's own place: sets.<id>.code = 'places/<id>.js' next to story.json. Returns the painter source text."""
    p = (src_dir / s["code"]).resolve()
    if not p.is_relative_to(src_dir.resolve()) or p.suffix != ".js": raise SystemExit(f"set '{sid}': code must be a .js file inside the story folder: {s['code']}")
    if not p.exists(): raise SystemExit(f"set '{sid}': place file not found: {p}")
    return p.read_text(encoding="utf8")

def line_voice(ln, cast, nar):
    who = ln.get("who")
    if who and who not in cast: raise SystemExit(f"line '{ln['text']}': unknown character '{who}'")
    return {**(cast[who].get("voice", {}) if who else nar.get("voice", {})), **ln.get("voice", {})}

def trim(x, th=.004):
    """Takes away the silence around a voice, never sound: a soft last syllable (down to -48 dB) and 60 ms after it stay."""
    k = np.flatnonzero(np.abs(x) > th)
    if not len(k): return x
    x = x[max(0, k[0] - 480): k[-1] + 2880].copy(); n = min(480, len(x)); x[-n:] *= np.linspace(1, 0, n)
    return x

def lip(x):
    h = SR // FPS; n = math.ceil(len(x) / h); r = np.array([np.sqrt(np.mean(x[i*h:(i+1)*h] ** 2) + 1e-12) for i in range(n)])
    v = np.clip(r / (np.percentile(r, 92) + 1e-9), 0, 1); v[v < .1] = 0; o = 0; out = []
    for a in v:
        o = a if a > o else o * .4 + a * .6
        out.append(round(float(o) ** .8, 2))
    return out

# ---- original procedural sounds
def env(n, a, d): t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a) / d)
def noise(n, lo, hi, seed=1):
    f = np.fft.rfft(np.random.default_rng(seed).standard_normal(n)); q = np.fft.rfftfreq(n, 1 / SR); f[(q < lo) | (q > hi)] = 0
    x = np.fft.irfft(f, n); return x / (np.abs(x).max() + 1e-9)
def sweep(a, b, n): f = a * (b / a) ** (np.arange(n) / n); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def sfx(name):
    s = lambda d: int(d * SR); t = lambda d: np.arange(s(d)) / SR
    if name == "pop": return sweep(320, 1050, s(.1)) * env(s(.1), .003, .03) * .8
    if name == "ding": return sum(np.sin(2 * np.pi * f * t(1.1)) * a for f, a in ((1568, .6), (3136, .25), (4704, .1))) * env(s(1.1), .002, .28)
    if name == "whoosh": n = s(.36); return noise(n, 300, 4200) * np.sin(np.pi * np.arange(n) / n) ** 2 * .9
    if name == "boom": n = s(1.); return np.sin(2 * np.pi * np.cumsum(38 + 85 * np.exp(-t(1.) * 11)) / SR) * env(n, .002, .28) + noise(n, 40, 900) * env(n, .001, .05) * .4
    if name == "hit": n = s(.3); return noise(n, 80, 2600, 3) * env(n, .001, .035) + sweep(190, 50, n) * env(n, .001, .08)
    if name == "sparkle": n = s(.9); r = np.random.default_rng(4); x = np.zeros(n); [np.add.at(x, np.arange(o, n), np.sin(2 * np.pi * f * np.arange(n - o) / SR) * env(n - o, .001, .09) * .22) for o, f in ((int(r.uniform(0, .5) * SR), r.uniform(2400, 5200)) for _ in range(8))]; return x
    if name == "knock":
        n = s(.75); x = np.zeros(n)
        for o in (0, .2, .4): k = s(.16); a = int(o * SR); x[a:a+k] += (sweep(240, 120, k) * env(k, .001, .03) + noise(k, 150, 1500, 9) * env(k, .001, .012) * .8)
        return x
    if name == "step": n = s(.11); return noise(n, 90, 1300, 5) * env(n, .001, .022) * .7
    if name == "keys": n = s(.4); x = np.zeros(n); [np.add.at(x, np.arange(o, n), np.sin(2 * np.pi * f * np.arange(n - o) / SR) * env(n - o, .001, .03) * .3) for o, f in ((0, 4100), (2600, 5200), (5600, 4600), (9000, 5900))]; return x
    if name == "tick": n = s(.06); return noise(n, 1800, 7000, 8) * env(n, .0005, .006) + sweep(2100, 1500, n) * env(n, .0005, .01) * .5
    if name == "buzz": n = s(.8); q = t(.8); return np.sign(np.sin(2 * np.pi * 155 * q)) * .22 * ((q % .4) < .27) * np.minimum(1, q * 80)
    if name == "alarm": n = s(.7); q = t(.7); return np.sin(2 * np.pi * np.where((q * 6).astype(int) % 2, 880, 660) * q) * .35 * np.minimum(1, (.7 - q) * 12)
    if name == "skid": n = s(.9); q = t(.9); return (noise(n, 900, 2600, 11) * .7 + np.sin(2 * np.pi * np.cumsum(1150 - 500 * q) / SR) * .15) * np.minimum(1, q * 14) * np.exp(-q * 2.4)
    if name == "paper": n = s(.32); q = t(.32); return noise(n, 1500, 8000, 12) * (.4 + .6 * np.abs(np.sin(q * 60))) * np.sin(np.pi * q / .32) * .5
    if name == "bite": n = s(.16); return noise(n, 300, 3800, 13) * (env(n, .002, .02) + np.roll(env(n, .002, .02), s(.06)) * .7) * .8
    if name == "coin": n = s(.6); return sum(np.sin(2 * np.pi * f * t(.6)) * a for f, a in ((2637, .5), (3951, .4), (6100, .15))) * env(n, .001, .12) * .7
    if name == "cheer": n = s(1.5); q = t(1.5); return noise(n, 400, 2400, 14) * (.6 + .4 * np.sin(q * 31) * np.sin(q * 17)) * np.sin(np.pi * q / 1.5) ** .6 * .6
    if name == "cricket": n = s(1.8); q = t(1.8); return np.sin(2 * np.pi * 4300 * q) * (np.sin(2 * np.pi * 22 * q) > 0) * ((q % .9) < .4) * .12
    if name == "bell": return sum(np.sin(2 * np.pi * f * t(2.2)) * a for f, a in ((196, .5), (294, .3), (467, .25), (784, .1))) * env(s(2.2), .003, .6)
    if name == "ghost": n = s(1.1); q = t(1.1); return (np.sin(2 * np.pi * np.cumsum(300 + 60 * np.sin(q * 9)) / SR) * .4 + noise(n, 500, 1500, 6) * .4) * np.sin(np.pi * np.arange(n) / n) ** 2
    raise SystemExit(f"unknown sfx: {name} (pop ding whoosh boom hit sparkle step keys knock ghost tick buzz alarm skid paper bite coin cheer cricket bell)")
def music(sec, mood="tense", seed=3):
    bpm, prog = {"tense": (72, [57, 53, 50, 52]), "sad": (62, [57, 53, 48, 55]), "comic": (104, [60, 57, 53, 55]), "warm": (80, [60, 55, 57, 53]), "pulse": (120, [52, 52, 48, 50]), "rag": (126, [60, 57, 62, 55]), "eerie": (58, [50, 51, 46, 49])}[mood]
    n = int(sec * SR) + SR * 6; out = np.zeros(n); b = 60 / bpm; minor = mood in ("tense", "sad", "pulse", "eerie"); hz = lambda m: 440 * 2 ** ((m - 69) / 12); r = np.random.default_rng(seed)
    def add(at, x): i = int(at * SR); e = min(n, i + len(x)); out[i:e] += x[:max(0, e - i)] if i < n else 0
    for bar in range(int(sec / (4 * b)) + 1):
        root = prog[bar % 4]; ch = [0, 3 if root in (57, 50, 52, 49, 62) and minor else 4, 7]; T = bar * 4 * b; L = int(4 * b * SR * 1.12); q = np.arange(L) / SR; w = np.minimum(1, q / .7) * np.minimum(1, (L / SR - q) / .7)
        for c in ch: add(T, sum(np.sin(2 * np.pi * hz(root - 12 + c) * k * q) / k ** 1.6 for k in (1, 1.004, 2, 3)) * w * .07)
        add(T, np.sin(2 * np.pi * hz(root - 24) * q) * np.exp(-q * .9) * .26)
        for s in range(8):
            if r.random() < (.75 if s % 2 == 0 else .4): m = int(.7 * SR); z = np.arange(m) / SR; f = hz(root + 12 + ch[int(r.integers(3))]); add(T + s * b / 2, (np.sin(2 * np.pi * f * z) + .3 * np.sin(4 * np.pi * f * z)) * env(m, .004, .16) * .075)
        for s in (0, 2): add(T + s * b, sfx("boom")[:SR // 3] * (.34 if mood == "pulse" else .15))
        if mood == "pulse":
            for s in range(4): add(T + s * b, sfx("tick") * .16)
            add(T + .28, sfx("boom")[:SR // 3] * .2)
        if mood == "rag":
            for s in range(4):
                m = int(.2 * SR); z = np.arange(m) / SR
                for c in ([0] if s % 2 == 0 else ch): add(T + s * b, np.sin(2 * np.pi * hz(root - (24 if s % 2 == 0 else 0) + c) * z) * env(m, .003, .07) * (.3 if s % 2 == 0 else .12))
        if mood == "eerie" and bar % 2 == 0: add(T + b, sfx("bell") * .1)
    x = out[:int(sec * SR)]; return x / (np.abs(x).max() + 1e-9)

def main():
    src = Path(sys.argv[1]).resolve(); st = json.loads(src.read_text(encoding="utf8")); out = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else src.parent; out.mkdir(parents=True, exist_ok=True)
    apply_app(st, STYLE["mood"], ("tense", "sad", "comic", "warm", "pulse", "rag", "eerie"))
    cast = st.get("cast", {}); nar = st.get("narrator", {"voice": {"sex": "m"}})
    for i, (k, c) in enumerate(cast.items()): c.setdefault("seed", i + 1); c.setdefault("name", k)
    aspect, size, native = aspect_of(st)
    tts_all([(spoken(l), line_voice(l, cast, nar), l.get("who")) for sh in st["shots"] for l in sh.get("lines", [])], out)
    t = 0.; lines = []; shots = []; fx = []; keep = {}; hud = None
    for si, sh in enumerate(st["shots"]):
        sh = dict(sh); sh["t0"] = t; sh.setdefault("scene", shots[-1]["scene"] if shots else None); hud = sh.setdefault("hud", hud)
        # cast entries inherit from the last time the character was seen on this set
        new = {}
        for cid, s in sh.get("cast", {}).items():
            if cid not in cast: raise SystemExit(f"shot {si+1}: unknown character '{cid}'")
            new[cid] = {**STYLE["cast"], **keep.get((sh.get("place", sh["scene"]), cid), {}), **s}
            keep[(sh.get("place", sh["scene"]), cid)] = {k: v for k, v in new[cid].items() if k in STYLE["keep"]}
        sh["cast"] = new; cur = max(t + sh.get("lead", .12), lines[-1]["t0"] + lines[-1]["len"] + .12 if lines else 0)
        for ln in sh.get("lines", []):
            who = ln.get("who"); v = line_voice(ln, cast, nar)
            f = tts_key(spoken(ln), v); a = v.get("fx"); x = trim(ffdec(f, a)); start = max(t + ln["at"], lines[-1]["t0"] + lines[-1]["len"] + .06 if lines else 0) if "at" in ln else cur  # never over the line before
            if "until" in ln:  # fit the voice to a fixed window
                r = min(1.25, max(.72, len(x) / SR / max(.05, t + ln["until"] - start - .06)))  # a little faster at most: the shot waits for the voice
                if abs(r - 1) > .02: x = trim(ffdec(f, (a + "," if a else "") + f"atempo={r:.4f}"))
                ln["_r"] = round(r, 2)
            x = x / (np.sqrt(np.mean(x[np.abs(x) > .02] ** 2)) + 1e-9) * .16 * v.get("gain", 1); d = len(x) / SR
            lines.append({"who": who, "text": ln["text"], "t0": round(start, 4), "len": d, "s0": round(start - .04, 3), "until": t + ln["until"] if "until" in ln else None, "lip": lip(x) if who and not ln.get("thought") else None, "thought": bool(ln.get("thought")), "_x": x})
            print(f"  {start:6.2f}s {d:4.2f}s x{ln.get('_r', 1)} {who or '-'}: {ln['text']}"); cur = start + d + ln.get("gap", .16)
        # a shot is never shorter than its voices: a fixed "dur" is the least it lasts
        need = max([l["t0"] + l["len"] for l in lines[len(lines) - len(sh.get("lines", [])):]] + [t]) - t + max(.1, sh.get("tail", .1)) if sh.get("lines") else 0
        if "dur" in sh and sh["dur"] < need: print(f"  shot {si+1}: dur {sh['dur']} -> {need:.2f}, as long as its voices")
        sh["dur"] = round(max(sh["dur"], need), 3) if "dur" in sh else round(max(cur - t + sh.get("tail", .1), sh.get("min", 1.)), 3)
        for l in sum((sh.get(k, []) for k in STYLE["pops"]), []):
            l.setdefault("at", .4)
            if l["at"] >= 0 and l.get("sfx", "pop"): fx.append((t + l["at"], l.get("sfx", "pop"), .3))
        for s in sh.get("sfx", []): fx.append((t + s[1], s[0], s[2] if len(s) > 2 else .4))
        for k in sh.get("keys", []):
            if "to" in k: fx += [(t + k["at"] + j * .32, "step", .25) for j in range(int(k.get("dur", 1) / .32))]
        shots.append(sh); t = round(t + sh["dur"], 4)
    for a, b in zip(lines, lines[1:] + [None]):  # a subtitle goes when its line is spoken, and never leaves its own shot
        sh = next(s for s in reversed(shots) if a["t0"] >= s["t0"] - 1e-6); cut = sh["t0"] + sh["dur"]
        a["s0"] = round(max(a["s0"], sh["t0"]), 3); e = a["t0"] + a["len"] + .1
        if b and b["t0"] < cut - 1e-6 and b["s0"] - e < .15: e = b["s0"]  # the next line of the same shot follows at once: no blink between them
        a["s1"] = round(min(e, cut - .001), 3)
    late = [l["text"] for l in lines if l["t0"] + l["len"] > t + .001]
    if late: raise SystemExit(f"the clip ends before a voice does: {late[0][:60]}")
    n = int(t * SR); vo = np.zeros(n); se = np.zeros(n)
    def put(buf, at, x, g=1.): i = max(0, int(at * SR)); e = min(n, i + len(x)); buf[i:e] += x[:max(0, e - i)] * g
    for l in lines: put(vo, l["t0"], l.pop("_x"))
    for at, nm, g in (fx if sfx_on() else []): put(se, at, sfx(nm), g * .55)
    mu = music(t, st.get("mood", STYLE["mood"])) if st.get("mood", STYLE["mood"]) != "none" else np.zeros(n); mu = np.resize(mu, n); k = int(.3 * SR); c = np.cumsum(np.concatenate([np.zeros(k), np.abs(vo), np.zeros(k)])); ev = (c[k:] - c[:-k])[k // 2: k // 2 + n] / k
    mu = mu * (1 - .55 * np.clip(ev / .05, 0, 1)) * .22 * st.get("music_gain", 1); f = min(n, SR); mu[-f:] *= np.linspace(1, 0, f)
    raw = out / "mix_raw.wav"; m = vo + se + mu; m = m / max(1, np.abs(m).max() / .97)
    with wave.open(str(raw), "wb") as w: w.setparams((1, 2, SR, 0, "NONE", "")); w.writeframes((m * 32767).astype("<i2").tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af", "loudnorm=I=-15:TP=-1.5:LRA=11", "-ar", str(SR), "-ac", "2", str(out / "mix.wav")], check=True); raw.unlink()
    ts = lambda s: f"{int(s//3600):02}:{int(s//60%60):02}:{int(s%60):02},{int(s%1*1000):03}"
    (out / "subtitles.srt").write_text("\n".join(f"{i}\n{ts(max(0,l['s0']))} --> {ts(l['s1'])}\n{plain(l['text'])}\n" for i, l in enumerate(lines, 1)), encoding="utf8")
    sets = {k: ({**v, "image": "/ep/" + str(v["image"])} if "image" in v else v) for k, v in st.get("sets", {}).items()}
    for k, v in sets.items():   # story's own places: the painter source travels inside build.json
        if v.get("code"): v["src"] = place_src(src.parent, k, v)
    # size = the frame drawn for the chosen aspect; native = the world the sets are painted in
    (out / "build.json").write_text(json.dumps({"fps": FPS, "size": size, "native": native, "aspect": aspect, "brand": st.get("brand"), "scale": st.get("scale", 1.5), "duration": t, "cast": cast, "shots": shots, "lines": lines, "sets": sets, "title": st.get("title", ""), "opts": st.get("opts", {}), "app": APP}, ensure_ascii=False), encoding="utf8")
    print(f"built {t:.2f}s, {len(shots)} shots, {len(lines)} lines")
if __name__ == "__main__": sys.stdout.reconfigure(encoding="utf8"); main()
