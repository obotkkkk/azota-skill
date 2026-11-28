// config.mjs — đọc/ghi file cấu hình dạng Markdown (bảng hoặc "khoá: giá trị").
import fs from 'fs';

export const DEFAULT_CONFIG = `# Cấu hình làm đề Azota

> Sửa trực tiếp file này rồi chạy: \`node scripts/azota_run.mjs\`
> Bỏ trống một dòng nếu không dùng.

| Trường | Giá trị |
|---|---|
| Tài khoản |  |
| Mật khẩu |  |
| Họ và tên |  |
| Lớp |  |
| Link bài thi |  |
| Mật khẩu bài thi |  |
| Số lần làm | 1 |
| Điểm tối thiểu | 0 |
| Thời gian làm bài (phút) | 20 |
| File đáp án |  |
| Gửi Discord | 0 |
`;

const ALIAS = {
  'tài khoản': 'user', 'tai khoan': 'user', 'số điện thoại': 'user', 'phone': 'user', 'username': 'user',
  'mật khẩu': 'pass', 'mat khau': 'pass', 'password': 'pass',
  'họ và tên': 'fullName', 'ho va ten': 'fullName', 'họ tên': 'fullName', 'name': 'fullName',
  'lớp': 'className', 'lop': 'className', 'class': 'className',
  'link bài thi': 'examUrl', 'link bai thi': 'examUrl', 'url': 'examUrl', 'đề': 'examUrl',
  'mật khẩu bài thi': 'examPassword', 'mat khau bai thi': 'examPassword',
  'số lần làm': 'attempts', 'so lan lam': 'attempts', 'attempts': 'attempts',
  'điểm tối thiểu': 'minScore', 'diem toi thieu': 'minScore', 'min score': 'minScore',
  'thời gian làm bài (phút)': 'minutes', 'thời gian làm bài': 'minutes', 'thoi gian lam bai': 'minutes', 'minutes': 'minutes',
  'file đáp án': 'bank', 'file dap an': 'bank', 'bank': 'bank',
  'gửi discord': 'discord', 'gui discord': 'discord', 'discord': 'discord',
};

export function parseConfig(md) {
  const out = {};
  const clean = (v) => v.replace(/\\\|/g, '|').replace(/^\*+|\*+$/g, '').trim();
  for (const line of String(md).split(/\r?\n/)) {
    if (!line.trim().startsWith('|')) continue;
    const cells = line.split('|').slice(1, -1).map(clean);
    if (cells.length < 2) continue;
    const [k, v] = cells;
    if (/^-+$/.test(k) || /^trường$/i.test(k)) continue;
    const key = ALIAS[k.toLowerCase()];
    if (key && v !== '') out[key] = v;
  }
  // hỗ trợ cả dạng "khoá: giá trị"
  for (const line of String(md).split(/\r?\n/)) {
    const m = /^\s*[-*]?\s*([^:]{2,40}):\s*(.+)$/.exec(line);
    if (!m) continue;
    const key = ALIAS[m[1].trim().toLowerCase()];
    if (key && !out[key] && m[2].trim()) out[key] = m[2].trim();
  }
  out.attempts = Math.max(1, parseInt(out.attempts || '1', 10) || 1);
  out.minScore = parseFloat(out.minScore || '0') || 0;
  out.minutes = Math.max(1, parseInt(out.minutes || '20', 10) || 20);
  out.discord = /^(1|true|yes|có|co)$/i.test(out.discord || '');
  return out;
}

export function loadConfig(path = new URL('../config.md', import.meta.url).pathname) {
  if (!fs.existsSync(path)) fs.writeFileSync(path, DEFAULT_CONFIG);
  return parseConfig(fs.readFileSync(path, 'utf8'));
}

// Ghi cấu hình ra Markdown (dùng khi cần tạo/khôi phục file)
export function saveConfig(cfg, path = new URL('../config.md', import.meta.url).pathname) {
  const row = (k, v) => `| ${k} | ${v ?? ''} |`;
  const md = ['# Cấu hình làm đề Azota', '',
    '| Trường | Giá trị |', '|---|---|',
    row('Tài khoản', cfg.user), row('Mật khẩu', cfg.pass), row('Họ và tên', cfg.fullName),
    row('Lớp', cfg.className), row('Link bài thi', cfg.examUrl), row('Mật khẩu bài thi', cfg.examPassword),
    row('Số lần làm', cfg.attempts), row('Điểm tối thiểu', cfg.minScore), row('Thời gian làm bài (phút)', cfg.minutes),
    row('File đáp án', cfg.bank), row('Gửi Discord', cfg.discord ? 1 : 0), ''].join('\n');
  fs.writeFileSync(path, md);
  return path;
}
