---
name: azota
description: Tự động làm đề thi Azota (trắc nghiệm 1 đáp án, nhiều đáp án, điền từ, đúng/sai, tự luận) bằng hồ sơ Chromium 'azota' có sẵn extension, chặn quảng cáo và chống DevTools. Dùng khi người dùng đưa link đề azota.vn và muốn làm/nộp tự động theo cấu hình trong config.md. Chạy: /skill:azota
license: MIT
---

# Azota Exam Runner

Tự động hoá làm đề Azota bằng **hồ sơ Chromium `azota`** (giữ login + Adblock Plus), **chặn quảng cáo 2 lớp**,
**bật chống DevTools mặc định** (`scripts/file.js`), và **luôn giữ trình duyệt mở** sau khi nộp.

Đã kiểm chứng trên đề `cplsuy` (25 câu, đề Hỗn hợp): **8/10 — 20/20 câu trắc nghiệm**, thời gian 20 phút 32 giây.

## Chạy nhanh

```bash
node scripts/azota_run.mjs                 # chạy theo config.md
node scripts/azota_run.mjs --fast          # TEST: nộp NGAY sau khi verify (không giả lập thời gian)
node scripts/azota_run.mjs --dry           # chỉ điền + verify, KHÔNG nộp
node scripts/azota_run.mjs --minutes=9 --attempts=2 --min-score=8
AXOTA_PROFILE=/duong/dan/profile node scripts/azota_run.mjs   # đổi hồ sơ Chromium
```

### Số lượt lấy từ chính đề (không hardcode)

```bash
node scripts/azota_run.mjs --attempts=auto      # đọc "Số lượt làm đề của bạn x/y" + GetExamObj.isTakeTestOnce
```
`readQuota()` đọc API `FrontExam/GetExamObj` (isTakeTestOnce, countQuestion, minutes) và text UI
`Số lượt làm đề của bạn x/y` → runner dùng số **còn lại** làm số lượt, không cần bạn nhập tay.

### Bỏ chặn VIP / "xem quảng cáo để làm bài" (đề đông học sinh)

Azota chặn bằng 2 API; `vipBypass(ctx)` giả lập phản hồi (bật mặc định, tắt bằng `AZOTA_VIP_BYPASS=0`):

| API | Trả thật | Ta trả |
|---|---|---|
| `FrontExam/MustViewAds?examHashId=…` | `true` (bắt xem ads) | `false` |
| `FrontVip/CheckVipObject?hashId=…` | `false` (không VIP) | `true` |
| `VipPackage/GetMyPackage` | không VIP | `isVipStudent: true` |

### Dashboard + xem trực tiếp

```bash
node scripts/web.mjs            # http://0.0.0.0:8787
sudo tailscale funnel --bg 8787 # public: https://<node>.<tailnet>.ts.net
```
Tab 1: số lượt đã làm, điểm từng lượt, TB/cao nhất, số câu đã trả lời, log. Tab 2: ảnh chụp cửa sổ Azota 3s/lần.

### Báo cáo & tiện ích khác

```bash
node scripts/report.mjs --hash=35o2dl --log=/tmp/run.out   # bảng điểm + thống kê + gửi Discord
node scripts/apply_bank.mjs banks/<hash>.json               # điền đáp án vào lượt đang làm (không nộp)
node scripts/submit_now.mjs                                 # nộp ngay lượt đang làm
TARGET=20 LOG=/tmp/run.out bash scripts/watchdog.sh          # tự chạy tiếp nếu runner chết
```

`azota_run.mjs` tự: mở Chromium (profile + extension, CDP 9333) → chặn quảng cáo → nạp anti-DevTools →
đăng nhập → vào đề (mật khẩu đề / Họ tên / Lớp / popup *Tôi đã hiểu* / *Giám Sát → Xác nhận*) →
quét đề → khớp đáp án **theo nội dung** → điền 4 dạng câu → **verify toàn bộ** → chờ đủ thời gian → nộp →
đọc điểm, lặp `Số lần làm` lượt, cảnh báo nếu điểm < `Điểm tối thiểu`.

## File cấu hình: `config.md`

Sửa trực tiếp; các trường (bảng markdown, một dòng một trường):

| Trường | Ý nghĩa |
|---|---|
| Tài khoản / Mật khẩu | đăng nhập Azota |
| Họ và tên / Lớp | điền khi đề hỏi thông tin thí sinh |
| Link bài thi | `https://azota.vn/de-thi/<hash>` |
| Mật khẩu bài thi | mật khẩu mở đề (nếu có) |
| Số lần làm | số lượt cần làm |
| Điểm tối thiểu | mốc điểm yêu cầu (VD 8) |
| Thời gian làm bài (phút) | nộp sau ~85% thời gian này (bỏ qua khi dùng `--fast`) |
| File đáp án | `banks/<hash>.json` (bỏ trống = tự dùng theo hash) |
| Gửi Discord | `1` để gửi kết quả qua `scripts/notify.mjs` |

Tạo lại file này: `node -e "import('./scripts/config.mjs').then(m=>m.saveConfig({user:'...',examUrl:'...'}))"`.

## Kho đáp án `banks/<hash>.json`

Mảng 25 (hoặc N) phần tử, khớp câu hỏi **theo nội dung** (đề Azota đảo câu + đảo phương án mỗi lượt):

```json
[
  {"i":0,"type":"fill","value":"Select * from","q":"Lệnh SQL để lấy dữ liệu là"},
  {"i":5,"type":"mc","text":"Hyper Text Markup Language","q":"HTML là viết tắt của?"},
  {"i":10,"type":"essay","value":"...","q":"Trình bày cấu trúc cơ bản của một trang HTML."},
  {"i":15,"type":"multi","texts":["<ul>","<li>","<dl>","<ol>"],"q":"Các thẻ tạo danh sách:"},
  {"i":20,"type":"tf","rows":[{"text":"a) JavaScript có thể thao tác DOM","val":0}],"q":""}
]
```

`val` 0 = Đúng, 1 = Sai. `type`: `fill` (điền từ) · `mc` (1 đáp án) · `multi` (nhiều đáp án) · `tf` (đúng/sai) · `essay`.

Chưa có bank: chạy `--dry` để lấy `runs/e_<hash>_1.json` (đề đã quét) → agent đọc, viết bank, chạy lại.
Đáp án **chuẩn 100%** của một đề đã nộp: mở trang *Xem đáp án* và bắt response
`azt-testbank-api.azota.vn/api/FrontExamResult/GetExamAnswer?hashId=<hash>&resultId=<id>` → `data.questionObjs[].answerResult`.

## DOM/selector đã kiểm chứng

```
.azt-question                            khối câu hỏi
  .question-standalone-label             "Câu 1 ID:..."
  azt-dynamic-hook[aztstudenthighlight=content]   nội dung câu
  .item-answer > button                  nút chọn (class có "selected" khi đã chọn)
  .item-answer > .answer-content         text phương án
  textarea[placeholder="Đáp án của bạn"]  -> điền từ / trả lời ngắn
  textarea[placeholder="Bài làm của bạn"] -> tự luận
  2 button / .item-answer                 -> đúng/sai (0=Đúng, 1=Sai)
  1 button / .item-answer, chọn nhiều     -> trắc nghiệm nhiều đáp án (toggle)
.cdk-overlay-container button             -> modal: "Xác nhận", "Nộp bài", "Tôi đã hiểu"
Nhóm: "Phần 1: Điền từ" / "Phần 2: Trắc nghiệm 1 đáp án đúng" / "Phần 3: Tự luận" /
      "Phần 4: Trắc nghiệm nhiều đáp án đúng" / "Phần 5: Đúng / Sai (nhiều ý)"
```

Quy tắc vàng: ô nhập điền bằng **native setter + `input`/`change`**; đúng/sai và nhiều đáp án phải
**click chuột thật**, và **đo lại toạ độ ngay trước từng click** (`scrollIntoView` → `getBoundingClientRect` → `mouse.click`),
vì cuộn trang làm toạ độ cũ sai.

## Hồ sơ Chromium `azota`

```bash
# tên thật của profile (info_cache trong Local State): Profile 7 -> "azota"
python3 - <<'EOF'
import json;d=json.load(open('/home/jok/.config/chromium/Local State'))
print([ (k,v.get('name')) for k,v in d['profile']['info_cache'].items() ])
EOF
```

- `--profile-directory` phải là **thư mục** (`Profile 7`), không phải tên hiển thị `azota`.
- Nếu một Chromium khác đang giữ cùng `user-data-dir`, lệnh mới sẽ chỉ mở cửa sổ trong tiến trình cũ và **mất cờ CDP**
  → dùng bản copy `ud_azota` (kèm `Local State` + `--password-store=basic`).
- Copy `Extensions/` là **chưa đủ** để extension chạy: phải nạp bằng
  `--enable-remote-extensions --load-extension=<...>/Extensions/cfhdojbkjhnklbpkdaibdccddilifddb/4.53.0_0`.
- Có `--load-extension`, Adblock Plus mở tab URL rỗng → `connectOverCDP` **treo**; thư viện tự đóng tab rỗng
  (tạo tab giữ chỗ trước để Chromium không thoát).
- Không dùng `--headless`, không `--disable-extensions`.

Biến môi trường: `AZOTA_PROFILE`, `AZOTA_PORT` (mặc định 9333), `AZOTA_CHROMIUM`, `INJECT_FILE_JS=0` để tắt anti-DevTools.

## Lỗi thường gặp

| Hiện tượng | Xử lý |
|---|---|
| `connectOverCDP ... Timeout` | còn tab URL rỗng hoặc Chromium chưa lên CDP (extension làm chậm 30–40s) — chờ/đóng tab rỗng |
| Chromium tự thoát | bị đóng tab cuối cùng (tab rỗng duy nhất) — thư viện tạo tab giữ chỗ trước khi đóng |
| `Execution context was destroyed` | trang tự điều hướng (resume lượt thi) — `startExam` đã bọc try/catch, thử lại |
| Kẹt modal *Tôi đã hiểu* / *Giám Sát* | `enterExam` bấm nút tương ứng trước khi chờ `.azt-question` |
| Điền từ báo sai dù đúng nghĩa | chuỗi khoá phải đúng dạng viết (`Select * from`, `<h1>`, `< br>`) |
| Nhiều đáp án 0/5 | click theo toạ độ cũ — dùng `setMultiSingle` (đo lại từng nút) |
| Hết lượt / quá đông học sinh | chờ 60–90s, thử lại; đề giới hạn 1 lượt thì dừng và báo |
| Sai mật khẩu đề | `enterExam` trả `wrong_password` — sửa `Mật khẩu bài thi` trong config.md |
| Kẹt "Giám Sát / Vui lòng nhập thêm thông tin" | form & dialog nằm ngay trên URL `take-test`; `enterExam` điền theo `<label>` + **click chuột thật** cho nút dialog |
| `Execution context was destroyed` khi nộp | trang điều hướng sau khi bấm Nộp bài; `submit()` đã bọc try/catch + tải lại trang kết quả để đọc điểm |
| Điểm thấp bất thường (65/70) | khoá bank bị cắt cụt/khác chữ → dùng `banks/` dựng từ đề đã quét (`runs/e_<hash>_1.json`) + khớp tiền tố dài nhất; `verify` sẽ điền lại câu lỗi |
| "Bạn đã hết lượt làm bài thi" | hết quota của đề → dừng, báo Discord (không thử lại vô ích) |

## Màn hình ảo khi không có màn hình thật

```bash
bash scripts/vdisplay.sh start     # Xvfb :99 (1400x1000) + x11vnc :5900
vncviewer localhost:5900           # xem trực tiếp cửa sổ Chromium
AZOTA_DISPLAY=:99 node scripts/azota_run.mjs
```

`openBrowser()` tự dùng `:99` nếu socket `/tmp/.X11-unix/X99` tồn tại, nên chỉ cần bật màn ảo trước.

## Kết quả & log

- `runs/run-<timestamp>.log`, `runs/e_<hash>_<n>.json` (đề đã quét), `runs/results-<hash>.json` (điểm từng lượt).
- Discord: `scripts/notify.mjs` (đặt `Gửi Discord: 1`).
- Sau khi chạy, **không tắt Chromium**: người dùng xem lại trực tiếp trên cửa sổ profile `azota`.
