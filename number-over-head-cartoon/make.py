"""Skill Forge kit. One command: story.json -> final.mp4 + subtitles.srt + sheet.png + result.json.
  python make.py story.json              voices, picture, sound, checks
  python make.py story.json --preview    only sheet.png (one still per shot), no MP4
     --times 1.2,3.5                     with --preview: these moments (seconds) instead of one still per shot
  --out DIR                              where the results go (default: next to story.json)
  python make.py --check                 does this computer have what is needed
result.json: ok, mp4, subtitles, sheet, duration, loudness, problems, error
Exit code: 0 made and checked, 2 made but the check found problems, 1 not made.
Environment, set by the app that runs the skill: ULTRAAI_TTS (voice command, JSON array), ULTRAAI_ASPECT, ULTRAAI_OPTIONS (JSON file),
ULTRAAI_NODE, ULTRAAI_RENDER_JOBS, ULTRAAI_RENDER_LOCK, CUTOUT_VENV, CUTOUT_CACHE. CHROME names another browser."""
import json, os, re, shutil, subprocess, sys, venv
from pathlib import Path

HERE = Path(__file__).resolve().parent
ENGINE = HERE / "engine"
VENV = Path(os.environ.get("CUTOUT_VENV") or HERE / ".venv")
PY = VENV / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
NODE = os.environ.get("ULTRAAI_NODE") or "node"
ENV = {**os.environ, "PYTHONUTF8": "1", "PYTHONDONTWRITEBYTECODE": "1", "ELECTRON_RUN_AS_NODE": "1"}  # the app's node may be its own Electron program
CELL = {"9:16": (270, 480, 7), "4:5": (384, 480, 5), "1:1": (360, 360, 5), "16:9": (480, 270, 4)}


class Stop(Exception):
    pass


def run(name, cmd, show=False):
    """Runs one step. What a step prints to stderr when it fails is the reason that goes into result.json."""
    r = subprocess.run([str(c) for c in cmd], env=ENV, stdout=None if show else subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8", errors="replace")
    if r.returncode: raise Stop((r.stderr.strip() or f"{name} stopped with exit code {r.returncode}")[-1500:])
    return r


def check():
    ok = True
    def say(name, good, note=""):
        nonlocal ok
        ok = ok and bool(good); print(("OK       " if good else "MISSING  ") + name + (f"  {note}" if note else ""))
    say("Python 3.10 or newer", sys.version_info >= (3, 10), sys.version.split()[0])
    try: v = subprocess.run([NODE, "-v"], capture_output=True, text=True, env=ENV).stdout.strip()
    except OSError: v = ""
    say("Node 22 or newer", v.startswith("v") and int(v[1:].split(".")[0]) >= 22, v)
    for t in ("ffmpeg", "ffprobe"): say(t, shutil.which(t))
    try: b = subprocess.run([NODE, str(ENGINE / "render.mjs"), "--browser"], capture_output=True, text=True, encoding="utf-8", env=ENV).stdout.strip()
    except OSError: b = ""
    say("Chrome or Edge", b, b or "or set CHROME to its path")
    print("Voices   " + ("ULTRAAI_TTS is set" if os.environ.get("ULTRAAI_TTS") else "ULTRAAI_TTS is not set: only voices that are already in the cache can be used"))
    return ok


def sheet(files, out, aspect):
    w, h, cols = CELL[aspect]
    cmd = ["ffmpeg", "-v", "error", "-y"]
    for f in files: cmd += ["-i", f]
    graph = "".join(f"[{i}]scale={w}:{h},setsar=1[s{i}];" for i in range(len(files)))
    if len(files) > 1:
        spots = "|".join(f"{i % cols * w}_{i // cols * h}" for i in range(len(files)))
        graph += "".join(f"[s{i}]" for i in range(len(files))) + f"xstack=inputs={len(files)}:layout={spots}:fill=black"
    else: graph += "[s0]null"
    run("ffmpeg", [*cmd, "-filter_complex", graph, "-frames:v", "1", out])


def problems(b, mp4):
    """Checks the finished file. Returns (problems, duration, loudness)."""
    out = []
    streams = json.loads(run("ffprobe", ["ffprobe", "-v", "error", "-show_streams", "-of", "json", mp4]).stdout)["streams"]
    v = next(s for s in streams if s["codec_type"] == "video"); a = next((s for s in streams if s["codec_type"] == "audio"), None)
    log = run("ffmpeg", ["ffmpeg", "-hide_banner", "-i", mp4, "-vf", "blackdetect=d=0.4:pix_th=0.04,freezedetect=n=-62dB:d=2", "-af", "ebur128", "-f", "null", "-"]).stderr
    long, loud = float(v["duration"]), re.findall(r"I:\s+(-?[\d.]+) LUFS", log)
    if [v["width"], v["height"]] != b["size"]: out.append(f"the picture is {v['width']}x{v['height']}, not {b['size'][0]}x{b['size'][1]}")
    if abs(long - b["duration"]) > .15: out.append(f"the video lasts {long:.2f} s, the story {b['duration']:.2f} s")
    if not a: out.append("there is no sound")
    elif abs(float(a["duration"]) - long) > .15: out.append("sound and picture do not have the same length")
    if t := re.findall(r"black_start:([\d.]+)", log): out.append("black picture at " + ", ".join(t) + " s")
    if t := re.findall(r"freeze_start: ([\d.]+)", log): out.append("the picture stands still at " + ", ".join(t) + " s")
    if loud and not -18 < float(loud[-1]) < -12: out.append(f"loudness is {loud[-1]} LUFS, it should be about -15")
    before = None
    for s in b["shots"]:
        for l in s["lines"]:
            if l["end"] > s["end"] + .002: out.append(f"{s['id']}: the shot ends before its voice: {l['text']}")
            if before and l["start"] < before["end"] - .25: out.append(f"{s['id']}: two voices at the same time: {l['text']}")
            if any(c["start"] < s["start"] - .002 or c["end"] > s["end"] + .002 for c in l["captions"]): out.append(f"{s['id']}: a subtitle leaves its shot: {l['text']}")
            if l["who"] and max(l["env"], default=0) < .3: out.append(f"{s['id']}: the mouth hardly moves: {l['text']}")
            before = l
    return out, round(long, 3), float(loud[-1]) if loud else None


def make(src, out, preview, times, save):
    if not PY.exists():
        print("[make] preparing Python ..."); venv.create(VENV, with_pip=True)
        run("pip", [PY, "-m", "pip", "install", "-q", "--disable-pip-version-check", "-r", HERE / "requirements.txt"])
    run("build", [PY, ENGINE / "build.py", src, out], show=True)
    b = json.loads((out / "build.json").read_text("utf-8")); fps, last = b["fps"], round(b["duration"] * b["fps"]) - 1
    frames = [min(last, max(0, round(t * fps))) for t in times] or [min(last, int((s["start"] + s["dur"] * .8) * fps)) for s in b["shots"]]
    stills = out / "stills"; stills.mkdir(exist_ok=True)
    for f in stills.glob("f*.png"): f.unlink()
    files = [stills / f"f{n:05}.png" for n in frames]
    render = [NODE, ENGINE / "render.mjs", out / "build.json"]
    if preview:
        run("render", [*render, stills, "--assets", src.parent, "--frames", ",".join(map(str, frames))], show=True)
        sheet(files, out / "sheet.png", b["aspect"])
        save(ok=True, subtitles=str(out / "subtitles.srt"), sheet=str(out / "sheet.png"), duration=b["duration"])
        print(f"[make] look at {out / 'sheet.png'}  (seconds: {', '.join(f'{n / fps:.2f}' for n in frames)})")
        return
    mp4 = out / "final.mp4"
    run("render", [*render, mp4, "--assets", src.parent, "--audio", out / "mix.wav", "--jobs", max(1, min(3, (os.cpu_count() or 2) // 2))], show=True)
    for n, f in zip(frames, files): run("ffmpeg", ["ffmpeg", "-v", "error", "-y", "-ss", f"{n / fps:.4f}", "-i", mp4, "-frames:v", "1", f])
    sheet(files, out / "sheet.png", b["aspect"])
    bad, long, loud = problems(b, mp4)
    save(ok=not bad, mp4=str(mp4), subtitles=str(out / "subtitles.srt"), sheet=str(out / "sheet.png"), duration=long, loudness=loud, problems=bad)
    print(f"[make] {mp4}\n[make] {long:.1f} s, {b['size'][0]}x{b['size'][1]}, {loud} LUFS\n[make] check: " + ("passed" if not bad else "PROBLEMS\n - " + "\n - ".join(bad)) + f"\n[make] look at {out / 'sheet.png'}")


def main():
    for s in (sys.stdout, sys.stderr): s.reconfigure(encoding="utf-8", line_buffering=True)
    args = sys.argv[1:]
    if "--check" in args: sys.exit(0 if check() else 1)
    def value(name):
        if name not in args: return None
        i = args.index(name)
        if i + 1 >= len(args): sys.exit(f"{name} needs a value")
        args.pop(i); return args.pop(i)
    out, times = value("--out"), value("--times")
    preview = "--preview" in args
    if preview: args.remove("--preview")
    if len(args) != 1 or args[0].startswith("-"): print(__doc__); sys.exit(1)
    src = Path(args[0]).resolve(); out = Path(out).resolve() if out else src.parent
    res = {"ok": False, "mp4": None, "subtitles": None, "sheet": None, "duration": None, "loudness": None, "problems": [], "error": None}
    def save(**k):
        res.update(k); out.mkdir(parents=True, exist_ok=True); (out / "result.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), "utf-8")
    try:
        if not src.is_file(): raise Stop(f"{src} was not found")
        save(); make(src, out, preview, [float(t) for t in (times or "").split(",") if t.strip()], save)
    except Exception as e:
        save(ok=False, mp4=None, error=str(e) if isinstance(e, Stop) else repr(e)); print("[make] ERROR " + res["error"], file=sys.stderr); sys.exit(1)
    sys.exit(2 if res["problems"] else 0)


if __name__ == "__main__":
    main()
