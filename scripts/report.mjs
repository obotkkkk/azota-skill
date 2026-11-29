// report.mjs — tổng hợp báo cáo hoàn chỉnh: điểm từng lượt, thống kê, log, cấu hình.
// Dùng: node scripts/report.mjs [--log=/tmp/run.out] [--hash=35o2dl]
import fs from 'fs';
import path from 'path';
import * as A from './lib/azota.mjs';
import { loadConfig } from './config.mjs';

const SKILL = A.SKILL_DIR;
const args = process.argv.slice(2);
const argVal = (n, d) => { const a = args.find((x) => x.startsWith('--' + n + '=')); return a ? a.split('=')[1] : d; };
const cfg = loadConfig();

function newestLog() {
  const d = path.join(SKILL, 'runs');
  try {
    const f = fs.readdirSync(d).filter((x) => x.startsWith('run-') && x.endsWith('.log')).map((x) => ({ x, t: fs.statSync(path.join(d, x)).mtimeMs }));
    f.sort((a, b) => b.t - a.t);
    return f[0] ? path.join(d, f[0].x) : '';
  } catch (e) { return ''; }
}
const LOG = argVal('log', '') || newestLog();
const EXAM = argVal('exam', '');
if (EXAM) cfg.examUrl = EXAM;
const HASH = argVal('hash', (cfg.examUrl.match(/de-thi\/([a-z0-9]+)/i) || [])[1] || 'exam');

let lines = [];
try { lines = fs.readFileSync(LOG, 'utf8').split('\n').filter(Boolean); } catch (e) { }
const rows = [];
for (const l of lines) {
  const m = /KẾT QUẢ lượt (\d+): ([\d.]+) điểm \| đúng ([\d/]+) \| ([^|]+)$/.exec(l);
  if (m) rows.push({ attempt: +m[1], mark: parseFloat(m[2]), right: m[3], time: m[4].trim(), at: (l.match(/^\[([^\]]+)\]/) || [])[1] || '' });
}
const src = argVal('results', path.join(SKILL, 'runs', 'results-' + HASH + '.json'));
try {
  if (!rows.length && fs.existsSync(src)) {
    JSON.parse(fs.readFileSync(src, 'utf8')).results.forEach((r, i) => { if (r.mark != null) rows.push({ attempt: r.attempt || i + 1, mark: r.mark, right: r.right, time: r.time, at: r.at || '' }); });
  }
} catch (e) { }

const marks = rows.map((r) => r.mark);
const avg = marks.length ? +(marks.reduce((a, b) => a + b, 0) / marks.length).toFixed(2) : null;
const best = marks.length ? Math.max(...marks) : null;
const worst = marks.length ? Math.min(...marks) : null;
const ge95 = rows.filter((r) => r.mark >= 9.5).length;
const ge9 = rows.filter((r) => r.mark >= 9).length;

const md = [];
md.push(`# Báo cáo làm đề Azota — \`${HASH}\``);
md.push('');
md.push(`- **Đề**: ${cfg.examUrl}`);
md.push(`- **Thí sinh**: ${cfg.fullName || '?'} · Lớp ${cfg.className || '?'} · tài khoản \`${cfg.user || '?'}\``);
md.push(`- **Trình duyệt**: Chromium ẩn danh (profile tạm), chặn quảng cáo 2 lớp, chống DevTools, vip-bypass`);
md.push(`- **Cấu hình**: mốc ${cfg.minScore} điểm · ~${cfg.minutes} phút/lượt · số lượt yêu cầu ${cfg.attempts}`);
md.push(`- **Thời điểm báo cáo**: ${new Date().toISOString()}`);
md.push('');
md.push('## Kết quả từng lượt');
md.push('');
md.push('| # | Điểm | Số câu đúng | Thời gian làm bài | Mốc |');
md.push('|---|---|---|---|---|');
for (const r of rows) md.push(`| ${r.attempt} | **${r.mark}** | ${r.right || '—'} | ${r.time || '—'} | ${r.mark >= cfg.minScore ? '✅ đạt' : '⚠️ dưới mốc'} |`);
if (!rows.length) md.push('| — | chưa có lượt nào | — | — | — |');
md.push('');
md.push('## Thống kê');
md.push('');
md.push(`| Chỉ số | Giá trị |`);
md.push(`|---|---|`);
md.push(`| Số lượt đã nộp | **${rows.length}** |`);
md.push(`| Điểm trung bình | **${avg ?? '—'}** |`);
md.push(`| Cao nhất / Thấp nhất | ${best ?? '—'} / ${worst ?? '—'} |`);
md.push(`| Số lượt ≥ 9.5 | **${ge95}/${rows.length}** |`);
md.push(`| Số lượt ≥ 9 | ${ge9}/${rows.length} |`);
md.push('');
md.push('## Cách chạy lại');
md.push('');
md.push('```bash');
md.push('node scripts/azota_run.mjs --incognito \\');
md.push(`  --url=${cfg.examUrl} --bank=banks/${HASH}.json \\`);
md.push(`  --attempts=${cfg.attempts} --duration=115 --jitter=5 --min-score=${cfg.minScore} --strict`);
md.push('```');
md.push('');
md.push(`_Log nguồn: \`${path.basename(LOG || '(không có)')}\`_`);

const out = path.join(SKILL, 'runs', 'report-' + HASH + '.md');
fs.writeFileSync(out, md.join('\n'));
console.log(md.join('\n'));
console.log('\n→ đã ghi: ' + out);

// gửi bản tóm tắt qua Discord
try {
  const n = await import('./notify.mjs');
  const table = rows.map((r) => `• lượt ${r.attempt}: **${r.mark}** (${r.right || '?'})${r.time ? ' · ' + r.time : ''}`).join('\n');
  await n.notify(`📄 **BÁO CÁO ĐỀ ${HASH}**\n👤 ${cfg.fullName || '?'} · Lớp ${cfg.className || '?'}\n\n${table || '(chưa có lượt)'}\n\n📊 Số lượt: **${rows.length}** · TB **${avg ?? '—'}** · cao nhất **${best ?? '—'}** · ≥9.5: **${ge95}/${rows.length}**\n🔗 ${cfg.examUrl}`);
} catch (e) { console.log('discord lỗi'); }
process.exit(0);
