// lib/azota.mjs — lõi tự động hoá Azota: profile Chromium 'azota', chặn quảng cáo, 4 dạng câu hỏi.
// Không phụ thuộc playwright-cli: tìm playwright-core ở nhiều vị trí, hoặc dùng bản cài trong package.json.
import { spawn } from 'child_process';
import fs from 'fs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PW_CANDIDATES = [
  'playwright-core',
  '/home/jok/.config/nvm/versions/node/v22.23.5/lib/node_modules/@playwright/cli/node_modules/playwright-core/index.js',
  '/usr/lib/node_modules/playwright-core/index.js',
];
export async function loadPW() {
  for (const p of PW_CANDIDATES) {
    try { const m = await import(p); return (m.default || m); } catch (e) { }
  }
  throw new Error('Thiếu playwright-core — chạy: npm i playwright-core');
}

export const CFG = {
  profileDir: process.env.AZOTA_PROFILE || '/home/jok/Desktop/freeai/work/azota/ud_azota',
  port: parseInt(process.env.AZOTA_PORT || '9333', 10),
  chromium: process.env.AZOTA_CHROMIUM || '/usr/lib/chromium/chromium',
};
export const SKILL_DIR = new URL('..', import.meta.url).pathname.replace(/\/scripts\/$/, '');

// ---------- khởi động / kết nối trình duyệt ----------
async function cdpAlive(port) {
  for (let i = 0; i < 3; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); if (r.ok) return true; } catch (e) { }
    await sleep(400);
  }
  return false;
}

function extPath(profileDir) {
  // Adblock Plus đi kèm profile 'azota' (nếu có) — nạp bằng --load-extension
  try {
    const base = `${profileDir.replace(/\/Default$/, '')}/Default/Extensions/cfhdojbkjhnklbpkdaibdccddilifddb`;
    const v = fs.readdirSync(base)[0];
    return `${base}/${v}`;
  } catch (e) { return ''; }
}

export async function openBrowser(url = 'https://azota.vn/vi') {
  if (await cdpAlive(CFG.port)) return { started: false };
  const args = [
    `--user-data-dir=${CFG.profileDir}`, `--remote-debugging-port=${CFG.port}`,
    '--password-store=basic', '--no-first-run', '--no-default-browser-check',
    '--no-sandbox', '--disable-dev-shm-usage', '--enable-remote-extensions',
    '--window-size=1300,900', url,
  ];
  const ext = extPath(CFG.profileDir);
  if (ext) args.splice(6, 0, `--load-extension=${ext}`);
  // Màn hình ảo: AZOTA_DISPLAY, mặc định dùng :99 nếu có (không cần màn hình thật)
  const disp = process.env.AZOTA_DISPLAY || (fs.existsSync('/tmp/.X11-unix/X99') ? ':99' : '');
  const env = { ...process.env };
  if (disp) env.DISPLAY = disp;
  const child = spawn(CFG.chromium, args, { detached: true, stdio: 'ignore', env });
  child.unref();
  for (let i = 0; i < 120; i++) { await sleep(500); if (await cdpAlive(CFG.port)) break; }
  if (!await cdpAlive(CFG.port)) throw new Error('Không mở được CDP trên cổng ' + CFG.port);
  // tiện ích có thể mở tab URL rỗng -> Playwright connectOverCDP sẽ treo, phải đóng
  await sleep(1500);
  try {
    const list = await (await fetch(`http://127.0.0.1:${CFG.port}/json/list`)).json();
    for (const t of list) if (t.type === 'page' && !t.url) await fetch(`http://127.0.0.1:${CFG.port}/json/close/${t.id}`).catch(() => { });
  } catch (e) { }
  return { started: true, extension: !!ext };
}

// Đóng các tab "trắng" (URL rỗng) — thường do tiện ích tự mở; nếu còn, connectOverCDP sẽ TREO
async function closeBlankTabs(port = CFG.port) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const pages = list.filter((t) => t.type === 'page');
    const blanks = pages.filter((t) => !t.url);
    if (!blanks.length) return;
    // Nếu tab trắng là tab DUY NHẤT, đóng nó sẽ làm Chromium thoát -> tạo tab giữ chỗ trước (PUT từ Chrome 111)
    if (!pages.some((t) => t.url)) {
      try { await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' }); } catch (e) { }
      await sleep(600);
    }
    for (const t of blanks) await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`).catch(() => { });
  } catch (e) { }
}

export async function connect() {
  const pwc = await loadPW();
  await closeBlankTabs();
  await sleep(300);
  let browser;
  for (let i = 0; i < 3; i++) {
    try { browser = await pwc.chromium.connectOverCDP(`http://127.0.0.1:${CFG.port}`, { timeout: 45000 }); break; }
    catch (e) { await closeBlankTabs(); await sleep(1200); }
  }
  if (!browser) throw new Error('connectOverCDP thất bại (thử đóng tab rỗng / khởi động lại browser)');
  const ctx = browser.contexts()[0] || (await browser.newContext());
  const page = ctx.pages().find((p) => !/devtools|adblockplus/.test(p.url())) || (await ctx.newPage());
  page.setDefaultTimeout(20000);
  page.on('dialog', (d) => d.accept().catch(() => { }));          // Azota hỏi "rời trang thi?"
  return { browser, ctx, page };
}

export async function injectScripts(ctx, { antiDevtools = true } = {}) {
  const dir = `${SKILL_DIR}/scripts`;
  const files = ['adblock_elem.js', 'nofocus.js'];
  if (antiDevtools) files.push('file.js');
  const done = [];
  for (const f of files) { try { await ctx.addInitScript({ path: `${dir}/${f}` }); done.push(f); } catch (e) { } }
  return done;
}

export async function blockAds(ctx) {
  const bad = /(googlesyndication|doubleclick|googleadservices|adservice|pagead2|aanetwork|adsystem|adnxs|criteo|taboola|outbrain|facebook\.net\/tr|shopee|susercontent\.com\/file|azt_shopie_ads|pubmatic|rubiconproject|smartadserver|yieldmo|amazon-adsystem)/i;
  await ctx.route('**/*', (route) => bad.test(route.request().url()) ? route.abort().catch(() => { }) : route.continue().catch(() => { })).catch(() => { });
}

export const killAds = (page) => page.evaluate(() => {
  document.querySelectorAll('[class*="aanetwork"],[class*="azt_shopie_ads"],[class*="azt-ads"],[id*="azota-noserver-popup"],[class*="ad-slot"],ins.adsbygoogle,iframe[src*="ads"]').forEach((e) => e.remove());
}).catch(() => { });

export const text = (page) => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').trim()).catch(() => '');

export async function clickBtn(page, name) {
  return page.evaluate((n) => {
    const bs = [...document.querySelectorAll('button')].filter((b) => b.offsetParent !== null && (b.innerText || '').toLowerCase().includes(n.toLowerCase()));
    if (!bs.length) return false; bs[0].click(); return true;
  }, name).catch(() => false);
}

// ---------- đăng nhập ----------
export async function login(ctx, page, { user, pass }) {
  const st = async () => {
    for (let i = 0; i < 3; i++) {
      try {
        return await page.evaluate(() => {
          let o = {}; try { o = JSON.parse(localStorage.getItem('user_obj') || '{}'); } catch (e) { }
          return { tok: !!localStorage.getItem('user_token'), phone: o.phone || '', name: o.fullName || '', url: location.href };
        });
      } catch (e) { await sleep(900); }   // trang đang điều hướng
    }
    return { tok: false, phone: '', name: '', url: page.url() };
  };
  const cur = await st();
  if (cur.tok) return { ok: true, already: true, name: cur.name };   // còn token = còn phiên

  // chưa có phiên: đăng nhập mới
  for (let round = 0; round < 3; round++) {
    await page.goto('https://azota.vn/vi/auth/login', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => { });
    const ready = await page.locator('input[type=password]').first().waitFor({ timeout: 12000 }).then(() => true).catch(() => false);
    if (!ready) { await sleep(1500); continue; }
    const phone = page.locator('input[placeholder*="số điện thoại"], input[type=tel]').first();
    if (await phone.count().catch(() => 0)) await phone.fill(user).catch(() => { });
    await page.locator('input[type=password]').first().fill(pass).catch(() => { });
    await sleep(250);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).last().click().catch(() => { });
    for (let i = 0; i < 12; i++) {                        // chờ token xuất hiện
      await sleep(2000);
      const s2 = await st();
      if (s2.tok) return { ok: true, already: false, name: s2.name };
    }
  }
  return { ok: false };
}

// ---------- vào đề: xử lý mật khẩu / thông tin thí sinh / giám sát ----------
export async function enterExam(page, { url, password = '', fullName = '', className = '' }) {
  for (let round = 0; round < 10; round++) {
    if (!/take-test/.test(page.url())) {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => { });
      await sleep(2500); await killAds(page);
    }
    for (let i = 0; i < 30; i++) {
      const t = await text(page);
      if (/take-test/.test(page.url())) {
        if (t.includes('Tôi đã hiểu')) { await clickBtn(page, 'Tôi đã hiểu'); await sleep(1200); continue; }
        if (t.includes('Giám Sát')) { if (await clickBtn(page, 'Xác nhận')) { await sleep(1800); continue; } }
        if (await page.locator('.azt-question textarea, .azt-question .item-answer').first().count().catch(() => 0)) return 'in_exam';
        await sleep(600); continue;
      }
      if (t.includes('Nộp bài')) return 'in_exam';
      // form thông tin thí sinh / mật khẩu đề
      const nInputs = await page.locator('input').count().catch(() => 0);
      if (nInputs) {
        await page.evaluate(({ fullName, className, password }) => {
          const set = (el, v) => {
            Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(el, v);
            el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
          };
          document.querySelectorAll('input').forEach((el) => {
            if (el.offsetParent === null) return;
            let p = el.closest('div'), lbl = '';
            for (let k = 0; k < 5 && p; k++) {
              const cand = [...p.children].filter((c) => c !== el && !c.contains(el));
              if (cand.length) { lbl = cand[0].textContent.trim(); break; }
              p = p.parentElement;
            }
            if (/Họ và tên|Họ tên/i.test(lbl) && !el.value) set(el, fullName);
            else if (/^Lớp/i.test(lbl) && !el.value) set(el, className);
            else if (/Mật khẩu/i.test(lbl) && !el.value) set(el, password);
          });
        }, { fullName, className, password }).catch(() => { });
        await sleep(300);
        if (await clickBtn(page, 'Xác nhận')) { await sleep(2500); continue; }
      }
      if (t.includes('Bắt đầu thi')) { await clickBtn(page, 'Bắt đầu thi'); await sleep(2500); continue; }
      if (/sai mật khẩu|không đúng/i.test(t)) return 'wrong_password';
      if (/hết lượt|quá đông học sinh|quá thời gian/i.test(t)) return 'blocked';
      await sleep(800);
    }
  }
  return 'failed';
}

// ---------- quét đề ----------
export async function extract(page) {
  await page.evaluate(async () => {
    const h = document.body.scrollHeight;
    for (let y = 0; y < h; y += 800) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); }
    window.scrollTo(0, 0); await new Promise((r) => setTimeout(r, 120));
  }).catch(() => { });
  return page.evaluate(() => [...document.querySelectorAll('.azt-question')].map((q, i) => {
    const lbl = q.querySelector('.question-standalone-label');
    const t = q.querySelector('azt-dynamic-hook[aztstudenthighlight=content]');
    const rows = [...q.querySelectorAll('.item-answer')].map((r) => {
      const bs = [...r.querySelectorAll('button')];
      const c = r.querySelector('.answer-content');
      return { n: bs.length, sel: bs.map((b) => String(b.className).includes('selected-answer')), txt: c ? c.innerText.replace(/\s+/g, ' ').trim() : '' };
    });
    return {
      idx: i, label: lbl ? lbl.textContent.replace(/\s+/g, ' ').trim() : '',
      q: t ? t.innerText.replace(/\s+/g, ' ').trim() : (q.innerText || '').replace(/\s+/g, ' ').trim(),
      hasEssay: !!q.querySelector('textarea'), rows,
    };
  })).catch(() => []);
}

// ---------- điền đáp án ----------
export const N = (s) => (s || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
export const stripL = (s) => N(s).replace(/^[a-d]\)\s*/, '');

export async function fillTexts(page, plan) {
  return page.evaluate((plan) => {
    const qs = [...document.querySelectorAll('.azt-question')];
    const setv = (el, v) => {
      const proto = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
      el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    const N = (s) => (s || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
    let typed = 0, mc = 0; const errs = [];
    for (const p of plan) {
      const q = qs[p.dom]; if (!q) { errs.push('noq' + (p.dom + 1)); continue; }
      if (p.type === 'fill' || p.type === 'essay') {
        const ta = q.querySelector('textarea') || q.querySelector('input[type=text]');
        if (!ta) { errs.push('notext' + (p.dom + 1)); continue; }
        setv(ta, p.value); ta.blur(); typed++;
      } else if (p.type === 'mc') {
        const rows = [...q.querySelectorAll('.item-answer')];
        const hit = rows.findIndex((r) => N((r.querySelector('.answer-content') || r).innerText) === N(p.text));
        if (hit < 0) { errs.push('nomc' + (p.dom + 1)); continue; }
        const btn = rows[hit].querySelector('button');
        if (btn && !String(btn.className).includes('selected')) { btn.scrollIntoView({ block: 'center' }); btn.click(); mc++; }
      }
    }
    return { typed, mc, errs };
  }, plan).catch((e) => ({ typed: 0, mc: 0, errs: ['eval:' + String(e).slice(0, 40)] }));
}

export async function setMultiSingle(page, groups) {
  const sel = (qi) => page.evaluate((qi) => {
    const q = [...document.querySelectorAll('.azt-question')][qi]; if (!q) return null;
    return [...q.querySelectorAll('.item-answer')].map((r) => { const b = r.querySelector('button'); return b ? String(b.className).includes('selected') : null; });
  }, qi).catch(() => null);
  const box = (qi, ri) => page.evaluate(([qi, ri]) => {
    const q = [...document.querySelectorAll('.azt-question')][qi];
    const r = q && [...q.querySelectorAll('.item-answer')][ri];
    const b = r && r.querySelector('button'); if (!b) return null;
    try { b.scrollIntoView({ block: 'center' }); } catch (e) { }
    const k = b.getBoundingClientRect(); return { x: k.x + k.width / 2, y: k.y + k.height / 2 };
  }, [qi, ri]).catch(() => null);
  let ok = 0; const errs = [];
  for (const [qi, want] of groups) {
    let done = false;
    for (let t = 0; t < 8 && !done; t++) {
      const st = await sel(qi); if (!st) { errs.push('noq' + qi); break; }
      const wrong = st.map((v, i) => ({ v, i })).filter(({ v, i }) => v !== want.includes(i));
      if (!wrong.length) { done = true; ok++; break; }
      const b = await box(qi, wrong[0].i); if (!b) { errs.push('nobox' + qi); break; }
      await page.mouse.click(b.x, b.y); await sleep(110);
    }
    if (!done && !errs.length) errs.push('multi' + qi);
  }
  return { ok, errs };
}

export async function setTfSingle(page, clicks) {
  const st = (qi, ri) => page.evaluate(([qi, ri]) => {
    const q = [...document.querySelectorAll('.azt-question')][qi];
    const row = q && [...q.querySelectorAll('.item-answer')][ri]; if (!row) return null;
    return [...row.querySelectorAll('button')].map((b) => { try { b.scrollIntoView({ block: 'center' }); } catch (e) { } const r = b.getBoundingClientRect(); return { s: String(b.className).includes('selected'), x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  }, [qi, ri]).catch(() => null);
  let ok = 0; const errs = [];
  for (const [qi, ri, bi] of clicks) {
    let done = false;
    for (let t = 0; t < 5 && !done; t++) {
      const s = await st(qi, ri); if (!s || s.length !== 2) { errs.push('norow' + qi + '_' + ri); break; }
      const other = 1 - bi;
      if (s[bi].s && !s[other].s) { done = true; break; }
      const pickIdx = s[other].s ? other : bi;      // bỏ ý sai trước, sau đó chọn ý đúng
      await page.mouse.click(s[pickIdx].x, s[pickIdx].y); await sleep(120);
    }
    if (done) ok++; else errs.push('tf' + qi + '_' + ri);
  }
  return { ok, errs };
}

export async function verify(page, plan) {
  return page.evaluate((plan) => {
    const qs = [...document.querySelectorAll('.azt-question')];
    const N = (s) => (s || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
    const strip = (s) => N(s).replace(/^[a-d]\)\s*/, '');
    const out = [];
    for (const p of plan) {
      const q = qs[p.dom]; if (!q) { out.push((p.dom + 1) + ':noq'); continue; }
      if (p.type === 'fill' || p.type === 'essay') {
        const ta = q.querySelector('textarea') || q.querySelector('input[type=text]');
        if (!ta || N(ta.value) !== N(p.value)) out.push((p.dom + 1) + ':text');
      } else if (p.type === 'mc') {
        const rows = [...q.querySelectorAll('.item-answer')];
        const sel = rows.filter((r) => { const b = r.querySelector('button'); return b && String(b.className).includes('selected'); });
        if (sel.length !== 1 || N((sel[0].querySelector('.answer-content') || sel[0]).innerText) !== N(p.text)) out.push((p.dom + 1) + ':mc');
      } else if (p.type === 'multi') {
        [...q.querySelectorAll('.item-answer')].forEach((r) => {
          const t = N((r.querySelector('.answer-content') || r).innerText);
          const b = r.querySelector('button'); if (!b) return;
          if (String(b.className).includes('selected') !== p.texts.some((x) => N(x) === t)) out.push((p.dom + 1) + ':multi');
        });
      } else if (p.type === 'tf') {
        const rows = [...q.querySelectorAll('.item-answer')];
        for (const w of p.rows) {
          const ri = rows.findIndex((r) => strip(r.innerText).startsWith(strip(w.text).slice(0, 35)));
          const bs = ri < 0 ? [] : [...rows[ri].querySelectorAll('button')];
          const sel = [0, 1].map((i) => bs[i] && String(bs[i].className).includes('selected'));
          if (!(sel[w.val] && !sel[1 - w.val])) out.push((p.dom + 1) + ':tf' + ri);
        }
      }
    }
    return [...new Set(out)];
  }, plan).catch(() => ['verify-eval-error']);
}

// ---------- nộp bài ----------
export async function submit(page, log = () => { }) {
  const readResult = async () => {
    const t = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ');
    const m = /Điểm(?:\s*trắc nghiệm)?\s*của bạn\s*:?\s*([\d.,]+)/.exec(t);
    const n = /Số câu trắc nghiệm đúng\s*:?\s*(\d+)\s*\/\s*(\d+)/.exec(t);
    const sec = /Thời gian làm bài\s*:?\s*(\d+\s*phút\s*\d+\s*giây|\d+\s*giây)/.exec(t);
    if (m) return { mark: parseFloat(m[1].replace(',', '.')), right: n ? n[1] + '/' + n[2] : null, time: sec ? sec[1] : null, url: page.url() };
    return null;
  };
  const overlay = () => page.evaluate(() => {
    const ov = document.querySelector('.cdk-overlay-container');
    const bs = [...document.querySelectorAll('.cdk-overlay-container button')].filter((b) => b.offsetParent !== null);
    return { txt: ov ? ov.innerText.replace(/\s+/g, ' ').trim().slice(0, 160) : '', btns: bs.map((b) => { const r = b.getBoundingClientRect(); return { t: (b.innerText || '').replace(/\s+/g, ' ').trim(), x: r.x + r.width / 2, y: r.y + r.height / 2 }; }) };
  });
  for (let step = 0; step < 10; step++) {
    const r = await readResult(); if (r) return r;
    const d = await overlay();
    const cands = d.btns.filter((b) => b.t && !/^hủy$/i.test(b.t));
    const pick = cands.find((b) => /^nộp bài$/i.test(b.t)) || cands.find((b) => /nộp bài|xác nhận|đồng ý|gửi bài/i.test(b.t)) || cands[cands.length - 1];
    if (pick) { log('modal "' + d.txt.slice(0, 60) + '" → "' + pick.t + '"'); await page.mouse.click(pick.x, pick.y); await sleep(2600); continue; }
    log('bấm nút Nộp bài trên thanh công cụ');
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^Nộp bài/.test(x.innerText.trim()) && !x.closest('.cdk-overlay-container')); if (b) b.click(); });
    await sleep(2600);
  }
  return (await readResult()) || { mark: null, url: page.url() };
}
