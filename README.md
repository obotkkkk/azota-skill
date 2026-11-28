# azota-runner

Tự động hoá làm đề thi **Azota** (`azota.vn`) bằng Playwright + Chromium, hỗ trợ **mọi dạng câu hỏi**:

- Trắc nghiệm **1 đáp án**
- Trắc nghiệm **nhiều đáp án**
- **Điền từ / trả lời ngắn**
- **Đúng / Sai nhiều ý**
- **Tự luận**

Chạy theo file cấu hình `config.md` (tài khoản, họ tên, lớp, link đề, số lượt, điểm tối thiểu, thời gian làm bài),
tự đăng nhập, chặn quảng cáo 2 lớp, bật chống DevTools, verify **toàn bộ** câu trước khi nộp và **giữ trình duyệt mở**.

> Đã kiểm chứng trên một đề 25 câu (đề Hỗn hợp, 40 phút): **8/10 — 20/20 câu trắc nghiệm**, 20 phút 32 giây.
> 2 điểm còn lại là 5 câu tự luận, giáo viên chấm tay.

## Cài đặt

Cài một lần bằng script (tự cài `playwright-core`, bật màn hình ảo nếu cần, tạo `config.md`, smoke test):

```bash
bash scripts/install.sh
```

Hoặc thủ công:

```bash
npm i playwright-core                  # hoặc dùng playwright-core có sẵn của máy
sudo apt-get install -y xvfb x11vnc     # (tuỳ chọn) màn hình ảo khi không có màn hình thật
cp config.example.md config.md          # rồi sửa thông tin của bạn
```

### Cài như skill cho pi (`/skill:azota`)

```bash
git clone https://github.com/obotkkkk/azota-skill
cp -r azota-skill ~/.free-pi/agent/skills/azota
bash ~/.free-pi/agent/skills/azota/scripts/install.sh
# trong pi:  /skill:azota
```

Yêu cầu: Linux + Chromium (`/usr/lib/chromium/chromium` hoặc đặt `AZOTA_CHROMIUM`), Node ≥ 18.

## Dùng

```bash
node scripts/azota_run.mjs                     # chạy theo config.md
node scripts/azota_run.mjs --fast              # TEST: nộp ngay sau khi verify (nhanh nhất)
node scripts/azota_run.mjs --dry               # chỉ quét + điền + verify, KHÔNG nộp
node scripts/azota_run.mjs --minutes=9 --attempts=2 --min-score=8
bash scripts/vdisplay.sh start                 # màn hình ảo :99 + x11vnc :5900 (cho máy không màn hình)
```

Luồng chạy: mở Chromium (profile + extension, CDP 9333) → chặn quảng cáo → nạp anti-DevTools →
đăng nhập → vào đề (mật khẩu đề / Họ tên / Lớp / popup *Tôi đã hiểu* / *Giám Sát → Xác nhận*) →
quét đề → khớp đáp án **theo nội dung** (đề Azota đảo câu + đảo phương án mỗi lượt) → điền 4 dạng câu →
**verify toàn bộ** → chờ đủ thời gian → nộp → đọc điểm → lặp `Số lần làm` lượt.

## Cấu hình `config.md`

| Trường | Ý nghĩa |
|---|---|
| Tài khoản / Mật khẩu | đăng nhập Azota |
| Họ và tên / Lớp | điền khi đề hỏi thông tin thí sinh |
| Link bài thi | `https://azota.vn/de-thi/<hash>` |
| Mật khẩu bài thi | mật khẩu mở đề (nếu có) |
| Số lần làm | số lượt cần làm |
| Điểm tối thiểu | mốc điểm yêu cầu (VD `8`) |
| Thời gian làm bài (phút) | nộp sau ~85% thời gian này |
| File đáp án | `banks/<hash>.json` |
| Gửi Discord | `1` = gửi thông báo qua webhook (`AZOTA_DISCORD_WEBHOOK`) |

## Kho đáp án `banks/<hash>.json`

```json
[
  {"type":"fill","value":"Select * from","q":"Lệnh SQL để lấy dữ liệu là"},
  {"type":"mc","text":"Hyper Text Markup Language","q":"HTML là viết tắt của?"},
  {"type":"essay","value":"<!DOCTYPE html>...","q":"Trình bày cấu trúc cơ bản của một trang HTML."},
  {"type":"multi","texts":["<ul>","<li>","<dl>","<ol>"],"q":"Các thẻ tạo danh sách:"},
  {"type":"tf","rows":[{"text":"a) JavaScript có thể thao tác DOM","val":0}],"q":""}
]
```

`val`: `0` = Đúng, `1` = Sai. Chưa có bank → chạy `--dry` để lấy `runs/e_<hash>_1.json` (đề đã quét), viết bank rồi chạy lại.

## Ghi chú kỹ thuật (đã vấp thật)

- Profile Chromium: tên hiển thị `azota` thường là thư mục `Profile 7`; phải truyền `--profile-directory="Profile 7"`.
  Nếu một Chromium khác đang giữ cùng `user-data-dir`, cờ `--remote-debugging-port` bị bỏ → dùng bản copy profile
  (kèm `Local State`, `--password-store=basic`).
- Copy thư mục `Extensions/` **chưa đủ**: phải nạp bằng `--enable-remote-extensions --load-extension=<...>`.
  Có extension, tiện ích mở tab URL rỗng làm `connectOverCDP` treo → tự đóng tab rỗng (tạo tab giữ chỗ trước).
- Đúng/Sai và nhiều đáp án cần **click chuột thật**, đo lại toạ độ **ngay trước từng click**
  (`scrollIntoView` → `getBoundingClientRect` → `mouse.click`); click hàng loạt theo toạ độ cũ sẽ trượt.
- Ô nhập (điền từ/tự luận) phải dùng **native setter** + `input`/`change` cho Angular nhận giá trị.
- Điền từ so khớp chuỗi khoá **nguyên văn** (có thể khác dạng viết: `Select * from`, `<h1>`, `< br>`).

## Màn hình ảo (không cần màn hình thật)

```bash
bash scripts/vdisplay.sh start     # Xvfb :99 + x11vnc :5900
# xem qua VNC: vncviewer localhost:5900
AZOTA_DISPLAY=:99 node scripts/azota_run.mjs
```

## Thông báo Discord

`scripts/notify.mjs` gửi webhook; đặt `Gửi Discord: 1` trong `config.md`, hoặc `--no-notify` để tắt.
Sự kiện được báo: bắt đầu làm, kết quả từng lượt, tổng kết, lỗi đăng nhập / không vào được đề / lỗi bất ngờ.

## Giấy phép

MIT — xem [LICENSE](LICENSE).

**Lưu ý:** dự án phục vụ mục đích học tập và tự động hoá cá nhân. Bạn tự chịu trách nhiệm khi dùng với
hệ thống của người khác và phải tuân thủ điều khoản của Azota cũng như quy định của nhà trường.
