// azota_run.mjs — chạy theo config.md: đăng nhập -> vào đề -> điền đáp án (bank) -> verify -> nộp -> lặp tới khi đủ điểm.
// Dùng:  node scripts/azota_run.mjs [--dry] [--config=...]
//   --dry  : chỉ điền + verify rồi dừng (KHÔNG nộp), dùng để kiểm tra cấu hình/đề
import fs from 'fs';
import * as A from './lib/azota.mjs';
import { loadConfig } from './config.mjs';

const args = process.argv.slice(2);
const DRY = args.includes('--dry');
// Chế độ TEST: không cần giả lập thời gian -> nộp ngay sau khi verify (nhanh nhất có thể)
const FAST = args.includes('--fast') || process.env.AZOTA_FAST === '1';
const INCOGNITO = args.includes('--incognito') || process.env.AZOTA_INCOGNITO === '1';
const argVal = (name, def) => { const a = args.find((x) => x.startsWith('--' + name + '=')); return a ? a.split('=')[1] : def; };
const DURATION = parseInt(argVal('duration', '0'), 10);          // tổng thời gian 1 lượt (giây)
const JITTER = parseInt(argVal('jitter', '50'), 10);             // dao động ± giây
const STRICT = args.includes('--strict');                        // điểm < mốc => dừng, không làm tiếp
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
  try { const r = await A.openBrowser(cfg.examUrl, { incognito: INCOGNITO }); opened = true; log('browser: ' + (r.started ? 'khởi động mới' : 'dùng phiên sẵn có') + (r.extension ? ' + extension' : '') + (INCOGNITO ? ' | ẨN DANH (profile tạm: ' + r.profile + ')' : '')); }
  catch (e) { log('mở browser lỗi (lần ' + (i + 1) + '): ' + e.message); await new Promise((r) => setTimeout(r, 3000)); }
}
if (!opened) { log('KHÔNG mở được Chromium/CDP — kiểm tra AZOTA_PROFILE, AZOTA_PORT'); process.exit(3); }
const { ctx, page } = await A.connect();
log('đã kết nối CDP :' + A.CFG.port + ' | profile ' + A.CFG.profileDir);
const injected = await A.injectScripts(ctx, { antiDevtools: process.env.INJECT_FILE_JS !== '0' });
await A.blockAds(ctx);
if (process.env.AZOTA_VIP_BYPASS !== '0') { try { await A.vipBypass(ctx); log('vip-bypass: MustViewAds=false, CheckVipObject=true'); } catch (e) { log('vip-bypass lỗi'); } }
log('inject: ' + injected.join(', '));

const li = await A.login(ctx, page, cfg).catch((e) => ({ ok: false, err: String(e) }));
if (!li.ok) { log('ĐĂNG NHẬP THẤT BẠI — kiểm tra Tài khoản/Mật khẩu trong config.md'); await notify('❌ **Đăng nhập Azota thất bại** — kiểm tra Tài khoản/Mật khẩu trong config.md'); process.exit(4); }
// --- số lượt: lấy từ chính đề (Azota) thay vì hardcode ---
const AUTO_ATTEMPTS = (process.env.AZOTA_AUTO_ATTEMPTS === '1') || args.includes('--attempts=auto') || !cfg.attempts;
if (AUTO_ATTEMPTS) {
  try {
    await page.goto(cfg.examUrl, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => { });
    await page.waitForTimeout(2500);
    const q = await A.readQuota(page, hash);
    if (q.remaining != null) {
      cfg.attempts = Math.max(1, q.remaining);
      log(`số lượt theo ĐỀ: còn ${q.remaining}/${q.allowed ?? '?'} → sẽ chạy ${cfg.attempts} lượt`);
    } else if (q.allowed) {
      cfg.attempts = Math.max(1, q.allowed);
      log(`số lượt theo đề: cho phép ${q.allowed}`);
    }
    if (q.minutes) cfg.minutes = q.minutes;
    log(`đề: ${q.countQuestion ?? '?'} câu · ${q.minutes ?? '?'} phút · điểm gần nhất ${q.lastMark ?? '—'}`);
  } catch (e) { log('không đọc được số lượt (' + String(e && e.message).slice(0, 80) + '), dùng mặc định ' + cfg.attempts); }
}
log('đăng nhập OK' + (li.already ? ' (phiên sẵn có)' : '') + (li.name ? ' — ' + li.name : ''));
await notify(`▶️ **Bắt đầu làm đề** ${cfg.examUrl}\n👤 ${cfg.fullName || '?'} · Lớp ${cfg.className || '?'} · ${cfg.attempts} lượt · mốc ${cfg.minScore} điểm · ${FAST ? 'chế độ NHANH (nộp ngay)' : '~' + cfg.minutes + ' phút/lượt'}`);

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
  const idOf = (q) => { const m = /ID:\s*(\d+)/.exec(q.label + ' ' + q.q); return m ? m[1] : ''; };
  for (const b of bank) {
    let hit = -1;
    if (b.id) hit = qs.findIndex((q) => !used.has(q.idx) && idOf(q) === String(b.id));   // khớp theo ID câu (chính xác nhất)
    if (hit < 0 && A.N(b.q)) hit = qs.findIndex((q) => !used.has(q.idx) && A.N(q.q) === A.N(b.q));
    if (hit < 0 && A.N(b.q)) hit = qs.findIndex((q) => !used.has(q.idx) && A.N(q.q).slice(0, 30) === A.N(b.q).slice(0, 30));
    if (hit < 0 && A.N(b.q)) {                     // khoá bank bị cắt cụt: chọn câu có tiền tố chung dài nhất
      let best = -1, bl = 0;
      qs.forEach((q) => {
        if (used.has(q.idx)) return;
        const a = A.N(q.q), bq = A.N(b.q);
        let k = 0; while (k < Math.min(a.length, bq.length) && a[k] === bq[k]) k++;
        if (k > bl) { bl = k; best = q.idx; }
      });
      if (bl >= 25) hit = qs.findIndex((q) => q.idx === best);
    }
    if (hit < 0 && b.type === 'tf') {
      const want = b.rows.map((r) => A.stripL(r.text).slice(0, 30));
      hit = qs.findIndex((q) => !used.has(q.idx) && q.rows.length === want.length && want.every((w) => q.rows.some((r) => A.stripL(r.txt).startsWith(w))));
    }
    if (hit < 0) { miss.push(b.q || '(đúng/sai)'); continue; }
    used.add(qs[hit].idx); plan.push({ dom: qs[hit].idx, ...b });
  }
  log('khớp ' + plan.length + '/' + bank.length + ' câu' + (miss.length ? ' | thiếu: ' + miss.slice(0, 3).join(' / ') : ''));

  const r1 = await A.fillTexts(page, plan);
  // chọn lại trắc nghiệm bằng chuột thật (JS click có thể bị Angular bỏ qua)
  const mcList = [];
  for (const p of plan) {
    if (p.type !== 'mc') continue;
    const q = qs[p.dom]; if (!q) continue;
    const soft = (x) => A.N(x);
    let ri = p.markup ? -1 : q.rows.findIndex((r) => soft(r.txt) === soft(p.text));
    if (ri < 0 && p.text) ri = q.rows.findIndex((r) => soft(r.txt).startsWith(soft(p.text).slice(0, 25)));
    if (ri >= 0) mcList.push([p.dom, ri]);
  }
  if (mcList.length) {
    const mr2 = await A.setMcMouse(page, mcList);
    if (mr2.errs.length) log('mc chuột: ' + mr2.ok + '/' + mcList.length + ' | lỗi ' + mr2.errs.slice(0, 4).join(','));
  }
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
  let bad = await A.verify(page, plan);
  if (bad.length) {                        // thử điền lại đúng những câu lỗi (Angular đôi khi bỏ qua click)
    log('verify lỗi lần 1: ' + bad.join(', ') + ' → điền lại');
    const badIdx = new Set(bad.map((x) => parseInt(x, 10) - 1));
    const retry = plan.filter((p) => badIdx.has(p.dom));
    await A.fillTexts(page, retry.filter((p) => p.type === 'fill' || p.type === 'essay' || p.type === 'mc'));
    const mg = [], tf = [];
    for (const p of retry) {
      const q = qs[p.dom]; if (!q) continue;
      const rowTexts = q.rows.map((r) => A.N(r.txt));
      if (p.type === 'multi') mg.push([p.dom, p.texts.map((t) => rowTexts.findIndex((rt) => rt === A.N(t))).filter((i) => i >= 0)]);
      if (p.type === 'tf') for (const w of p.rows) { const ri = rowTexts.findIndex((rt) => A.stripL(rt).startsWith(A.stripL(w.text).slice(0, 35))); if (ri >= 0) tf.push([p.dom, ri, w.val]); }
    }
    if (mg.length) await A.setMultiSingle(page, mg);
    if (tf.length) await A.setTfSingle(page, tf);
    bad = await A.verify(page, plan);
  }
  log('verify: ' + (bad.length ? bad.join(', ') : 'toàn bộ ' + plan.length + ' câu OK'));

  if (DRY) { log('--dry: dừng, KHÔNG nộp'); results.push({ attempt: k, state: 'dry', nq: qs.length, matched: plan.length, verifyBad: bad }); break; }

  // ===== CỔNG KIỂM TRA TRƯỚC KHI NỘP: phải chọn ĐỦ và ĐÚNG đáp án rồi mới nộp =====
  const gateCheck = async (tag) => {
    const pageQs = await A.extract(page);
    const problems = [];
    for (const q of pageQs) {
      const okfilled = await page.evaluate((i) => {
        const q = [...document.querySelectorAll('.azt-question')][i]; if (!q) return false;
        const ta = q.querySelector('textarea');
        if (ta) return ta.value.trim().length > 0;
        return [...q.querySelectorAll('.item-answer button')].some((b) => String(b.className).includes('selected'));
      }, q.idx).catch(() => false);
      if (!okfilled) problems.push('EMPTY:' + (q.idx + 1));
    }
    const mism = await A.verify(page, plan);
    for (const m of mism) problems.push('WRONG:' + m);
    if (problems.length) log('cổng nộp (' + tag + ') CHƯA ĐẠT: ' + problems.slice(0, 8).join(', ') + (problems.length > 8 ? '…' : ''));
    return problems;
  };
  let gateFailed = false;
  for (let pass = 1; pass <= 3; pass++) {
    const probs = await gateCheck('lần ' + pass);
    if (!probs.length) { log('cổng nộp: ĐỦ ' + plan.length + ' câu + ĐÚNG đáp án → cho phép nộp'); break; }
    if (pass === 3) {
      gateFailed = true;
      log('cổng nộp: KHÔNG đạt sau 3 lần → KHÔNG NỘP lượt này');
      results.push({ attempt: k, state: 'gate_failed', problems: probs.slice(0, 10) });
      await notify('⚠️ **Không nộp** (thiếu/sai đáp án ' + probs.length + ' chỗ) ở đề ' + (hash || cfg.examUrl));
      break;
    }
    // sửa: điền text + trắc nghiệm bằng chuột + nhiều đáp án + đúng/sai
    await A.fillTexts(page, plan.filter((x) => x.type === 'fill' || x.type === 'essay' || x.type === 'mc'));
    const pageNow = await A.extract(page);
    const mc = [], mg = [], tf = [];
    for (const p of plan) {
      const q = pageNow.find((x) => x.idx === p.dom); if (!q) continue;
      const rowTexts = q.rows.map((r) => A.N(r.txt));
      if (p.type === 'mc') {
        let ri = p.markup ? -1 : rowTexts.findIndex((rt) => rt === A.N(p.text));
        if (ri < 0 && p.text) ri = rowTexts.findIndex((rt) => rt.startsWith(A.N(p.text).slice(0, 25)));
        if (ri >= 0) mc.push([p.dom, ri]);
      }
      if (p.type === 'multi') mg.push([p.dom, p.texts.map((t) => rowTexts.findIndex((rt) => rt === A.N(t))).filter((i) => i >= 0)]);
      if (p.type === 'tf') for (const w of p.rows) { const ri = rowTexts.findIndex((rt) => A.stripL(rt).startsWith(A.stripL(w.text).slice(0, 35))); if (ri >= 0) tf.push([p.dom, ri, w.val]); }
    }
    if (mc.length) await A.setMcMouse(page, mc);
    if (mg.length) await A.setMultiSingle(page, mg);
    if (tf.length) await A.setTfSingle(page, tf);
    await new Promise((r) => setTimeout(r, 600));
  }
  if (gateFailed) continue;

  let target = FAST ? 0 : Math.max(60, Math.round(cfg.minutes * 60 * 0.85));
  if (DURATION) { const j = JITTER ? Math.round((Math.random() * 2 - 1) * JITTER) : 0; target = Math.max(30, DURATION + j); log('thời gian lượt: ' + target + 's (' + Math.floor(target / 60) + 'm' + (target % 60) + 's, dao động ±' + JITTER + 's)'); }
  const el = (Date.now() - t0) / 1000;
  if (target && el < target) { log('chờ ' + Math.round(target - el) + 's trước khi nộp'); await new Promise((r) => setTimeout(r, (target - el) * 1000)); }
  else if (FAST) log('--fast: nộp ngay — đã dùng ' + Math.round(el) + 's');

  const res = await A.submit(page, (m) => log('[submit] ' + m));
  const row = { attempt: k, mark: res.mark, right: res.right, time: res.time, nq: qs.length, matched: plan.length, verifyBad: bad, at: new Date().toISOString() };
  results.push(row);
  log('KẾT QUẢ lượt ' + k + ': ' + res.mark + ' điểm | đúng ' + res.right + ' | ' + res.time);
  await notify(`📝 **${hash || cfg.examUrl}** lượt ${k}/${cfg.attempts} — điểm **${res.mark}** | đúng ${res.right} | ${res.time}`);

  if (res.mark != null && res.mark < cfg.minScore) {
    log('⚠️ dưới điểm tối thiểu ' + cfg.minScore + ' → ' + (STRICT ? 'DỪNG NGAY (--strict)' : 'sẽ làm lại (nếu còn lượt)'));
    if (STRICT) { await notify('⛔ **Dừng vì điểm dưới mốc**: lượt ' + k + ' được ' + res.mark + ' < ' + cfg.minScore + ' — ' + cfg.examUrl); break; }
  }
  else if (res.mark != null) log('✅ đạt yêu cầu ≥ ' + cfg.minScore);
}

fs.writeFileSync(`${SKILL}/runs/results-${hash || 'exam'}.json`, JSON.stringify({ config: { examUrl: cfg.examUrl, attempts: cfg.attempts, minScore: cfg.minScore, minutes: cfg.minutes }, results }, null, 1));
const ok = results.filter((r) => r.mark != null && r.mark >= cfg.minScore).length;
log('TỔNG: ' + ok + '/' + results.length + ' lượt đạt ≥ ' + cfg.minScore + ' điểm | log: ' + LOGF);
const summary = results.map((r) => `• lượt ${r.attempt}: ${r.mark ?? '?'} điểm` + (r.right ? ` (đúng ${r.right})` : '')).join('\n');
await notify(`${ok === results.length && results.length ? '✅' : '⚠️'} **Xong ${results.length} lượt** — đạt mốc ${cfg.minScore}: **${ok}/${results.length}**\n${summary}\n🔗 ${cfg.examUrl}`);
log('Trình duyệt vẫn MỞ — xem trực tiếp cửa sổ Chromium (profile azota).');
process.exit(0);
