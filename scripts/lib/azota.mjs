// lib/azota.mjs — lõi tự động hoá Azota: profile Chromium 'azota', chặn quảng cáo, 4 dạng câu hỏi.
// Không phụ thuộc playwright-cli: tìm playwright-core ở nhiều vị trí, hoặc dùng bản cài trong package.json.
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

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

export async function openBrowser(url = 'https://azota.vn/vi', opts = {}) {
  const incognito = !!opts.incognito;
  if (incognito) CFG.profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'azota-incog-'));
  if (await cdpAlive(CFG.port)) return { started: false, incognito, profile: CFG.profileDir };
  const args = [
    `--user-data-dir=${CFG.profileDir}`, `--remote-debugging-port=${CFG.port}`,
    '--password-store=basic', '--no-first-run', '--no-default-browser-check',
    '--no-sandbox', '--disable-dev-shm-usage', '--enable-remote-extensions',
    '--window-size=1300,900', url,
  ];
  let ext = '';
  if (incognito) args.splice(6, 0, '--incognito');
  else { ext = extPath(CFG.profileDir); if (ext) args.splice(6, 0, `--load-extension=${ext}`); }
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

// Bỏ chặn VIP / "xem quảng cáo để làm bài": giả lập đã VIP + không cần xem ads.
// Gốc rễ: FrontExam/MustViewAds -> data=true và FrontVip/CheckVipObject -> data=false là lý do
// Azota chặn khi đề đông học sinh. Chặn ở tầng network nên UI đi thẳng vào bài.
export async function vipBypass(ctx) {
  const json = (obj) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(obj) });
  const okData = (d) => ({ version: 'v1.0', success: 1, code: 200, message: 'successful', detailMessage: '', errorCode: null, data: d, new_user: null });
  await ctx.route('**/api/FrontExam/MustViewAds*', (r) => r.fulfill(json(okData(false))).catch(() => { })).catch(() => { });
  await ctx.route('**/api/FrontVip/CheckVipObject*', (r) => r.fulfill(json(okData(true))).catch(() => { })).catch(() => { });
  await ctx.route('**/api/VipPackage/GetMyPackage*', (r) => r.fulfill(json(okData({
    obj: {
      vipPackage: null, vipSubscriptionObj: null, subscriptionHistories: [], userConfig: null, showInvoice: false,
      isVipTeacher: false, isVipStudent: true, isVipStudentByTeacher: true, id: 0, packageType: 'VIP', userId: 0, packageId: 0,
      startTime: '2026-01-01T00:00:00', endTime: '2099-01-01T00:00:00', createdAt: '2026-01-01T00:00:00',
    },
  }))).catch(() => { })).catch(() => { });
  return true;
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
  const sameUser = cur.tok && (!cur.phone || String(cur.phone) === String(user));
  if (sameUser) return { ok: true, already: true, name: cur.name };  // còn token + đúng tài khoản
  if (cur.tok && !sameUser) {                                        // đang đăng nhập tài khoản khác -> đăng xuất
    await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch (e) { } }).catch(() => { });
    await ctx.clearCookies().catch(() => { });
  }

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

// Click bằng chuột thật (cần cho nút trong .cdk-overlay-container / Material dialog)
export async function clickBtnMouse(page, name) {
  const box = await page.evaluate((n) => {
    const bs = [...document.querySelectorAll('button')].filter((b) => b.offsetParent !== null && (b.innerText || '').toLowerCase().includes(n.toLowerCase()));
    const b = bs[bs.length - 1];        // nút trong dialog thường nằm sau
    if (!b) return null;
    try { b.scrollIntoView({ block: 'center' }); } catch (e) { }
    const r = b.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }, name).catch(() => null);
  if (!box) return false;
  await page.mouse.click(box.x, box.y);
  return true;
}

// Điền form "Vui lòng nhập thêm thông tin để bắt đầu bài thi"
export async function fillStartForm(page, { password = '', fullName = '', className = '' }) {
  return page.evaluate(({ password, fullName, className }) => {
    const set = (el, v) => {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(el, v);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    const inputs = [...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null && i.type !== 'checkbox' && i.type !== 'radio');
    const labelOf = (el) => {
      let p = el.parentElement;
      for (let k = 0; k < 4 && p; k++) {
        const lb = p.querySelector('label');
        if (lb && lb.innerText.trim()) return lb.innerText.replace(/\s+/g, ' ').trim().toLowerCase();
        p = p.parentElement;
      }
      p = el.parentElement;
      for (let k = 0; k < 4 && p; k++) {
        const t = (p.innerText || '').replace(/\s+/g, ' ').trim();
        if (t) return t.toLowerCase();
        p = p.parentElement;
      }
      return '';
    };
    const done = [];
    inputs.forEach((el, idx) => {
      const lbl = labelOf(el);
      let v = null;
      if (/mật khẩu|mat khau|password/.test(lbl)) v = password;
      else if (/họ|lớp|tên|ten|class/ .test(lbl) && /họ/.test(lbl)) v = fullName;
      else if (/^lớp|lớp/.test(lbl)) v = className;
      if (v === null) {                        // fallback: 2 ô = [Họ tên, Lớp]; 3 ô = [Mật khẩu, Họ tên, Lớp]
        const n = inputs.length;
        if (n >= 3) v = idx === 0 ? password : idx === 1 ? fullName : className;
        else v = idx === 0 ? fullName : className;
      }
      if (v !== null && v !== undefined) { set(el, String(v)); done.push(idx + '=' + String(v).slice(0, 12)); }
    });
    return done;
  }, { password, fullName, className }).catch(() => []);
}

// Đọc "số lượt làm đề của bạn" từ chính Azota (không hardcode)
export async function readQuota(page, hash) {
  for (let i = 0; i < 8; i++) {                       // chờ trang đề render xong
    const t0 = await text(page);
    if (/Mã đề thi|Số lượt làm đề|Bắt đầu thi|hết lượt/i.test(t0)) break;
    await sleep(1200);
  }
  const api = await page.evaluate(async (h) => {
    try {
      const tok = localStorage.getItem('user_token') || '';
      const r = await fetch(`https://azt-testbank-api.azota.vn/api/FrontExam/GetExamObj?hashId=${h}`, { headers: { Authorization: 'Bearer ' + tok } });
      const j = await r.json(); const d = j.data || {};
      return {
        allowed: d.examObj ? (d.examObj.isTakeTestOnce ?? null) : null,
        countQuestion: d.examObj ? d.examObj.countQuestion : null,
        minutes: d.examObj ? d.examObj.minutes : null,
        lastMark: d.lastExamResultObj ? d.lastExamResultObj.mark : null,
      };
    } catch (e) { return { err: String(e) }; }
  }, hash).catch(() => ({}));
  const t = await text(page);
  // UI Azota: "Số lượt làm đề của bạn 20/20 lượt" -> còn 20 / cho phép 20
  const pair = /Số lượt làm đề của bạn\s*(\d+)\s*\/\s*(\d+)/i.exec(t);
  const single = (/Số lượt làm đề của bạn\s*(\d+)/i.exec(t) || [])[1] || (/còn\s*(\d+)\s*lượt/i.exec(t) || [])[1] || null;
  const remaining = pair ? parseInt(pair[1], 10) : (single ? parseInt(single, 10) : null);
  const allowed = pair ? parseInt(pair[2], 10) : (api.allowed ?? remaining);
  return { remaining, allowed, countQuestion: api.countQuestion, minutes: api.minutes, lastMark: api.lastMark };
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
        if (/Vui lòng nhập thêm thông tin/.test(t)) {         // form Họ tên / Lớp / Mật khẩu bài thi
          await fillStartForm(page, { password, fullName, className });
          await sleep(500);
          if (await clickBtnMouse(page, 'Xác nhận')) { await sleep(3000); continue; }
        }
        if (t.includes('Tôi đã hiểu')) { await clickBtnMouse(page, 'Tôi đã hiểu'); await sleep(1200); continue; }
        if (t.includes('Giám Sát')) { if (await clickBtnMouse(page, 'Xác nhận')) { await sleep(2200); continue; } }
        if (await page.locator('.azt-question textarea, .azt-question .item-answer').first().count().catch(() => 0)) return 'in_exam';
        await sleep(600); continue;
      }
      if (t.includes('Nộp bài')) return 'in_exam';
      // form thông tin thí sinh / mật khẩu đề
      if (/Vui lòng nhập thêm thông tin|Mật khẩu bài thi/i.test(t)) {
        const filled = await fillStartForm(page, { password, fullName, className });
        await sleep(400);
        if (await clickBtnMouse(page, 'Xác nhận')) { await sleep(3000); continue; }
      }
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
        const soft = (x) => (x || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"');
        const tight = (x) => soft(x).replace(/[^a-z0-9<>\/\-_.]/g, '');
        const want = soft(p.text);
        let hit = -1;
        if (p.markup) {                                    // câu mà text các phương án giống nhau -> chọn theo HTML
          hit = rows.findIndex((r) => ((r.querySelector('.answer-content') || r).innerHTML || '').includes(p.markup));
        }
        if (hit < 0) hit = rows.findIndex((r) => soft((r.querySelector('.answer-content') || r).innerText) === want);
        if (hit < 0) hit = rows.findIndex((r) => tight((r.querySelector('.answer-content') || r).innerText) === tight(want));   // bỏ khác biệt dấu cách/entity
        if (hit < 0) {                                                                                                          // cuối cùng: tiền tố chung dài nhất
          let best = -1, bl = 0;
          rows.forEach((r, i) => {
            const t = tight((r.querySelector('.answer-content') || r).innerText);
            let k = 0; while (k < Math.min(t.length, tight(want).length) && t[k] === tight(want)[k]) k++;
            if (k > bl) { bl = k; best = i; }
          });
          if (bl >= Math.max(8, Math.floor(tight(want).length * 0.6))) hit = best;
        }
        if (hit < 0) { errs.push('nomc' + (p.dom + 1)); continue; }
        const btn = rows[hit].querySelector('button');
        if (btn && !String(btn.className).includes('selected')) { btn.scrollIntoView({ block: 'center' }); btn.click(); mc++; }
      }
    }
    return { typed, mc, errs };
  }, plan).catch((e) => ({ typed: 0, mc: 0, errs: ['eval:' + String(e).slice(0, 40)] }));
}

// Chọn trắc nghiệm 1 đáp án bằng CHUỘT THẬT (một số đề Angular bỏ qua click JS)
export async function setMcMouse(page, clicks) {
  // clicks: [[questionIdx, optionIdx], ...]
  const box = (qi, ri) => page.evaluate(([qi, ri]) => {
    const q = [...document.querySelectorAll('.azt-question')][qi];
    const r = q && [...q.querySelectorAll('.item-answer')][ri];
    const b = r && r.querySelector('button');
    if (!b) return null;
    try { b.scrollIntoView({ block: 'center' }); } catch (e) { }
    const k = b.getBoundingClientRect();
    return { x: k.x + k.width / 2, y: k.y + k.height / 2, sel: String(b.className).includes('selected') };
  }, [qi, ri]).catch(() => null);
  let ok = 0; const errs = [];
  for (const [qi, ri] of clicks) {
    let done = false;
    for (let t = 0; t < 3 && !done; t++) {
      const b = await box(qi, ri);
      if (!b) { errs.push('nobox' + qi); break; }
      if (b.sel) { done = true; ok++; break; }
      await page.mouse.click(b.x, b.y);
      await sleep(110);
    }
    if (!done && !errs.some((e) => e.endsWith(String(qi)))) errs.push('mc' + qi);
  }
  return { ok, errs };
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
    let r = null;
    for (let t = 0; t < 3; t++) {                       // trang có thể đang điều hướng -> thử lại
      try { r = await readResult(); break; } catch (e) { await sleep(1500); }
    }
    if (r) return r;
    // đôi khi trang kết quả cần thời gian mới render điểm: thử tải lại vài lần trước khi bấm lại
    if (step === 6 || step === 8) { await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => { }); await sleep(6000); const r2 = await readResult(); if (r2) return r2; }
    let d = { txt: '', btns: [] };
    for (let t = 0; t < 3; t++) { try { d = await overlay(); break; } catch (e) { await sleep(1200); } }
    const cands = d.btns.filter((b) => b.t && !/^hủy$/i.test(b.t));
    const pick = cands.find((b) => /^nộp bài$/i.test(b.t)) || cands.find((b) => /nộp bài|xác nhận|đồng ý|gửi bài/i.test(b.t)) || cands[cands.length - 1];
    if (pick) { log('modal "' + d.txt.slice(0, 60) + '" → "' + pick.t + '"'); await page.mouse.click(pick.x, pick.y); await sleep(2600); continue; }
    log('bấm nút Nộp bài trên thanh công cụ');
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^Nộp bài/.test(x.innerText.trim()) && !x.closest('.cdk-overlay-container')); if (b) b.click(); });
    await sleep(2600);
  }
  return (await readResult()) || { mark: null, url: page.url() };
}
