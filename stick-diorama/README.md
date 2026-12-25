# stick-diorama

แปลงไฟล์ `story.json` เป็นคลิปการ์ตูนเล่าเกร็ดหรือเรื่องตลกภาษาไทย ขนาด 9:16 (720×1280), 16:9, 1:1 หรือ 4:5 หุ่นกระดาษในห้องสามมิติ พร้อมเสียงพากย์ ซับ ดนตรี และเสียงเอฟเฟกต์

## สิ่งที่เครื่องต้องมี
Python 3.10+, Node 22+, FFmpeg (รวม ffprobe) และ Chrome หรือ Edge ตรวจได้ด้วย:

    python make.py --check

ครั้งแรกที่ใช้จะสร้าง `.venv` และติดตั้ง `requirements.txt` ให้เอง (ต้องต่ออินเทอร์เน็ต)

ลองทำเรื่องตัวอย่าง:

    python make.py examples/umbrella.story.json --out ทดลอง

## แบบที่ 1: ใช้เป็น skill
วางโฟลเดอร์นี้ไว้ที่ `<โปรเจกต์>/.claude/skills/stick-diorama` หรือ `~/.claude/skills/stick-diorama` แล้วพิมพ์ `/stick-diorama <เรื่องที่อยากได้>`
โปรแกรมอื่นที่มี AI ให้ส่งเนื้อหา `SKILL.md` เป็นคำสั่งแก่ AI เพื่อให้เขียน `story.json` แล้วเรียก `make.py`

## แบบที่ 2: เรียกจากโปรแกรม

    python make.py story.json --out ผลลัพธ์            # คลิปเต็ม
    python make.py story.json --out ผลลัพธ์ --preview  # ภาพนิ่งช็อตละหนึ่งภาพ

- รหัสจบ: `0` สำเร็จ, `2` ได้คลิปแต่ QA พบปัญหา, `1` ไม่สำเร็จ
- อ่านผลจาก `ผลลัพธ์/result.json`: `ok mp4 subtitles sheet duration loudness problems error`
- ใช้โฟลเดอร์ `--out` แยกกันต่อหนึ่งงาน และทำทีละงานต่อเครื่อง เพราะแต่ละงานเปิดเบราว์เซอร์ได้ถึง 3 ตัว

Node.js:

```js
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const makeClip = (story, out) => new Promise((ok, no) => {
  const p = spawn('python', ['stick-diorama/make.py', story, '--out', out], { stdio: 'inherit' });
  p.on('error', no);
  p.on('exit', c => c === 0 || c === 2 ? ok(JSON.parse(fs.readFileSync(`${out}/result.json`, 'utf8'))) : no(new Error('render failed')));
});
```

Python:

```python
import json, subprocess, sys
from pathlib import Path
def make_clip(story, out):
    code = subprocess.run([sys.executable, "stick-diorama/make.py", story, "--out", out]).returncode
    if code not in (0, 2): raise RuntimeError("render failed")
    return json.loads(Path(out, "result.json").read_text(encoding="utf8"))
```

ค่าที่ตั้งได้ผ่าน environment: `ULTRAAI_TTS` คำสั่งเสียง, `ULTRAAI_ASPECT` สัดส่วนภาพ, `ULTRAAI_NODE` ตัว node, `CHROME` ที่อยู่เบราว์เซอร์, `CHROME_ARGS` เช่น `--no-sandbox` เมื่อรันใน Docker, `CUTOUT_CACHE` ที่เก็บเสียง, `CUTOUT_VENV` ที่เก็บ venv
ถ้าใช้หลายสกิลในชุดนี้ (`cutout-drama`, `night-timer`, `stick-diorama`, `folk-ghost-tale`) ตั้ง `CUTOUT_VENV` และ `CUTOUT_CACHE` เป็นที่เดียวกันได้ จะได้ติดตั้งครั้งเดียว

## ไฟล์
- `SKILL.md` คู่มือสำหรับ AI และรูปแบบ `story.json` ทั้งหมด
- `make.py` คำสั่งหลัก
- `engine/build.py` เสียง ขยับปาก ดนตรี ซับ | `render.mjs` เรนเดอร์ | `core.js` เวลา กล้อง ซับ | `style.js` ตัวละครและฉาก
- `examples/` เรื่องตัวอย่าง

## ข้อควรรู้
- เสียงมาจาก UltraAI Video Studio เท่านั้น: `ULTRAAI_TTS` = คำสั่งเสียง (JSON array) ที่ `engine/build.py` เรียกพร้อมไฟล์ `tts-jobs.json` ถ้าไม่ได้ตั้งค่า จะหยุดทันที ไม่มีบริการเสียงสำรอง (ดู README-ADAPTED.md)
- `story.json` จากผู้ใช้ที่ไม่รู้จักต้องตรวจก่อน: ช่อง `image` เป็นที่อยู่ไฟล์ และ `fx` ถูกส่งให้ FFmpeg โดยตรง
- ฟอนต์ Noto Sans Thai Looped และ Prompt ใช้สัญญาอนุญาต OFL ต้องแนบไฟล์ `engine/fonts/OFL-*.txt` ไปด้วย
