// Nộp bài ngay cho lượt đang làm (không điền gì thêm) — dùng khi cần chốt điểm.
import * as A from './lib/azota.mjs';
const { page } = await A.connect();
const t = await A.text(page);
console.log('trang:', t.slice(0, 80));
const r = await A.submit(page, (m) => console.log('[submit]', m));
console.log(JSON.stringify({ mark: r.mark, right: r.right, time: r.time }));
process.exit(0);
