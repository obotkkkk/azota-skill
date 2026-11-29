// apply_bank.mjs — điền đáp án từ bank vào lượt ĐANG làm (khớp theo ID câu), không nộp.
// Dùng: node scripts/apply_bank.mjs [bank.json]
import fs from 'fs';
import * as A from './lib/azota.mjs';

const SKILL = A.SKILL_DIR;
const bankPath = process.argv[2] || `${SKILL}/banks/e9jcvh.json`;
const bank = JSON.parse(fs.readFileSync(bankPath, 'utf8'));
const { page } = await A.connect();

const qs = await A.extract(page);
const idOf = (q) => { const m = /ID:\s*(\d+)/.exec(q.label + ' ' + q.q); return m ? m[1] : ''; };
const used = new Set(); const plan = []; const miss = [];
for (const b of bank) {
  let hit = -1;
  if (b.id) hit = qs.findIndex((q) => !used.has(q.idx) && idOf(q) === String(b.id));
  if (hit < 0 && A.N(b.q)) hit = qs.findIndex((q) => !used.has(q.idx) && A.N(q.q) === A.N(b.q));
  if (hit < 0 && A.N(b.q)) hit = qs.findIndex((q) => !used.has(q.idx) && A.N(q.q).slice(0, 30) === A.N(b.q).slice(0, 30));   // khoá bank bị cắt cụt
  if (hit < 0 && A.N(b.q)) {                                                                                                  // tiền tố chung dài nhất
    let best = -1, bl = 0;
    qs.forEach((q) => {
      if (used.has(q.idx)) return;
      const a = A.N(q.q), bq = A.N(b.q);
      let k = 0; while (k < Math.min(a.length, bq.length) && a[k] === bq[k]) k++;
      if (k > bl) { bl = k; best = q.idx; }
    });
    if (bl >= 25) hit = qs.findIndex((q) => q.idx === best);
  }
  if (hit < 0) { miss.push(b.id || b.q); continue; }
  used.add(qs[hit].idx); plan.push({ dom: qs[hit].idx, ...b });
}
console.log('khớp', plan.length + '/' + bank.length, miss.length ? '| thiếu: ' + miss.slice(0, 5).join(', ') : '');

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
console.log('gõ', r1.typed, '| mc', r1.mc, '| multi', mr.ok + '/' + multiGroups.length, '| tf', tr.ok + '/' + tfClicks.length);
const bad = await A.verify(page, plan);
console.log('verify:', bad.length ? bad.join(', ') : 'toàn bộ ' + plan.length + ' câu OK');
process.exit(0);
