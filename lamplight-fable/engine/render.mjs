// Skill Forge kit. Draws index.html frame by frame in headless Chrome or Edge. No npm packages.
// node render.mjs build.json OUT.mp4 [--audio mix.wav] [--jobs 3] [--assets DIR]     the finished clip
// node render.mjs build.json OUT_DIR --frames 10,50 [--assets DIR]                    single frames as PNG
// node render.mjs --browser                                                          prints the browser it would use
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const ENGINE = import.meta.dirname
const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(p => p && fs.existsSync(p))
if (process.argv[2] === '--browser') { process.stdout.write(chrome || ''); process.exit(0) }

const [buildFile, out, ...rest] = process.argv.slice(2)
const opt = k => { const i = rest.indexOf('--' + k); return i < 0 ? null : rest[i + 1] }
const sleep = ms => new Promise(r => setTimeout(r, ms))
const build = JSON.parse(fs.readFileSync(buildFile, 'utf8')), [W, H] = build.size
const assets = path.resolve(opt('assets') || path.dirname(buildFile)), only = opt('frames')?.split(',').map(Number)

const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff2': 'font/woff2' }
const server = createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname)
  if (p === '/build.json') { r.setHeader('content-type', 'application/json'); return r.end(JSON.stringify(build)) }
  // files next to story.json are served under /ep/, everything else is the engine
  const root = p.startsWith('/ep/') ? assets : ENGINE, f = path.resolve(path.join(root, p === '/' ? 'index.html' : p.replace(/^\/ep\//, '/')))
  if (!f.startsWith(root + path.sep)) { r.statusCode = 403; return r.end() }
  fs.readFile(f, (e, b) => { r.statusCode = e ? 404 : 200; r.setHeader('content-type', mime[path.extname(f).toLowerCase()] || 'application/octet-stream'); r.end(b) })
})

// opens a browser on the style's page and returns frame(n) -> image bytes
async function browser() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cliprender-'))
  const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio',
    '--force-color-profile=srgb', '--disable-extensions', `--window-size=${W},${H}`, ...(process.env.CHROME_ARGS || '').split(' ').filter(Boolean), 'about:blank'], { stdio: 'ignore' })
  let ws
  const close = async () => { ws?.close(); proc.kill(); for (let i = 0; i < 10; i++) { try { fs.rmSync(dir, { recursive: true, force: true }); break } catch { await sleep(300) } } }
  try {
    const pf = path.join(dir, 'DevToolsActivePort'); let port
    for (let i = 0; i < 300 && !port; i++) { await sleep(100); if (fs.existsSync(pf)) port = fs.readFileSync(pf, 'utf8').split('\n')[0].trim() }
    if (!port) throw new Error('browser did not start')
    const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page')
    ws = new WebSocket(page.webSocketDebuggerUrl)
    await new Promise((a, b) => { ws.onopen = a; ws.onerror = () => b(new Error('browser connection failed')) })
    let id = 0; const wait = new Map(), errors = []
    ws.onclose = () => wait.forEach(p => p.no(new Error('browser closed')))
    ws.onmessage = e => {
      const m = JSON.parse(e.data)
      if (m.id) { const p = wait.get(m.id); if (!p) return; wait.delete(m.id); m.error ? p.no(new Error(m.error.message)) : p.ok(m.result) }
      else if (m.method === 'Runtime.exceptionThrown') { const d = m.params.exceptionDetails; errors.push(d.exception?.description || d.text) }
      else if (m.method === 'Network.responseReceived' && m.params.response.status >= 400 && !m.params.response.url.endsWith('favicon.ico')) errors.push(`missing file ${new URL(m.params.response.url).pathname}`)
    }
    const send = (method, params = {}) => new Promise((ok, no) => {
      const n = ++id, late = setTimeout(() => { wait.delete(n); no(new Error('browser stopped answering')) }, 60000), end = f => x => { clearTimeout(late); f(x) }
      wait.set(n, { ok: end(ok), no: end(no) }); ws.send(JSON.stringify({ id: n, method, params }))
    })
    const run = async expression => {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
      return r.result.value
    }
    await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
    await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false })
    await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/` })
    for (let i = 0; ; i++) {
      await sleep(50); if (errors.length) throw new Error(errors.join('\n'))
      if (await run('document.readyState==="complete" && typeof window.clipRender==="function"').catch(() => false)) break
      if (i > 300) throw new Error('engine/index.html never defined window.clipRender(t)')
    }
    await run('(async()=>{ if(window.clipReady) await window.clipReady; await document.fonts.ready })()')
    // a page that is one canvas may set window.clipCanvas: reading it is faster than a screenshot
    const canvas = await run(`!!window.clipCanvas && clipCanvas.width===${W} && clipCanvas.height===${H}`)
    const grab = type => `const b=await new Promise(r=>clipCanvas.toBlob(r,'image/${type}',.95)),a=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768));return btoa(s)`
    return {
      close, async frame(n, type = 'jpeg') {
        const t = n / build.fps
        const got = await run(`(async()=>{ await window.clipRender(${t}); ${canvas ? grab(type) : ''} })()`).catch(e => { throw new Error(/^browser/.test(e.message) ? e.message : `at ${t.toFixed(2)} s: ${e.message}`) })
        const data = canvas ? got : (await send('Page.captureScreenshot', { format: type, ...(type === 'jpeg' ? { quality: 94 } : {}) })).data
        if (errors.length) throw new Error(errors.join('\n'))
        return Buffer.from(data, 'base64')
      },
    }
  } catch (e) { await close(); throw e }
}
// once more with a new browser when the browser itself failed, not the style
const again = f => f().catch(e => { if (!/^browser/.test(e.message)) throw e; return f() })

function ffmpeg(args, stdin = 'ignore') {
  const p = spawn('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: [stdin, 'inherit', 'inherit'] })
  p.done = new Promise((ok, no) => { p.on('error', no); p.on('exit', c => c ? no(new Error('ffmpeg stopped with ' + c)) : ok()) }); p.done.catch(() => 0)
  return p
}

// One final render at a time on this computer when the app names a lock file. The file holds the pid; the lock of a dead process is taken over.
const lock = process.env.ULTRAAI_RENDER_LOCK, alive = pid => { try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' } }
async function myTurn() {
  if (!lock) return
  for (let told = false; ; ) {
    try {
      fs.writeFileSync(lock, String(process.pid), { flag: 'wx' })
      process.on('exit', () => { try { if (fs.readFileSync(lock, 'utf8') === String(process.pid)) fs.unlinkSync(lock) } catch {} })
      return
    } catch (e) { if (e.code !== 'EEXIST') throw e }
    let pid = 0, age = 0
    try { pid = +fs.readFileSync(lock, 'utf8') || 0; age = Date.now() - fs.statSync(lock).mtimeMs } catch { continue }
    if (pid ? !alive(pid) : age > 10000) { try { fs.unlinkSync(lock) } catch {} continue }
    if (!told) { console.log('[render] waiting: another clip is rendering'); told = true }
    await sleep(2000)
  }
}

async function stills() {
  fs.mkdirSync(out, { recursive: true })
  await again(async () => { const b = await browser(); try { for (const n of only) fs.writeFileSync(path.join(out, `f${String(n).padStart(5, '0')}.png`), await b.frame(n, 'png')) } finally { await b.close() } })
}
async function movie() {
  await myTurn()
  // a job is a browser and an encoder, about 1.1 GB: never more than the app allows or free memory holds
  const N = Math.round(build.duration * build.fps), J = Math.max(1, Math.min(+(opt('jobs') || 3), +(process.env.ULTRAAI_RENDER_JOBS || 3), Math.floor((os.freemem() - 2.5e9) / 1.2e9), Math.ceil(N / 30)))
  let done = 0, told = 0; const parts = Array.from({ length: J }, (_, j) => `${out}.part${j}.mp4`)
  try {
    const res = await Promise.allSettled(parts.map((file, j) => again(async () => {
      const b = await browser(), p = ffmpeg(['-f', 'image2pipe', '-c:v', 'mjpeg', '-r', build.fps, '-i', '-', '-vf', 'scale=out_range=tv,format=yuv420p', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', file], 'pipe')
      p.stdin.on('error', () => 0)
      try {
        for (let n = Math.floor(N * j / J); n < Math.floor(N * (j + 1) / J); n++) {
          if (!p.stdin.write(await b.frame(n))) await Promise.race([new Promise(r => p.stdin.once('drain', r)), p.done])
          const q = Math.floor(++done / N * 10); if (q > told) { told = q; console.log(`[render] ${Math.min(100, q * 10)}%`) }
        }
        p.stdin.end(); await p.done
      } catch (e) { p.kill(); throw e } finally { await b.close() }
    })))
    const bad = res.find(r => r.status === 'rejected'); if (bad) throw bad.reason
    fs.writeFileSync(out + '.txt', parts.map(p => `file '${path.resolve(p).replaceAll('\\', '/').replaceAll("'", "'\\''")}'`).join('\n'))
    const audio = opt('audio')
    await ffmpeg(['-f', 'concat', '-safe', '0', '-i', out + '.txt', ...(audio ? ['-i', audio, '-c:a', 'aac', '-b:a', '192k'] : []), '-c:v', 'copy', '-t', build.duration, '-movflags', '+faststart', out]).done
  } finally { for (const f of [...parts, out + '.txt']) fs.rmSync(f, { force: true }) }
}

try {
  if (!chrome) throw new Error('Chrome or Edge was not found (set CHROME to its path)')
  await new Promise(r => server.listen(0, '127.0.0.1', r))
  await (only ? stills() : movie())
  process.exit(0)
} catch (e) { console.error('[render] ' + e.message); process.exit(1) }
