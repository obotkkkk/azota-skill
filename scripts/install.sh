#!/usr/bin/env bash
# install.sh — cài đặt & kiểm tra môi trường cho skill azota
set -u
HERE="$(cd "$(dirname "$0")/.." && pwd)"
echo "== azota skill: $HERE"
echo "-- Node: $(node -v 2>/dev/null || echo 'THIẾU node')"
echo "-- Chromium: $(command -v chromium || echo '/usr/lib/chromium/chromium')"
[ -f /usr/lib/chromium/chromium ] && echo "   ok /usr/lib/chromium/chromium"

# 1) playwright-core
if node -e "import('playwright-core').then(()=>process.exit(0)).catch(()=>process.exit(1))" 2>/dev/null; then
  echo "-- playwright-core: có sẵn"
else
  echo "-- playwright-core: đang cài (npm i playwright-core)..."
  (cd "$HERE" && npm i --no-audit --no-fund playwright-core >/tmp/azota_npm.log 2>&1) \
    && echo "   ok" || { echo "   LỖI — xem /tmp/azota_npm.log"; }
fi

# 2) màn hình ảo (tuỳ chọn)
if ! command -v Xvfb >/dev/null; then
  echo "-- Xvfb: chưa có, cài bằng 'sudo apt-get install -y xvfb' (bỏ qua = dùng X hiện tại)"
else
  bash "$HERE/scripts/vdisplay.sh" start
fi

# 3) file cấu hình
if [ ! -f "$HERE/config.md" ]; then
  cp "$HERE/config.example.md" "$HERE/config.md" 2>/dev/null && echo "-- tạo config.md (sửa thông tin của bạn)"
else
  echo "-- config.md: đã có"
fi

# 4) kiểm tra kết nối + đăng nhập nhanh (không vào đề)
node -e "
import('$HERE/scripts/lib/azota.mjs').then(async m=>{
  const r=await m.openBrowser('https://azota.vn/vi');
  console.log('-- browser:', r.started?'khởi động mới':'phiên sẵn có', r.extension?'+ extension':'');
  const c=await m.connect();
  await m.injectScripts(c.ctx,{});
  await c.page.goto('https://azota.vn/vi',{waitUntil:'domcontentloaded'}).catch(()=>{});
  await c.page.waitForTimeout(3500);
  const st=await c.page.evaluate(()=>({tok:!!localStorage.getItem('user_token'),txt:document.body.innerText.replace(/\s+/g,' ').slice(0,60)})).catch(()=>({tok:false}));
  console.log('-- đăng nhập:', st.tok?'OK (đã có phiên)':'CHƯA đăng nhập (điền Tài khoản/Mật khẩu trong config.md)');
  process.exit(0);
}).catch(e=>{ console.log('-- LỖI kiểm tra:', e.message); process.exit(1); });
"
echo "== Xong. Dùng: node $HERE/scripts/azota_run.mjs --fast"
