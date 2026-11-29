// web.mjs — dashboard tạm: trạng thái làm đề + xem trực tiếp trình duyệt (screenshot qua CDP).
// Chạy: node scripts/web.mjs    (PORT=8787 mặc định)
import http from 'http';
import fs from 'fs';
import path from 'path';
import * as A from './lib/azota.mjs';

const SKILL = A.SKILL_DIR;
const PORT = parseInt(process.env.PORT || '8787', 10);
const RUNS = path.join(SKILL, 'runs');

let browserPage = null;
async function getPage() {
  if (browserPage) { try { await browserPage.evaluate(() => 1); return browserPage; } catch (e) { browserPage = null; } }
  const { page } = await A.connect();
  browserPage = page;
  return page;
}

function newestLog() {
  try {
    const files = fs.readdirSync(RUNS).filter((f) => f.startsWith('run-') && f.endsWith('.log')).map((f) => ({ f, t: fs.statSync(path.join(RUNS, f)).mtimeMs }));
    files.sort((a, b) => b.t - a.t);
    return files[0] ? path.join(RUNS, files[0].f) : '';
  } catch (e) { return ''; }
}

async function status() {
  const log = newestLog();
  let lines = [];
  try { lines = fs.readFileSync(log, 'utf8').split('\n').filter(Boolean).slice(-400); } catch (e) { }
  const scores = [];
  for (const l of lines) {
    const m = /KẾT QUẢ lượt (\d+): ([\d.]+) điểm \| đúng ([\d/]+) \| ([^|]+)$/.exec(l);
    if (m) scores.push({ attempt: +m[1], mark: parseFloat(m[2]), right: m[3], time: m[4].trim() });
  }
  const tail = lines.slice(-8).map((l) => l.replace(/^\[[^\]]+\]\s*/, ''));
  let live = { url: '', nq: 0, answered: 0, timer: '' };
  try {
    const page = await getPage();
    live = await page.evaluate(() => {
      const qs = [...document.querySelectorAll('.azt-question')];
      const answered = qs.filter((q) => {
        if (q.querySelector('textarea') && q.querySelector('textarea').value.trim()) return true;
        return [...q.querySelectorAll('.item-answer button')].some((b) => String(b.className).includes('selected'));
      }).length;
      const t = document.body.innerText.replace(/\s+/g, ' ');
      const tm = /(\d{2})\s*:\s*(\d{2})\s*:\s*(\d{2})/.exec(t);
      return { url: location.href, nq: qs.length, answered, timer: tm ? tm[0] : '' };
    }).catch(() => live);
  } catch (e) { }
  let cfg = {};
  try { const m = await import('./config.mjs'); cfg = m.loadConfig(); } catch (e) { }
  return {
    at: new Date().toISOString(),
    running: scores.length >= 0 && (await isRunnerAlive()),
    exam: cfg.examUrl || '', fullName: cfg.fullName || '', className: cfg.className || '',
    attemptsTarget: cfg.attempts || 0, minScore: cfg.minScore || 0, minutes: cfg.minutes || 0,
    scores, tail, live, logFile: path.basename(log || ''),
    avg: scores.length ? +(scores.reduce((s, x) => s + x.mark, 0) / scores.length).toFixed(2) : null,
    best: scores.length ? Math.max(...scores.map((x) => x.mark)) : null,
  };
}

async function isRunnerAlive() {
  try { return (await import('child_process')).execSync('pgrep -f "node scripts/azota_run.mjs" || true').toString().trim() !== ''; } catch (e) { return false; }
}

async function shot() {
  const page = await getPage();
  return page.screenshot({ type: 'jpeg', quality: 62, fullPage: false });
}

const HTML = `<!doctype html><html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Azota Runner — Bảng điều khiển</title>
<style>
 :root{--bg:#0b1020;--card:#151b2e;--txt:#e8ecf7;--dim:#93a0bd;--ok:#37d399;--warn:#ffb454;--bad:#ff6b6b;--acc:#6aa8ff}
 *{box-sizing:border-box}body{margin:0;font:14px/1.5 system-ui,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--txt)}
 header{padding:14px 18px;background:#101731;border-bottom:1px solid #23304f;display:flex;gap:14px;align-items:center;flex-wrap:wrap}
 h1{font-size:16px;margin:0;font-weight:700}
 .pill{padding:3px 10px;border-radius:99px;background:#1d2740;color:var(--dim);font-size:12px}
 .pill.on{background:#0f3a2c;color:var(--ok)}.pill.off{background:#3a1f22;color:var(--bad)}
 nav{display:flex;gap:8px;padding:10px 18px;background:#0e152a;border-bottom:1px solid #23304f}
 nav button{background:#182140;border:1px solid #26304d;color:var(--txt);padding:8px 14px;border-radius:10px;cursor:pointer;font-weight:600}
 nav button.active{background:var(--acc);color:#08101f;border-color:var(--acc)}
 main{padding:18px;max-width:1200px;margin:0 auto}
 .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:16px}
 .card{background:var(--card);border:1px solid #222c47;border-radius:14px;padding:14px}
 .k{color:var(--dim);font-size:12px;text-transform:uppercase;letter-spacing:.04em}
 .v{font-size:22px;font-weight:800;margin-top:4px}
 table{width:100%;border-collapse:collapse;font-size:13px}
 th,td{padding:8px 10px;border-bottom:1px solid #222c47;text-align:left}
 th{color:var(--dim);font-weight:600}
 td.s{font-weight:800}
 .good{color:var(--ok)}.mid{color:var(--warn)}
 pre{background:#0e152a;border:1px solid #222c47;border-radius:12px;padding:12px;overflow:auto;font-size:12px;color:#b9c6e2;max-height:260px}
 #shot{width:100%;border-radius:12px;border:1px solid #222c47;background:#000}
 .row{display:flex;gap:16px;flex-wrap:wrap}.row>div{flex:1;min-width:320px}
 a{color:var(--acc)}
 .hide{display:none}
</style></head><body>
<header>
  <h1>🎓 Azota Runner</h1>
  <span class="pill" id="pRun">…</span>
  <span class="pill" id="pExam">…</span>
  <span class="pill" id="pTime">…</span>
</header>
<nav>
  <button id="t1" class="active">📊 Số lần làm & thông số</button>
  <button id="t2">🖥️ Xem trực tiếp Azota</button>
</nav>
<main>
 <section id="tab1">
  <div class="grid">
    <div class="card"><div class="k">Đã làm</div><div class="v" id="mDone">–</div></div>
    <div class="card"><div class="k">Điểm trung bình</div><div class="v" id="mAvg">–</div></div>
    <div class="card"><div class="k">Điểm cao nhất</div><div class="v" id="mBest">–</div></div>
    <div class="card"><div class="k">Câu đã trả lời</div><div class="v" id="mAns">–</div></div>
  </div>
  <div class="row">
    <div>
      <h3 style="margin:6px 0 8px">Các lần làm</h3>
      <table><thead><tr><th>#</th><th>Điểm</th><th>Đúng</th><th>Thời gian bài</th></tr></thead><tbody id="tb"><tr><td colspan="4" style="color:#93a0bd">chưa có lượt nào</td></tr></tbody></table>
    </div>
    <div>
      <h3 style="margin:6px 0 8px">Nhật ký gần nhất</h3>
      <pre id="log">…</pre>
    </div>
  </div>
 </section>
 <section id="tab2" class="hide">
  <p style="color:#93a0bd;margin:0 0 10px">Ảnh chụp trực tiếp cửa sổ Chromium đang làm bài (tự cập nhật mỗi 3 giây). <a id="lnk" target="_blank">Mở trang Azota ↗</a></p>
  <img id="shot" alt="live view">
 </section>
</main>
<script>
const $=(id)=>document.getElementById(id);
$('t1').onclick=()=>{$('t1').classList.add('active');$('t2').classList.remove('active');$('tab1').classList.remove('hide');$('tab2').classList.add('hide');};
$('t2').onclick=()=>{$('t2').classList.add('active');$('t1').classList.remove('active');$('tab2').classList.remove('hide');$('tab1').classList.add('hide');};
async function refresh(){
  try{
    const s=await (await fetch('/api/status',{cache:'no-store'})).json();
    $('pRun').textContent = s.running?'● đang chạy':'● dừng';
    $('pRun').className='pill '+(s.running?'on':'off');
    $('pExam').textContent = (s.fullName||'')+' · '+(s.className||'')+' · '+(s.exam||'').split('/').pop();
    $('pTime').textContent = 'mốc '+s.minScore+'đ · '+(s.minutes||'?')+' phút/lượt';
    $('mDone').textContent = s.scores.length+(s.attemptsTarget?'/'+s.attemptsTarget:'');
    $('mAvg').textContent = s.avg ?? '–';
    $('mBest').textContent = s.best ?? '–';
    $('mAns').textContent = s.live.nq ? (s.live.answered+'/'+s.live.nq) : '–';
    const tb=$('tb');
    tb.innerHTML = s.scores.length? s.scores.map(r=>'<tr><td>'+r.attempt+'</td><td class="s '+(r.mark>=9.5?'good':'mid')+'">'+r.mark+'</td><td>'+r.right+'</td><td>'+r.time+'</td></tr>').join('') : '<tr><td colspan="4" style="color:#93a0bd">chưa có lượt nào</td></tr>';
    $('log').textContent = (s.tail||[]).join('\\n');
    if(s.live.url) $('lnk').href=s.live.url;
  }catch(e){ $('pRun').textContent='● mất kết nối'; $('pRun').className='pill off'; }
  const img=$('shot'); if(!$('tab2').classList.contains('hide')) img.src='/shot?t='+Date.now();
}
setInterval(refresh,2500); refresh();
</script></body></html>`;

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(HTML); }
    if (u.pathname === '/api/status') { const s = await status(); res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(s)); }
    if (u.pathname === '/shot') {
      const buf = await shot();
      res.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'no-store' });
      return res.end(buf);
    }
    res.writeHead(404); res.end('not found');
  } catch (e) {
    res.writeHead(500, { 'content-type': 'text/plain' });
    res.end('lỗi: ' + e.message);
  }
});
server.listen(PORT, '0.0.0.0', () => console.log('dashboard: http://0.0.0.0:' + PORT));
