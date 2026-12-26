"""One command: story.json -> final.mp4 + subtitles.srt + qa.
  python make.py story.json            full build, render, QA
  python make.py story.json --preview  one still per shot only (sheet.png), no MP4
  --out DIR   put every result in DIR (default: next to story.json)
  python make.py --check   test that this machine has what is needed
Writes result.json: {ok, mp4, subtitles, sheet, duration, loudness, problems, error}.
Exit code: 0 made and QA passed, 2 made but QA found problems, 1 not made.
Environment: ULTRAAI_TTS (the app's voice tool, required), ULTRAAI_ASPECT (16:9 9:16 1:1 4:5), ULTRAAI_NODE (node binary),
  CHROME (browser path), CHROME_ARGS (extra browser flags), CUTOUT_CACHE (voice cache), CUTOUT_VENV (venv folder).
First run creates .venv next to this file and installs requirements.txt."""
import json, os, re, shutil, subprocess, sys, venv
from pathlib import Path
HERE = Path(__file__).resolve().parent; VE = Path(os.environ.get("CUTOUT_VENV") or HERE / ".venv"); PY = VE / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
NODE = os.environ.get("ULTRAAI_NODE") or "node"
TILE = {"16:9": (480, 270, 4), "9:16": (270, 480, 6), "1:1": (360, 360, 5), "4:5": (288, 360, 5)}
THINGS = "CHECK THE THINGS in sheet.png, shot by shot, against continuity.md: what was given, taken or moved is gone from where it was"
def run(*a, **k): return subprocess.run([str(x) for x in a], check=True, **k)
def sheet(files, out, aspect="16:9"):
    n = len(files); tw, th, cols = TILE.get(aspect, TILE["16:9"]); a = [v for f in files for v in ("-i", f)]
    lay = "|".join(f"{i % cols * tw}_{i // cols * th}" for i in range(n)); f = "".join(f"[{i}]scale={tw}:{th},setsar=1[a{i}];" for i in range(n)) + "".join(f"[a{i}]" for i in range(n))
    run("ffmpeg", "-v", "error", "-y", *a, "-filter_complex", f + (f"xstack=inputs={n}:layout={lay}:fill=black" if n > 1 else "null"), "-frames:v", "1", out)
def check():
    ok = True
    def say(name, good, note=""): nonlocal ok; ok &= bool(good); print(("OK    " if good else "MISSING ") + name, note)
    say("Python 3.10+", sys.version_info >= (3, 10), sys.version.split()[0])
    nv = subprocess.run([NODE, "-v"], capture_output=True, text=True).stdout.strip() if (shutil.which(NODE) or Path(NODE).exists()) else ""
    say("Node 22+", nv and int(nv[1:].split(".")[0]) >= 22, nv)
    for t in ("ffmpeg", "ffprobe"): say(t, shutil.which(t))
    src = (HERE / "engine/render.mjs").read_text(encoding="utf8"); paths = [os.environ.get("CHROME")] + re.findall(r"'((?:C:|/usr/bin|/Applications)[^']+)'", src)
    c = next((p for p in paths if p and Path(p).exists()), None); say("Chrome or Edge", c, c or "set CHROME=<path>")
    say("ULTRAAI_TTS (voices from the app)", os.environ.get("ULTRAAI_TTS"), "" if os.environ.get("ULTRAAI_TTS") else "run from UltraAI Video Studio"); return ok
def main():
    sys.stdout.reconfigure(encoding="utf8"); os.environ["PYTHONUTF8"] = "1"
    if "--check" in sys.argv: sys.exit(0 if check() else 1)
    if len(sys.argv) < 2 or sys.argv[1].startswith("--"): print(__doc__); sys.exit(1)
    src = Path(sys.argv[1]).resolve(); out = Path(sys.argv[sys.argv.index("--out") + 1]).resolve() if "--out" in sys.argv else src.parent; out.mkdir(parents=True, exist_ok=True)
    res = {"ok": False, "mp4": None, "subtitles": None, "sheet": None, "duration": None, "loudness": None, "problems": [], "error": None}
    save = lambda **k: (res.update(k), (out / "result.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf8"))
    try: make(src, out, save)
    except subprocess.CalledProcessError as e: save(error=f"step failed ({e.returncode}): {Path(e.cmd[0]).stem} {Path(e.cmd[1]).name}"); print("ERROR", res["error"]); sys.exit(1)
    except Exception as e: save(error=repr(e)); print("ERROR", res["error"]); sys.exit(1)
    sys.exit(2 if res["problems"] else 0)
def make(src, out, save):
    if out != src.parent:
        for s in json.loads(src.read_text(encoding="utf8")).get("sets", {}).values():
            for k in ("image", "code"):
                if s.get(k): (out / s[k]).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(src.parent / s[k], out / s[k])
    if not PY.exists(): print("setting up .venv ..."); venv.create(VE, with_pip=True); run(PY, "-m", "pip", "install", "-q", "--disable-pip-version-check", "-r", HERE / "requirements.txt")
    run(PY, HERE / "engine/build.py", src, out); b = json.loads((out / "build.json").read_text(encoding="utf8")); fps = b["fps"]; asp = b.get("aspect", "16:9")
    st = out / "stills"; st.mkdir(exist_ok=True)
    for old in st.glob("f*.png"): old.unlink()
    fr = [int((s["t0"] + s["dur"] * .8) * fps) for s in b["shots"]]; stills = lambda: [st / f"f{f:05}.png" for f in fr]
    still = lambda: run(NODE, HERE / "engine/render.mjs", out / "build.json", st, "--frames", ",".join(map(str, fr)))
    if "--preview" in sys.argv: still(); sheet(stills(), out / "sheet.png", asp); save(ok=True, sheet=str(out / "sheet.png"), subtitles=str(out / "subtitles.srt"), duration=b["duration"]); print("LOOK AT", out / "sheet.png"); print(THINGS); return
    mp4 = out / "final.mp4"; run(NODE, HERE / "engine/render.mjs", out / "build.json", mp4, "--audio", out / "mix.wav", "--jobs", max(1, min(3, (os.cpu_count() or 2) // 2)))
    for f, p in zip(fr, stills()): run("ffmpeg", "-v", "error", "-y", "-ss", f / fps, "-i", mp4, "-frames:v", "1", p)
    sheet(stills(), out / "sheet.png", asp)
    # QA on the delivered file
    pr = json.loads(run("ffprobe", "-v", "error", "-show_streams", "-of", "json", mp4, capture_output=True, text=True).stdout)["streams"]; v = next(s for s in pr if s["codec_type"] == "video"); a = next((s for s in pr if s["codec_type"] == "audio"), None)
    log = run("ffmpeg", "-hide_banner", "-i", mp4, "-vf", "blackdetect=d=0.4:pix_th=0.04,freezedetect=n=-62dB:d=1.2", "-af", "ebur128", "-f", "null", "-", capture_output=True, text=True, encoding="utf8", errors="replace").stderr
    lu = re.findall(r"I:\s+(-?[\d.]+) LUFS", log); bad = []
    if abs(float(v["duration"]) - b["duration"]) > .15: bad.append(f"video {v['duration']}s, story {b['duration']}s")
    if not a: bad.append("no audio stream")
    elif abs(float(a["duration"]) - float(v["duration"])) > .15: bad.append("audio and video lengths differ")
    if "black_start" in log: bad.append("black section: " + ", ".join(re.findall(r"black_start:([\d.]+)", log)))
    if "freeze_start" in log: bad.append("frozen picture at: " + ", ".join(re.findall(r"freeze_start: ([\d.]+)", log)))
    if lu and not -18 < float(lu[-1]) < -12: bad.append(f"loudness {lu[-1]} LUFS")
    for l in b["lines"]:
        if len(re.sub("[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]", "", l["text"])) > 42: bad.append(f"subtitle too long for one row: {l['text']}")
        if l["who"] and not l["thought"] and l["lip"] and max(l["lip"]) < .3: bad.append(f"mouth hardly moves: {l['text']}")
    for l in b["lines"]:
        s = next(s for s in reversed(b["shots"]) if l["t0"] >= s["t0"] - 1e-6)
        if l["s0"] < s["t0"] - .001 or l["s1"] > s["t0"] + s["dur"]: bad.append(f"subtitle outside its shot: {l['text']}")
    for x, y in zip(b["lines"], b["lines"][1:]):
        if x["t0"] + x["len"] > y["t0"] + .05: bad.append(f"voices overlap at {y['t0']:.1f}s: {y['text']}")
    print(f"{mp4}\n{float(v['duration']):.1f}s {v['width']}x{v['height']} {lu[-1] if lu else '?'} LUFS\nQA: " + ("PASS" if not bad else "FAIL\n - " + "\n - ".join(bad)) + f"\nLOOK AT {out / 'sheet.png'}\n{THINGS}")
    save(ok=not bad, mp4=str(mp4), subtitles=str(out / "subtitles.srt"), sheet=str(out / "sheet.png"), duration=float(v["duration"]), loudness=float(lu[-1]) if lu else None, problems=bad)
if __name__ == "__main__": main()
