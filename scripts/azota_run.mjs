// azota_run.mjs — chạy theo config.md: đăng nhập -> vào đề -> điền đáp án (bank) -> verify -> nộp -> lặp tới khi đủ điểm.
// Dùng:  node scripts/azota_run.mjs [--dry] [--config=...]
//   --dry  : chỉ điền + verify rồi dừng (KHÔNG nộp), dùng để kiểm tra cấu hình/đề
import fs from 'fs';
import * as A from './lib/azota.mjs';
import { loadConfig } from './config.mjs';

const args = process.argv.slice(2);
const DRY = args.includes('--dry');
const cfgPath = (args.find((a) => a.startsWith('--config=')) || '').split('=')[1];
const SKILL = A.SKILL_DIR;
const cfg = loadConfig(cfgPath || undefined);
// cho phép ghi đè nhanh: --attempts=2 --min-score=8 --minutes=15 --url=...
for (const a of args) {
  const m = /^--(attempts|min-score|minutes|url|bank)=(.+)$/.exec(a);
  if (!m) continue;
  if (m[1] === 'attempts') cfg.attempts = Math.max(1, parseInt(m[2], 10) || 1);
  if (m[1] === 'min-score') cfg.minScore = parseFloat(m[2]) || 0;
  if (m[1] === 'minutes') cfg.minutes = Math.max(1, parseInt(m[2], 10) || cfg.minutes);
  if (m[1] === 'url') cfg.examUrl = m[2];
  if (m[1] === 'bank') cfg.bank = m[2];
}
const LOGF = `${SKILL}/runs/run-${new Date().toISOString().replace(/[:.]/g, '-')}.log`;
fs.mkdirSync(`${SKILL}/runs`, { recursive: true });
const log = (...a) => { const l = '[' + new Date().toISOString() + '] ' + a.join(' '); console.log(l); fs.appendFileSync(LOGF, l + '\n'); };

// ---------- kiểm tra cấu hình ----------
const missing = [];
if (!cfg.user) missing.push('Tài khoản');
if (!cfg.pass) missing.push('Mật khẩu');
if (!cfg.examUrl) missing.push('Link bài thi');
if (missing.length) { log('THIẾU cấu hình: ' + missing.join(', ') + ' — sửa file ' + (cfgPath || SKILL + '/config.md')); process.exit(2); }

// ---------- file đáp án ----------
const hash = (cfg.examUrl.match(/de-thi\/([a-z0-9]+)/i) || [])[1] || '';
const bankPath = cfg.bank ? (cfg.bank.startsWith('/') ? cfg.bank : `${SKILL}/${cfg.bank}`) : `${SKILL}/banks/${hash}.json`;
let bank = null;
if (fs.existsSync(bankPath)) { bank = JSON.parse(fs.readFileSync(bankPath, 'utf8')); log('bank: ' + bankPath + ' (' + bank.length + ' câu)'); }
else log('CHƯA có bank cho đề này (' + bankPath + ') — sẽ chỉ quét đề và lưu e_' + hash + '.json để agent tự giải.');

// ---------- Discord ----------
const NOTIFY_OFF = args.includes('--no-notify');
const DISCORD_ON = NOTIFY_OFF ? false : (process.env.AZOTA_DISCORD === '1' || cfg.discord || process.env.AZOTA_DISCORD !== '0');
async function notify(msg) {
  const f = `${SKILL}/scripts/notify.mjs`;
  if (!DISCORD_ON || !fs.existsSync(f)) return;
  try { const m = await import(f); await m.notify(msg); } catch (e) { log('discord lỗi'); }
}

// Bọc toàn bộ phần chạy: lỗi bất ngờ -> báo Discord + ghi log
process.on('uncaughtException', async (e) => { log('LỖI KHÔNG BẮT ĐƯỢC: ' + (e && e.message)); await notify('❌ **Azota runner lỗi**: ' + String(e && e.message).slice(0, 300)); process.exit(1); });
process.on('unhandledRejection', async (e) => { log('PROMISE REJECT: ' + String(e).slice(0, 200)); await notify('❌ **Azota runner lỗi (promise)**: ' + String(e).slice(0, 300)); process.exit(1); });

// ---------- mở trình duyệt (GIỮ MỞ) ----------
let opened = false;
for (let i = 0; i < 3 && !opened; i++) {
  try { const r = await A.openBrowser(cfg.examUrl); opened = true; log('browser: ' + (r.started ? 'khởi động mới' : 'dùng phiên sẵn có') + (r.extension ? ' + extension' : '')); }
  catch (e) { log('mở browser lỗi (lần ' + (i + 1) + '): ' + e.message); await new Promise((r) => setTimeout(r, 3000)); }
}
if (!opened) { log('KHÔNG mở được Chromium/CDP — kiểm tra AZOTA_PROFILE, AZOTA_PORT'); process.exit(3); }
const { ctx, page } = await A.connect();
log('đã kết nối CDP :' + A.CFG.port + ' | profile ' + A.CFG.profileDir);
const injected = await A.injectScripts(ctx, { antiDevtools: process.env.INJECT_FILE_JS !== '0' });
await A.blockAds(ctx);
log('inject: ' + injected.join(', '));

const li = await A.login(ctx, page, cfg).catch((e) => ({ ok: false, err: String(e) }));
if (!li.ok) { log('ĐĂNG NHẬP THẤT BẠI — kiểm tra Tài khoản/Mật khẩu trong config.md'); await notify('❌ **Đăng nhập Azota thất bại** — kiểm tra Tài khoản/Mật khẩu trong config.md'); process.exit(4); }
log('đăng nhập OK' + (li.already ? ' (phiên sẵn có)' : '') + (li.name ? ' — ' + li.name : ''));
await notify(`▶️ **Bắt đầu làm đề** ${cfg.examUrl}\n👤 ${cfg.fullName || '?'} · Lớp ${cfg.className || '?'} · ${cfg.attempts} lượt · mốc ${cfg.minScore} điểm · ~${cfg.minutes} phút/lượt`);

// ---------- chạy từng lượt ----------
const results = [];
for (let k = 1; k <= cfg.attempts; k++) {
  log('=== LƯỢT ' + k + '/' + cfg.attempts + ' ===');
  const st = await A.enterExam(page, { url: cfg.examUrl, password: cfg.examPassword || '', fullName: cfg.fullName || '', className: cfg.className || '' });
  if (st !== 'in_exam') { log('không vào được đề: ' + st); await notify('⚠️ **Không vào được đề** (' + st + '): ' + cfg.examUrl); results.push({ attempt: k, state: st }); if (st === 'wrong_password' || st === 'blocked') break; continue; }
  const t0 = Date.now();
  const qs = await A.extract(page);
  fs.writeFileSync(`${SKILL}/runs/e_${hash || 'exam'}_${k}.json`, JSON.stringify(qs, null, 1));
  log('quét ' + qs.length + ' câu → runs/e_' + (hash || 'exam') + '_' + k + '.json');

  if (!bank) { log('DỪNG: chưa có bank. Nhờ agent đọc file e_...json, viết banks/' + (hash || 'exam') + '.json rồi chạy lại.'); results.push({ attempt: k, state: 'need_bank', nq: qs.length }); break; }

  // khớp câu hỏi theo NỘI DUNG (đề đảo thứ tự mỗi lượt)
  const used = new Set(); const plan = []; const miss = [];
  for (const b of bank) {
    let hit = A.N(b.q) ? qs.findIndex((q) => !used.has(q.idx) && A.N(q.q) === A.N(b.q)) : -1;
    if (hit < 0 && A.N(b.q)) hit = qs.findIndex((q) => !used.has(q.idx) && A.N(q.q).slice(0, 30) === A.N(b.q).slice(0, 30));
    if (hit < 0 && b.type === 'tf') {
      const want = b.rows.map((r) => A.stripL(r.text).slice(0, 30));
      hit = qs.findIndex((q) => !used.has(q.idx) && q.rows.length === want.length && want.every((w) => q.rows.some((r) => A.stripL(r.txt).startsWith(w))));
    }
    if (hit < 0) { miss.push(b.q || '(đúng/sai)'); continue; }
    used.add(qs[hit].idx); plan.push({ dom: qs[hit].idx, ...b });
  }
  log('khớp ' + plan.length + '/' + bank.length + ' câu' + (miss.length ? ' | thiếu: ' + miss.slice(0, 3).join(' / ') : ''));

  const r1 = await A.fillTexts(page, plan);
  const multiGroups = [], tfClicks = [];
  for (const p of plan) {
    const q = qs[p.dom]; if (!q) continue;
    const rowTexts = q.rows.map((r) => A.N(r.txt));
    if (p.type === 'multi') multiGroups.push([p.dom, p.texts.map((t) => rowTexts.findIndex((rt) => rt === A.N(t))).filter((i) => i >= 0)]);
    else if (p.type === 'tf') for (const w of p.rows) {
      const ri = rowTexts.findIndex((rt) => A.stripL(rt).startsWith(A.stripL(w.text).slice(0, 35)));
      if (ri >= 0) tfClicks.push([p.dom, ri, w.val]);
    }
  }
  const mr = multiGroups.length ? await A.setMultiSingle(page, multiGroups) : { ok: 0, errs: [] };
  const tr = tfClicks.length ? await A.setTfSingle(page, tfClicks) : { ok: 0, errs: [] };
  log(`gõ ${r1.typed} · 1 đáp án ${r1.mc} · nhiều đáp án ${mr.ok}/${multiGroups.length} · đúng/sai ${tr.ok}/${tfClicks.length}`);
  const bad = await A.verify(page, plan);
  log('verify: ' + (bad.length ? bad.join(', ') : 'toàn bộ ' + plan.length + ' câu OK'));

  if (DRY) { log('--dry: dừng, KHÔNG nộp'); results.push({ attempt: k, state: 'dry', nq: qs.length, matched: plan.length, verifyBad: bad }); break; }

  const target = Math.max(60, Math.round(cfg.minutes * 60 * 0.85));
  const el = (Date.now() - t0) / 1000;
  if (el < target) { log('chờ ' + Math.round(target - el) + 's (thời gian làm bài ~' + cfg.minutes + ' phút)'); await new Promise((r) => setTimeout(r, (target - el) * 1000)); }

  const res = await A.submit(page, (m) => log('[submit] ' + m));
  const row = { attempt: k, mark: res.mark, right: res.right, time: res.time, nq: qs.length, matched: plan.length, verifyBad: bad, at: new Date().toISOString() };
  results.push(row);
  log('KẾT QUẢ lượt ' + k + ': ' + res.mark + ' điểm | đúng ' + res.right + ' | ' + res.time);
  await notify(`📝 **${hash || cfg.examUrl}** lượt ${k}/${cfg.attempts} — điểm **${res.mark}** | đúng ${res.right} | ${res.time}`);

  if (res.mark != null && res.mark < cfg.minScore) log('⚠️ dưới điểm tối thiểu ' + cfg.minScore + ' → sẽ làm lại (nếu còn lượt)');
  else if (res.mark != null) log('✅ đạt yêu cầu ≥ ' + cfg.minScore);
}

fs.writeFileSync(`${SKILL}/runs/results-${hash || 'exam'}.json`, JSON.stringify({ config: { examUrl: cfg.examUrl, attempts: cfg.attempts, minScore: cfg.minScore, minutes: cfg.minutes }, results }, null, 1));
const ok = results.filter((r) => r.mark != null && r.mark >= cfg.minScore).length;
log('TỔNG: ' + ok + '/' + results.length + ' lượt đạt ≥ ' + cfg.minScore + ' điểm | log: ' + LOGF);
const summary = results.map((r) => `• lượt ${r.attempt}: ${r.mark ?? '?'} điểm` + (r.right ? ` (đúng ${r.right})` : '')).join('\n');
await notify(`${ok === results.length && results.length ? '✅' : '⚠️'} **Xong ${results.length} lượt** — đạt mốc ${cfg.minScore}: **${ok}/${results.length}**\n${summary}\n🔗 ${cfg.examUrl}`);
log('Trình duyệt vẫn MỞ — xem trực tiếp cửa sổ Chromium (profile azota).');
process.exit(0);
