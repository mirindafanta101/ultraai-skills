# cutout-drama

แปลงไฟล์ `story.json` เป็นคลิปการ์ตูนภาษาไทย 16:9 (1280×720), 9:16 (720×1280), 1:1 (960×960) หรือ 4:5 (864×1080) พร้อมเสียงพากย์ ซับ ดนตรี และเสียงเอฟเฟกต์
ฉบับนี้ปรับให้ทำงานใน UltraAI Video Studio ดู `README-ADAPTED.md`

## สิ่งที่เครื่องต้องมี
Python 3.10+, Node 22+, FFmpeg (รวม ffprobe) และ Chrome หรือ Edge ตรวจได้ด้วย:

    python make.py --check

ครั้งแรกที่ใช้จะสร้าง `.venv` และติดตั้ง `requirements.txt` ให้เอง (ต้องต่ออินเทอร์เน็ต)

## แบบที่ 1: ใช้เป็น skill
วางโฟลเดอร์นี้ไว้ที่ `<โปรเจกต์>/.claude/skills/cutout-drama` หรือ `~/.claude/skills/cutout-drama` แล้วพิมพ์ `/cutout-drama <เรื่องที่อยากได้>`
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
  const p = spawn('python', ['cutout-drama/make.py', story, '--out', out], { stdio: 'inherit' });
  p.on('error', no);
  p.on('exit', c => c === 1 ? no(new Error('render failed')) : ok(JSON.parse(fs.readFileSync(`${out}/result.json`, 'utf8'))));
});
```

Python:

```python
import json, subprocess, sys
from pathlib import Path
def make_clip(story, out):
    code = subprocess.run([sys.executable, "cutout-drama/make.py", story, "--out", out]).returncode
    if code == 1: raise RuntimeError("render failed")
    return json.loads(Path(out, "result.json").read_text(encoding="utf8"))
```

ค่าที่ตั้งได้ผ่าน environment: `ULTRAAI_TTS` คำสั่งเสียงพากย์ของแอป (ต้องมี), `ULTRAAI_ASPECT` สัดส่วนภาพ, `ULTRAAI_NODE` โปรแกรม Node, `CHROME` ที่อยู่เบราว์เซอร์, `CHROME_ARGS` เช่น `--no-sandbox` เมื่อรันใน Docker, `CUTOUT_CACHE` ที่เก็บเสียง, `CUTOUT_VENV` ที่เก็บ venv

## ไฟล์
- `SKILL.md` คู่มือสำหรับ AI และรูปแบบ `story.json` ทั้งหมด
- `make.py` คำสั่งหลัก
- `engine/build.py` เสียง ขยับปาก ดนตรี ซับ | `render.mjs` เรนเดอร์ | `rig.js` ตัวละคร | `sets.js` ฉาก | `stage.js` กล้อง ป้าย ซับ
- `examples/` เรื่องตัวอย่างสองเรื่อง

## ข้อควรรู้
- เสียงพากย์มาจากแอปเท่านั้น: `build.py` เขียน `tts-jobs.json` แล้วเรียกคำสั่งใน `ULTRAAI_TTS` ถ้าไม่ได้ตั้งค่านี้ งานจะหยุด ไม่มีบริการเสียงสำรอง เสียงที่ได้แล้วเก็บไว้ใน cache
- `story.json` จากผู้ใช้ที่ไม่รู้จักต้องตรวจก่อน: ช่อง `image` เป็นที่อยู่ไฟล์, `code` เป็นโค้ดวาดฉากที่รันในหน้าเบราว์เซอร์ headless ของ skill และ `fx` ถูกส่งให้ FFmpeg โดยตรง
- ฟอนต์ Kanit และ Bebas Neue ใช้สัญญาอนุญาต OFL ต้องแนบไฟล์ `engine/fonts/OFL-*.txt` ไปด้วย
