"""Skill Forge kit. story.json -> build.json (times, lip sync, captions) + mix.wav + subtitles.srt.   python build.py story.json OUT_DIR
Voices come only from the command in ULTRAAI_TTS. Without it, or when it fails, the build stops: there is no other voice."""
import hashlib, json, math, os, re, subprocess, sys, unicodedata, wave
from pathlib import Path
import numpy as np

ENGINE = Path(__file__).resolve().parent
SR = 48000
SIZES = {"9:16": [1080, 1920], "16:9": [1920, 1080], "1:1": [1080, 1080], "4:5": [1080, 1350]}
CACHE = Path(os.environ.get("CUTOUT_CACHE") or ENGINE.parent / ".cache" / "tts").resolve()
VOLUME = {"low": .5, "mid": 1., "high": 1.7}
# background music for the moods the app offers
MOODS = {
    "tense": {"bpm": 84, "key": "D", "mode": "minor", "progression": [1, 1, 6, 5], "instrument": "pad", "drums": True, "gain": .15},
    "eerie": {"bpm": 56, "key": "E", "mode": "minor", "progression": [1, 2, 1, 7], "instrument": "pad", "gain": .17},
    "sad": {"bpm": 62, "key": "A", "mode": "minor", "progression": [1, 6, 3, 7], "instrument": "pad", "gain": .15},
    "warm": {"bpm": 82, "key": "G", "mode": "major", "progression": [1, 5, 6, 4], "instrument": "pluck", "gain": .14},
    "comic": {"bpm": 118, "key": "C", "mode": "major", "progression": [1, 6, 2, 5], "instrument": "pluck", "drums": True, "gain": .13},
    "pulse": {"bpm": 124, "key": "A", "mode": "minor", "progression": [1, 1, 6, 7], "instrument": "pluck", "drums": True, "gain": .15}}


def die(msg):
    sys.exit(msg)


def read(f, what):
    try: return json.loads(Path(f).read_text("utf-8-sig"))
    except OSError as e: die(f"{what} cannot be read: {e}")
    except ValueError as e: die(f"{what} is not valid JSON: {e}")


def run(cmd, **kw):
    try: r = subprocess.run([str(c) for c in cmd], capture_output=True, **kw)
    except OSError as e: die(f"{cmd[0]} cannot be started: {e}")
    if r.returncode: die(f"{Path(str(cmd[0])).name} failed: {r.stderr.decode('utf-8', 'replace')[-1200:]}")
    return r.stdout


# ---------- voices ----------
def voice_of(line, story, where):
    """sex, age and persona of the speaker; a line may change them. "gemini" is a voice the user chose in the app."""
    who = line.get("who")
    if who and who not in story["cast"]: die(f"{where}: '{who}' is not in cast ({', '.join(story['cast']) or 'cast is empty'})")
    v = {**((story["cast"][who] if who else story["narrator"]).get("voice") or {}), **(line.get("voice") or {})}
    name = f"cast.{who}" if who else "narrator"
    if v.get("sex") not in ("m", "f") or isinstance(v.get("age"), bool) or not isinstance(v.get("age"), (int, float)):
        die(f'{name}: write "voice": {{"sex": "m" or "f", "age": a number, "persona": "a few words"}}')
    return {"sex": v["sex"], "age": v["age"], "persona": str(v.get("persona") or ""), **({"gemini": v["gemini"]} if v.get("gemini") else {})}


def spoken(line):
    return line.get("say") or line["text"].replace("|", "")


def voice_file(text, v):
    return CACHE / (hashlib.sha1((json.dumps(v, sort_keys=True) + "|" + text).encode("utf-8")).hexdigest()[:20] + ".wav")


def ready(f):
    f = Path(f); return f.is_file() and f.stat().st_size > 44


def get_voices(jobs, out):
    """Asks the app's voice command for every line that is not in the cache yet, in one call."""
    todo = {j["file"]: j for j in jobs if not ready(j["file"])}
    if not todo: return
    raw = os.environ.get("ULTRAAI_TTS")
    if not raw: die("ULTRAAI_TTS is not set. The voices come from the app that runs this skill (UltraAI Video Studio or Skill Forge): start it from there.")
    try: cmd = json.loads(raw)
    except ValueError: cmd = None
    if not isinstance(cmd, list) or not cmd or not all(isinstance(c, str) and c for c in cmd): die('ULTRAAI_TTS must be a JSON array with the voice command, for example ["node", "voice.mjs"]')
    CACHE.mkdir(parents=True, exist_ok=True)
    f = out / "tts-jobs.json"; f.write_text(json.dumps({"jobs": list(todo.values())}, ensure_ascii=False, indent=1), "utf-8")
    print(f"[voice] asking for {len(todo)} lines", flush=True)
    try: r = subprocess.run([*cmd, str(f)], shell=False, capture_output=True, text=True, encoding="utf-8", errors="replace")
    except OSError as e: die(f"the voice command cannot be started: {e}")
    if r.stdout.strip(): print(r.stdout.strip(), flush=True)
    missing = [j["text"] for j in todo.values() if not ready(j["file"])]
    if r.returncode or missing:
        die(f"The voice command failed (exit code {r.returncode}, {len(missing)} of {len(todo)} lines missing). " + (r.stderr or r.stdout or "").strip()[-1200:])


def decode(path):
    return np.frombuffer(run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", SR, "-f", "f32le", "-"]), np.float32).copy()


def voiced(pcm):
    """Cuts only the silence around a line. Everything audible stays, plus 0.2 s so a soft last syllable can die away."""
    hop = SR // 100
    rms = np.array([np.sqrt(np.mean(pcm[i:i + hop] ** 2)) for i in range(0, max(1, len(pcm)), hop)])
    loud = np.flatnonzero(rms > max(.0015, rms.max() * .008))
    if not len(loud): return pcm, 0., len(pcm) / SR
    a, b = max(0, loud[0] * hop - SR // 20), min(len(pcm), (loud[-1] + 1) * hop + SR // 5)
    x = pcm[a:b]; strong = x[np.abs(x) > .02]
    if len(strong): x = x * min(6., .15 / float(np.sqrt(np.mean(strong ** 2))))  # all speakers equally loud
    return x, (loud[0] * hop - a) / SR, ((loud[-1] + 1) * hop - a) / SR


# ---------- captions ----------
def thai(s): return set(s.split())
# how well a row may end between two words: 0 at a space, 1 before a word that opens a phrase, 2 anywhere else, 3 inside a phrase
HOLDS_NEXT = thai("""ไม่ ยัง จะ ที่ ของ ใน บน กับ และ หรือ แต่ ให้ เป็น คือ เพราะ ถ้า กำลัง ต้อง อยาก ขอ ห้าม อย่า เคย ทุก บาง หลาย กี่ การ ความ ผู้ โดย จาก ก็ เพิ่ง ค่อย พอ
  ตอน เมื่อ แค่ ยิ่ง คง ควร น่า อาจ ได้แต่ ไม่ได้ ไม่เคย ยังไม่ จึง เลยต้อง ถึงต้อง ทั้ง ตั้งแต่ จน แล้วก็ แม้ ถูก โดน ช่วย มัวแต่ พี่ น้า ป้า ลุง ครู เจ๊ คุณ นาย นาง ข้อ ช่าง ใต้ ริม ข้าง หลัง หน้า""")
HELD = thai("""ก่อน เดียว นี้ นั้น นี่ นั่น โน้น แล้ว อยู่ เลย ไหม มั้ย เหรอ หรือเปล่า คะ ค่ะ ครับ คร้าบ ฮะ จ้ะ จ๊ะ จ้า นะ น่ะ สิ ซิ ล่ะ ละ หรอก เถอะ เถิด ที มั้ง อะ แหละ ไง ด้วย กัน ได้ ไว้ ไป มา ขึ้น
  ลง ออก เข้า เอง อีก มาก จริงๆ จัง บ้าง ทั้งหมด ว่า ให้ คนเดียว คนนั้น คนนี้ คนก่อน คนนึง คืน ต่อ เสีย ทัน ไหว""")
OPENS = thai("และ แต่ หรือ เพราะ ที่ ของ ใน บน กับ จาก ถ้า จน เมื่อ ตอน ก็ ไม่ ยัง จะ ต้อง ถึง แล้วก็ อย่า ห้าม ไม่ได้ ยังไม่ เพื่อ ตั้งแต่ เหมือน")
OPENING = set("\"'“‘([{«*~")  # after a space they belong to the next word
NUMBER = re.compile(r"(?:[\d๐-๙.,]+|ศูนย์|หนึ่ง|นึง|เอ็ด|สอง|ยี่|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า|สิบ|ร้อย|พัน|หมื่น|แสน|ล้าน)+")
THAI = re.compile(r"[\u0e01-\u0e45\u0e47-\u0e4e]+")


def split_words(texts, names=()):
    """Words of each text with the spaces and marks that follow them. "|" ends a caption. Node finds words and marks; Thai is then cut again with
    thai-words.txt and the names of the story, because Node cuts inside words (ไอ|ติม, คน|เดียว, เรือก|ลับ)."""
    js = """let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const g=new Intl.Segmenter('th',{granularity:'word'})
      process.stdout.write(JSON.stringify(JSON.parse(s).map(t=>t.split('|').map(p=>[...g.segment(p)].map(x=>[x.segment,!!x.isWordLike])))))})"""
    cut = json.loads(run([os.environ.get("ULTRAAI_NODE") or "node", "-e", js], input=json.dumps(texts).encode(), env={**os.environ, "ELECTRON_RUN_AS_NODE": "1"}))
    cost = {w: 16 - 1.5 * int(row[0]) for row in (ENGINE / "thai-words.txt").read_text("utf-8").splitlines() if row[:1].isdigit() for w in row.split()[1:]}
    cost.update({w: 5 for n in names for w in str(n).split() if len(w) > 1})
    return [[words_of(p, cost) for p in t] for t in cut]


def words_of(pieces, cost):
    out, lead, i = [], "", 0
    while i < len(pieces):
        j = i
        while j < len(pieces) and THAI.fullmatch(pieces[j][0]): j += 1
        if j > i: new = thai_words([p for p, _ in pieces[i:j]], cost); i = j
        else:
            x, word = pieces[i]; i += 1
            if not word or x == "ๆ":  # marks, spaces and the repeat sign stay with the word before them
                if out and not (x in OPENING and out[-1][-1:].isspace()): out[-1] += x
                else: lead += x
                continue
            new = [x]
        out += [lead + new[0], *new[1:]]; lead = ""
    return out + [lead] if lead else out


def thai_words(pieces, cost):
    """The likeliest words of a run of Thai letters: few and common ones. What is in no list is taken as Node cut it."""
    run_, ends, n = "".join(pieces), set(), 0
    for p in pieces: ends.add((n, n + len(p))); n += len(p)
    # no word begins with a sign that hangs on a letter, or right after a vowel that is written before its letter
    may = [k in (0, n) or not re.match(r"[\u0e30-\u0e3a\u0e45\u0e47-\u0e4e]", run_[k]) and run_[k - 1] not in "เแโใไ" and run_[k + 1:k + 2] != "\u0e4c" for k in range(n + 1)]
    best = [(0., 0, False)] + [None] * n  # cost so far, where the word begins, whether it is in no list
    for k in range(1, n + 1):
        if not may[k]: continue
        ways, near = [], True
        for a in range(k - 1, max(-1, k - 25), -1):
            if not may[a]: continue
            w = run_[a:k]
            if w in cost: ways.append((best[a][0] + cost[w] + 9, a, False))
            elif (a, k) in ends: ways.append((best[a][0] + 28 + len(w), a, True))
            elif near: ways.append((best[a][0] + 32, a, True))
            near = False
        best[k] = min(ways)
    out, k, odd = [], n, False
    while k:
        _, a, unknown = best[k]
        if run_[a:k] in ("การ", "ความ") and out and not odd: out[0] = run_[a:k] + out[0]  # they make a noun of the word after them
        elif unknown and odd: out[0] = run_[a:k] + out[0]  # pieces of one unknown word
        else: out.insert(0, run_[a:k])
        k, odd = a, unknown
    return out


def gap(a, b):
    """How well a row may end between the words a and b."""
    if a != a.rstrip(): return 0
    a, b = a.strip(), b.strip()
    if a in HOLDS_NEXT or b in HELD or b.startswith("คน") and b[2:] in HELD or NUMBER.fullmatch(a) or NUMBER.fullmatch(b): return 3
    return 1 if b in OPENS or a == "ว่า" else 2


def size(word):
    """Length of a word as it is seen: Thai vowels and tone marks above or below a letter take no room."""
    return max(1, sum(unicodedata.category(c)[0] in "LN" for c in word))


def word_times(words, gaps, pcm, a, b):
    """First and last second of each word in the voice. Words share the time by their length; where the voice is silent, the words on both sides are set
    against that silence (at a space or the end of a phrase rather than inside one), so that a pause does not move everything after it."""
    hop = SR // 100; n = max(1, len(pcm) // hop)
    rms = np.sqrt(np.mean(pcm[:n * hop].reshape(n, -1) ** 2, axis=1)) if len(pcm) >= hop else np.zeros(1)
    quiet, still, i = rms < np.percentile(rms, 90) * .06, [], 0
    loud = np.flatnonzero(~quiet)
    if len(loud) and loud[-1] - loud[0] > 10: a, b = max(a, loud[0] / 100), min(b, (loud[-1] + 1) / 100)  # a breath before the first word is not the word
    while i < n:
        j = i
        while j < n and quiet[j]: j += 1
        if j - i >= 12 and i / 100 > a + .08 and j / 100 < b - .08: still.append((i / 100, j / 100))
        i = j + 1
    sizes = np.cumsum([0] + [size(w) * (2 if "ๆ" in w else 1) for w in words]); share = sizes / sizes[-1]; talk = b - a - sum(q - p for p, q in still)
    # each silence gets a place between two words, or none (then it belongs to a word)
    cost, said = [(0., ())] + [(1e9, ())] * (len(words) - 1), 0.
    for k, (p, q) in enumerate(still):
        said = (p - a - sum(y - x for x, y in still[:k])) / talk
        new = [(c + (q - p) * 1.2, w) for c, w in cost]
        for m in range(1, len(words)):
            c, w = min(cost[:m]); c += abs(said - share[m]) * talk + gaps[m - 1] * (.06 + .35 * (q - p))
            new[m] = min(new[m], (c, w + ((m, p, q),)))
        cost = new
    marks = [(0, a, a), *min(cost)[1], (len(words), b, b)]; out = []
    for (m0, _, t0), (m1, t1, _) in zip(marks, marks[1:]):
        for m in range(m0, m1): out.append(tuple(t0 + (t1 - t0) * (sizes[x] - sizes[m0]) / (sizes[m1] - sizes[m0]) for x in (m, m + 1)))
    return out


def captions(parts, pcm, start, a, b, max_chars):
    """Times of the words of a line, and the words grouped into captions. a, b: where the voice begins and ends in pcm."""
    words = [w for p in parts for w in p]
    if not words: return []
    gaps = [gap(x, y) for x, y in zip(words, words[1:])] + [0]
    times = word_times(words, gaps, pcm, a, b)
    flat = [{"text": w, "t0": round(start + t0, 3), "t1": round(start + t1, 3), "gap": g} for w, g, (t0, t1) in zip(words, gaps, times)]
    groups, at = [], 0
    for p in parts:
        if p: groups.append(flat[at:at + len(p)]); at += len(p)
    length = lambda ws: len("".join(w["text"] for w in ws).strip())
    if len(parts) == 1:
        groups, rest = [], flat
        while rest:
            n = 1
            while n < len(rest) and length(rest[:n + 1]) <= max_chars and not (rest[n - 1]["gap"] == 0 and length(rest[:n]) > max_chars * .55): n += 1
            # a line too long for one caption ends its first one at the best place in its second half
            if n < len(rest) and rest[n - 1]["gap"]: n = min((k for k in range(1, n + 1) if k == n or length(rest[:k]) > max_chars * .45), key=lambda k: (rest[k - 1]["gap"], -k))
            groups.append(rest[:n]); rest = rest[n:]
    return [{"words": g, "start": g[0]["t0"] if i else round(start + a, 3), "end": groups[i + 1][0]["t0"] if i + 1 < len(groups) else round(start + b, 3), "text": "".join(w["text"] for w in g).strip()} for i, g in enumerate(groups)]


# ---------- timing ----------
def timed(v, lines, t, where, key=""):
    """Times that follow the voice: "start", "end", "end+0.2", "start2-0.1" (2 = second line of the shot) become seconds from the start of the shot."""
    if isinstance(v, dict): return {k: x if k in ("lines", "voice") else timed(x, lines, t, where, k) for k, x in v.items()}
    if isinstance(v, list): return [timed(x, lines, t, where, key) for x in v]
    if not isinstance(v, str) or not (key in ("at", "until") or key.endswith("At")): return v
    m = re.fullmatch(r"(start|end)(\d*)\s*(?:([+-])\s*(\d*\.?\d+))?", v.strip())
    if not m or not lines or int(m[2] or 1) > len(lines) or m[2] == "0": die(f'{where}: "{key}": "{v}" is not a time (a number, or start, end, end+0.2, start2 for a line of this shot)')
    line = lines[int(m[2]) - 1] if m[2] else lines[0 if m[1] == "start" else -1]
    return round(max(0., line[m[1]] - t + (float(m[4]) if m[4] else 0) * (-1 if m[3] == "-" else 1)), 3)


def plan(story, style, out):
    fps, limit = style.get("fps", 30), story.get("caption_chars", style.get("caption_chars", 22))
    todo = [(l, voice_of(l, story, f"shot {i + 1}")) for i, s in enumerate(story["shots"]) for l in s["lines"]]
    jobs = [{"text": spoken(l), "voice": v, "who": l.get("who") or None, "file": str(voice_file(spoken(l), v))} for l, v in todo]
    get_voices(jobs, out)
    words, files = iter(split_words([l["text"] for l, _ in todo], [c["name"] for c in story["cast"].values() if c.get("name")])), iter(j["file"] for j in jobs)
    t, shots, track = 0., [], []
    for n, sh in enumerate(story["shots"]):
        cur, last, lines = float(sh.get("lead", .2)), 0., []
        for l in sh["lines"]:
            wav = next(files); pcm, a, b = voiced(decode(wav))
            start, hop = max(t, t + cur + float(l.get("gap", 0))), SR // fps
            env = np.array([np.sqrt(np.mean(pcm[i:i + hop] ** 2)) for i in range(0, max(1, len(pcm)), hop)])
            env = np.clip(env / (np.percentile(env, 95) + 1e-6), 0, 1)
            end = start + len(pcm) / SR
            caps = captions(next(words), pcm, start, a, b, limit)
            if caps: caps[-1]["end"] = round(end, 3)
            track.append((start, pcm))
            lines.append({**l, "text": l["text"].replace("|", ""), "who": l.get("who") or None, "start": round(start, 3), "end": round(end, 3), "captions": caps, "wav": Path(wav).name, "env": [round(float(x), 2) for x in env]})
            cur = end - t; last = max(last, cur)
        # the voice decides: "dur" and "min_dur" can make a shot longer, never shorter than what is said
        fixed = sh.get("dur")
        dur = max(float(fixed or sh.get("min_dur", 1)), last + (0 if fixed else max(0., float(sh.get("tail", .3)))))
        dur = math.ceil(dur * fps - 1e-6) / fps
        sh = timed(sh, lines, t, f"shot {n + 1}")
        shots.append({**sh, "id": str(sh.get("id") or f"s{n + 1}"), "index": n, "start": round(t, 4), "dur": round(dur, 4), "end": round(t + dur, 4), "lines": lines})
        t += dur
    return fps, round(t, 4), shots, track


# ---------- sound ----------
def tone(f, d, kind="sine"):
    x = np.arange(int(d * SR)) / SR
    if kind == "pluck": return sum(np.sin(2 * np.pi * f * k * x) * np.exp(-x * (3 + 2 * k)) / k for k in (1, 2, 3, 4))
    if kind == "pad": return sum(np.sin(2 * np.pi * f * k * x) for k in (1, 1.004, .996)) / 3 * np.clip(np.minimum(1, x / .4) * np.minimum(1, (d - x) / .4), 0, 1)
    return np.sin(2 * np.pi * f * x)


def sfx(name):
    r = np.random.default_rng(7)
    def noise(d, lo, hi):
        n = int(d * SR); s = np.fft.rfft(r.standard_normal(n)); fr = np.fft.rfftfreq(n, 1 / SR)
        s[(fr < lo) | (fr > hi)] = 0; y = np.fft.irfft(s, n); return y / (np.abs(y).max() + 1e-9)
    def ex(d, k): return np.exp(-np.arange(int(d * SR)) / SR * k)
    def sweep(f0, f1, d): return np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** np.linspace(0, 1, int(d * SR))) / SR)
    if name == "whoosh": return noise(.4, 300, 4000) * np.sin(np.linspace(0, np.pi, int(.4 * SR))) ** 2 * .6
    if name == "pop": return sweep(300, 900, .09) * ex(.09, 30) * .8
    if name == "ding": return (tone(1568, .9) + .5 * tone(3136, .9)) * ex(.9, 5) * .4
    if name == "thud": return sweep(140, 45, .3) * ex(.3, 14)
    if name == "tick": return noise(.03, 2000, 9000) * ex(.03, 150) * .6
    if name == "riser": return noise(1.2, 400, 6000) * np.linspace(0, 1, int(1.2 * SR)) ** 2 * .5
    if name == "impact": return sweep(110, 30, .8) * ex(.8, 5) + .3 * noise(.8, 60, 2500) * ex(.8, 12)
    if name == "swish": return noise(.2, 1500, 8000) * np.sin(np.linspace(0, np.pi, int(.2 * SR))) ** 2 * .5
    die(f"unknown sfx '{name}' (whoosh, swish, pop, ding, thud, tick, riser, impact, or a sound file next to story.json)")


def choose_music(story, style, app):
    """The app's setting wins over the story, the story over the style. Returns None for no music."""
    want = app.get("music") or {}
    m = story.get("music", style.get("music"))
    if want.get("on") is False: return None
    if want.get("mood") in MOODS: m = want["mood"]
    elif want.get("on") and (not m or m == "none"): m = style.get("music") or "warm"
    if not m or m == "none": return None
    if isinstance(m, str):
        if m not in MOODS: die(f"unknown music '{m}' ({', '.join(MOODS)}, none, or a table with bpm, key, mode, progression, instrument, drums, gain)")
        m = MOODS[m]
    return {**m, "gain": m.get("gain", .15) * VOLUME.get(want.get("volume"), 1.)}


def music(m, n, base):
    if m.get("file"): return np.resize(decode(inside(base, m["file"])), n) * m["gain"]
    bpm, minor = m.get("bpm", 90), m.get("mode", "major") == "minor"
    root = 220 * 2 ** ({"C": 3, "D": 5, "E": 7, "F": 8, "G": 10, "A": 0, "B": 2}[m.get("key", "C")] / 12)
    scale = [0, 2, 3, 5, 7, 8, 10] if minor else [0, 2, 4, 5, 7, 9, 11]
    deg = lambda d: root * 2 ** ((scale[d % 7] + 12 * (d // 7)) / 12)
    y, beat, prog = np.zeros(n + SR * 6), 60 / bpm, m.get("progression", [1, 6, 4, 5])
    def add(at, s, g):
        i = int(at * SR)
        if i < n: y[i:i + len(s)] += s[:len(y) - i] * g
    for bar in range(int(n / SR / (beat * 4)) + 1):
        c, t0 = prog[bar % len(prog)] - 1, bar * beat * 4
        if m.get("instrument", "pluck") == "pad":
            for k in (0, 2, 4): add(t0, tone(deg(c + k), beat * 4 + .3, "pad"), .3)
        else:
            for i, k in enumerate((0, 2, 4, 7, 4, 2, 4, 2)): add(t0 + i * beat / 2, tone(deg(c + k), beat * 1.5, "pluck"), .22)
        add(t0, tone(deg(c) / 4, beat * 3.5, "pad"), .35)
        if m.get("drums"):
            for b in range(4): add(t0 + b * beat, sfx("thud" if b % 2 == 0 else "tick"), .35)
    y = y[:n] / (np.abs(y[:n]).max() + 1e-9) * m["gain"]
    f = min(n // 2, SR); y[:f // 4] *= np.linspace(0, 1, f // 4); y[-f:] *= np.linspace(1, 0, f)
    return y


def mix(shots, track, duration, tune, app, base, out):
    n = int(duration * SR); voice, fx = np.zeros(n), np.zeros(n)
    def put(buf, at, s, g=1.):
        i = int(at * SR); s = s[:max(0, n - i)]; buf[i:i + len(s)] += s * g
    for at, pcm in track: put(voice, at, pcm)
    if (app.get("sfx") or {}).get("on") is not False:
        for s in shots:
            for e in s.get("sfx", []):
                e = {"name": e} if isinstance(e, str) else e
                put(fx, s["start"] + float(e.get("at", 0)), decode(inside(base, e["name"])) if "." in e["name"] else sfx(e["name"]), e.get("gain", .5))
    y = voice + fx
    if tune:
        k = SR // 5 // 48
        duck = np.convolve((np.abs(voice) > .02).astype(float)[::48], np.ones(k) / k, "same")
        y = y + music(tune, n, base) * (1 - .6 * np.interp(np.arange(n), np.arange(len(duck)) * 48, np.clip(duck * 2, 0, 1)))
    raw = out / "mix_raw.wav"
    with wave.open(str(raw), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.tanh(y) * 32000).astype(np.int16).tobytes())
    run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", "loudnorm=I=-15:TP=-1.5:LRA=11", "-ar", SR, "-ac", "2", out / "mix.wav"]); raw.unlink()


def srt(shots, f):
    at = lambda s: f"{int(s // 3600):02}:{int(s % 3600 // 60):02}:{int(s % 60):02},{int(round(s % 1 * 1000, 3)):03}"
    caps = [(c["start"], min(c["end"], s["end"] - .001), c["text"]) for s in shots for l in s["lines"] for c in l["captions"]]
    f.write_text("\n".join(f"{i}\n{at(a)} --> {at(b)}\n{x}\n" for i, (a, b, x) in enumerate(caps, 1)), "utf-8")


# ---------- story ----------
def inside(base, rel, ext=None):
    f = (base / str(rel)).resolve()
    if not f.is_relative_to(base) or not f.is_file() or (ext and f.suffix != ext): die(f"'{rel}' must be a {ext or ''} file inside the folder of story.json")
    return f


def load(src, style, app):
    story = read(src, src.name)
    if not isinstance(story, dict) or not isinstance(story.get("shots"), list) or not story["shots"]: die(f"{src.name} has no shots")
    story["cast"] = story.get("cast") or {}; story["narrator"] = story.get("narrator") or {}
    for i, s in enumerate(story["shots"]):
        s["lines"] = [{"text": l} if isinstance(l, str) else l for l in s.get("lines") or []]
        for l in s["lines"]:
            if not str(l.get("text") or "").strip(): die(f"shot {i + 1}: a line has no text")
            if l.get("who") == "narrator": l["who"] = None
    if (app.get("narrator") or {}).get("on") is False:
        alone = [l["text"] for s in story["shots"] for l in s["lines"] if not l.get("who")]
        if alone: die(f'the user turned the narrator off: {len(alone)} lines have no speaker ("who"), for example: {alone[0][:60]}')
    for k, v in (story.get("sets") or {}).items():
        if v.get("code"): v["code"] = "/ep/" + inside(src.parent, v["code"], ".js").relative_to(src.parent).as_posix()
    return story


def main():
    src, out = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve(); out.mkdir(parents=True, exist_ok=True)
    style = read(ENGINE / "style.json", "engine/style.json")
    app = read(os.environ["ULTRAAI_OPTIONS"], "ULTRAAI_OPTIONS") if os.environ.get("ULTRAAI_OPTIONS") else {}
    story = load(src, style, app)
    able = read(ENGINE.parent / "ultraai.json", "ultraai.json").get("aspects") or []
    aspect = os.environ.get("ULTRAAI_ASPECT") or story.get("aspect") or style.get("aspect") or able[0]
    if aspect not in SIZES or aspect not in able: die(f"this skill does not draw {aspect} (it draws {', '.join(able)})")
    tune = choose_music(story, style, app)
    fps, duration, shots, track = plan(story, style, out)
    mix(shots, track, duration, tune, app, src.parent, out)
    srt(shots, out / "subtitles.srt")
    (out / "build.json").write_text(json.dumps({**story, "fps": fps, "aspect": aspect, "size": SIZES[aspect], "duration": duration, "shots": shots, "style": style, "app": app}, ensure_ascii=False), "utf-8")
    print(f"[build] {duration:.2f} s, {aspect}, {len(shots)} shots")
    for s in shots: print(f"  {s['id']:12s} {s['start']:7.2f} - {s['end']:7.2f}")


if __name__ == "__main__":
    for s in (sys.stdout, sys.stderr): s.reconfigure(encoding="utf-8")
    main()
