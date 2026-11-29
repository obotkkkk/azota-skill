# KIẾN THỨC CẦN NHỚ — TIN HỌC ỨNG DỤNG (11 + 12)

Nguồn: **SGK Tin 12 – Định hướng Tin học ứng dụng (KNTT)**, **SGK Tin 11 – Tin học ứng dụng (KNTT)**, **Tin học 10 (KNTT)**.
Đã OCR 3 sách bằng GitHub Actions → `work/ocr/artifact/*.txt` (dùng để tra ngược khi cần trích dẫn).

> Cách dùng: học theo **bảng**, nhớ **con số + tên riêng** (đề Azota hỏi rất nhiều vào số liệu và tên).

---

## PHẦN A — MẠNG MÁY TÍNH (Tin 12: Bài 1–4, Tin 11: Bài 6, 9)

### A1. Thiết bị mạng thông dụng (Bài 3)
| Thiết bị | Tên tiếng Anh | Chức năng (nhớ đúng 1 câu) |
|---|---|---|
| Bộ chia tín hiệu | **Hub** | Nhận tín hiệu từ 1 cổng rồi **phát lại cho tất cả** các cổng còn lại (không biết địa chỉ đích → dễ đụng độ) |
| Bộ chuyển mạch | **Switch** | Chuyển dữ liệu **đúng cổng** của máy nhận trong **cùng một LAN** (dựa vào địa chỉ MAC) |
| Bộ định tuyến | **Router** | Chuyển tiếp dữ liệu **giữa các LAN khác nhau** (qua Internet), chọn đường đi tối ưu; có **cổng LAN** và **cổng WAN** |
| Bộ thu phát không dây | **Wireless Access Point (WAP)** | Điểm truy cập không dây, nối thiết bị Wi-Fi vào LAN |
| Modem | Modem | Biến đổi tín hiệu số ↔ tín hiệu đường truyền (quang/điện thoại) |

- **Router**: dữ liệu từ LAN này → LAN khác phải vào **cổng LAN** của router, ra ngoài bằng **cổng WAN**; nhiều cổng WAN thì phải **chọn cổng (định tuyến)**.
- **Bảng định tuyến** (Bảng 4.1 SGK): mỗi dòng = *nhóm địa chỉ IP đích + cổng ra + ghi chú*; kí hiệu `*` = "bất kỳ giá trị nào"; nhóm `126.13.*.*` → **cổng mặc định**.
- **Cáp mạng LAN**: cáp **UTP** (4 đôi dây xoắn, giắc **RJ45**) là phổ biến nhất; ngoài ra cáp đồng trục, cáp quang (ánh sáng).
- Không thể dùng hub/switch để nối 2 máy ở 2 LAN cách xa nhau — phải dùng dịch vụ của nhà cung cấp viễn thông (router).

### A2. Giao thức mạng (Bài 4)
- **Giao thức (protocol)**: bộ **quy định** về cách gửi/nhận dữ liệu để việc truyền **chính xác, tin cậy, hiệu quả**.
- Bộ **TCP/IP** gồm 2 giao thức chính:
  - **IP** (Internet Protocol): **đánh địa chỉ** + **định tuyến** dẫn dữ liệu từ LAN máy gửi đến LAN máy nhận.
  - **TCP** (Transmission Control Protocol): **chia nhỏ** dữ liệu thành gói, **đánh số thứ tự**, kiểm tra – **phát hiện và sửa lỗi/đảm bảo đủ, đúng thứ tự** khi đến đích (tin cậy).
- Giao thức thư: **SMTP** (gửi thư), **POP3** / **IMAP** (nhận/lấy thư).
- **Ethernet**: giao thức truyền tin **trong mạng cục bộ (LAN)** — quy định địa chỉ, khuôn dạng khung, cách truy cập đường truyền.
- **HTTP/HTTPS** (web), **FTP** (truyền tệp), **DNS** (phân giải tên miền → IP), **DHCP** (cấp IP tự động), **ARP** (tìm MAC từ IP), **ICMP** (`ping`, `tracert`).
- **Cổng (port)** hay gặp: HTTP 80, HTTPS 443, FTP 21, SMTP 25, POP3 110, IMAP 143, DNS 53, SSH 22.

### A3. Địa chỉ IP
- **IPv4**: 4 byte = 32 bit, viết dạng **a.b.c.d** (dot decimal), mỗi số 0–255.
- **IPv6**: 128 bit → **2 loại địa chỉ: IPv4 và IPv6**.
- **MAC**: địa chỉ **vật lí** của card mạng, 6 byte (48 bit), gắn cố định khi sản xuất.
- Địa chỉ **riêng (private)**: `10.x.x.x`, `172.16–172.31.x.x`, `192.168.x.x`; **127.0.0.1** = localhost.
- Lệnh kiểm tra: `ipconfig` (Windows) / `ifconfig`/`ip a` (Linux) — xem IP, MAC; `ping` — kiểm tra kết nối; `tracert` — đường đi.

### A4. Chia sẻ tài nguyên trên mạng (Bài 5)
- Môi trường thuận lợi để chia sẻ: **mạng riêng (Private)**; Windows 10/11 mặc định coi mạng mới là **Public** → phải **bật Network discovery + File and printer sharing** (Settings → Network & Internet → *Private network*).
- **Chia sẻ thư mục**: chuột phải thư mục → **Properties → Sharing → Share…**; nâng cao: **Advanced Sharing → Share this folder** (bỏ tích = **huỷ chia sẻ**).
- **Chia sẻ máy in**: bật **Printer sharing** trên máy nối máy in → máy khác: Settings → **Add a printer** → chọn máy in chia sẻ trong mạng LAN (một máy in, nhiều máy in được).
- Thư mục **`C:\Users\Public`** (Public) dùng chung cho mọi tài khoản trên máy.
- Quyền chia sẻ: **Read / Change / Full control**; NTFS permissions riêng.

### A5. Giao tiếp & ứng xử trong không gian mạng (Bài 6)
4 phẩm chất **ứng xử nhân văn** (rất hay hỏi — nhớ cặp *khái niệm ↔ hành vi*):
| Phẩm chất | Hành vi đi kèm |
|---|---|
| **Tôn trọng** | Tôn trọng **quyền riêng tư**, không phát tán thông tin riêng tư khi chưa được phép; tôn trọng **quan điểm** người khác, không bắt họ phải chấp nhận quan điểm mình; **không làm người khác tổn thương** |
| **Thấu hiểu** | **Cảm thông**, hiểu khó khăn của người khác; **đặt mình vào hoàn cảnh** của họ |
| **Lịch sự** | Không dùng **ngôn từ nhạy cảm, lăng mạ, châm chọc, phỉ bảng**, phân biệt chủng tộc/giới tính/tôn giáo; không dùng từ lóng, từ chuyên ngành khó hiểu |
| **Hỗ trợ** | Gửi **lời động viên, an ủi** khi người khác gặp khó khăn |

- Văn bản pháp lí: **Quyết định 874-QĐ-BTTTT (17/6/2021)** — Bộ Quy tắc ứng xử trên mạng xã hội.
- Nguy cơ khi giao tiếp trên mạng: **thiếu phi ngôn ngữ** (dễ hiểu lầm), **dễ giấu mặt/giả mạo** (khó đánh giá tính chân thật), **dữ liệu bị xâm phạm → lộ thông tin riêng tư**, nghiện mạng, bắt nạt trực tuyến.
- Giao tiếp an toàn (Tin 11 – Bài 9): không chia sẻ thông tin cá nhân, cảnh giác link lạ, kiểm tra chứng thực 2 lớp, tôn trọng bản quyền.

### A6. Kết nối thiết bị số (Tin 11 – Bài 5; Tin 12 – Bài 22)
- Kết nối **có dây**: **USB**, **HDMI** (âm thanh + hình ảnh), **VGA**, **DisplayPort**, **RJ45** (mạng), **jack 3.5 mm** (âm thanh), **Thunderbolt**, **type-C**.
- Kết nối **không dây**: **Wi-Fi**, **Bluetooth** (ngắn, ~10 m), **hồng ngoại**, **NFC**.
- Máy in: cài qua **Add a printer** / driver; không dây: cùng mạng Wi-Fi.

---

## PHẦN B — TRÍ TUỆ NHÂN TẠO (Tin 12: Bài 1–2)

### B1. Định nghĩa & đặc trưng
- **AI**: lĩnh vực nghiên cứu nhằm tạo ra máy/ hệ thống có **năng lực trí tuệ như con người**.
- 5 đặc trưng trí tuệ: **Khả năng học**, **Khả năng nhận thức** (cảm biến, hiểu môi trường), **Khả năng hiểu ngôn ngữ**, **Khả năng suy luận**, **Khả năng giải quyết vấn đề / ra quyết định**.
- **AI ≠ tự động hoá**: dây chuyền lắp ráp, robot cơ giới hoá **lặp lại thao tác cố định** → **không được coi là AI**.

### B2. Phân loại — **Theo chức năng: 2 loại chính** (câu hỏi rất hay gặp → đáp án **2**)
1. **AI hẹp / AI yếu**: làm **một nhiệm vụ cụ thể** (chơi cờ, nhận dạng khuôn mặt, dự báo thời tiết, dịch, gợi ý phim…).
2. **AI tổng quát / AI mạnh**: **tự học, tự thích nghi**, làm được nhiều việc như con người, chuyển tri thức giữa các lĩnh vực — **mục tiêu dài hạn**, chưa đạt được.

### B3. Mốc lịch sử & tên riêng (học thuộc lòng)
| Mốc | Nội dung |
|---|---|
| **1956 — Hội thảo Dartmouth** | Đại học **Dartmouth** (New Hampshire, Mỹ) → **ra đời thuật ngữ "AI"**, khởi đầu lĩnh vực |
| **1972 — MYCIN** (ĐH **Stanford**) | **Hệ chuyên gia** trong **y học**, ~**600 luật suy diễn** dạng "NẾU triệu chứng A1, A2… THÌ kết luận B" → dùng **suy diễn trên tri thức**, KHÔNG dùng học máy |
| **1997 — Deep Blue** (IBM) | Thắng kiện tướng cờ vua **Garry Kasparov** |
| **2011 — IBM Watson** | Trả lời câu hỏi ngôn ngữ tự nhiên; **Watson for Oncology** hỗ trợ điều trị ung thư |
| **2016 — AlphaGo** (DeepMind) | Thắng **Lee Sedol** (cờ vây) |
| **2022 — ChatGPT** | **Bước đột phá AI năm 2022**; GPT-2/GPT-3 huấn luyện trên **hàng tỉ** từ/văn bản trên Internet (sách, bài báo, trang web) |

- **Robot hình người đầu tiên tích hợp AI: ASIMO của hãng HONDA** (xuất hiện lần đầu **1986**) — *không phải Sophia*.
- **Sophia** (Hanson Robotics) chỉ là robot công dân ảo nổi tiếng — không phải "đầu tiên".
- **Trợ lí ảo**: **Google Assistant** (Google), **Siri** (Apple), **Bixby** (Samsung), **Cortana** (Microsoft), **Alexa** (Amazon).
- **Xe tự lái**: dùng **cảm biến radar + camera** (+ lidar) để nhận biết xe, chướng ngại vật, biển báo, người đi bộ.
- Hệ chuyên gia = hệ thống **dựa trên tri thức** (knowledge-based), mô phỏng ra quyết định của chuyên gia trong **một lĩnh vực hẹp**.

### B4. Ứng dụng theo lĩnh vực
- **Y tế**: chẩn đoán ảnh (X-quang, MRI), Watson for Oncology, theo dõi sức khoẻ.
- **Giáo dục**: học trực tuyến thông minh, gia sư ảo, chấm bài tự động.
- **Giao thông – vận tải**: xe tự lái, quản lí giao thông thông minh, định tuyến.
- **Tài chính – ngân hàng**: phát hiện/ngăn chặn **gian lận**, chấm điểm tín dụng, hỗ trợ quyết định đầu tư, chatbot CSKH.
- **Sản xuất – công nghiệp**: robot, kiểm tra chất lượng, bảo trì dự đoán (**AIoT**: IoT + AI → giám sát, tối ưu hiệu suất).
- **Nông nghiệp**: drone, dự báo năng suất, tưới tự động.
- **Môi trường – khoa học**: **AIoT giúp giám sát môi trường tự nhiên và theo dõi biến đổi khí hậu** (câu hay hỏi: "AIoT giúp nhà khoa học thế nào?" → **giám sát môi trường/khí hậu**).
- **An ninh – quốc phòng**, **Giải trí – truyền thông** (gợi ý nội dung, sáng tác).

### B5. Rủi ro của AI (5 nhóm — hỏi "vì sao" theo từng nhóm)
1. **Ảnh hưởng việc làm**: tự động hoá → **thất nghiệp**, nguy cơ xã hội.
2. **Quyền riêng tư**: thu thập lượng lớn **dữ liệu cá nhân** → nguy cơ lạm dụng.
3. **Thiếu minh bạch**: AI là **"hộp đen"**, khó hiểu vì sao ra quyết định → khó quy trách nhiệm.
4. **Rủi ro an ninh, an toàn**: ứng dụng AI triển khai **trực tuyến** → có thể **bị xâm nhập, tấn công thay đổi dữ liệu/mô hình** → quyết định sai.
5. **Đạo đức, thiên lệch (bias)**: dữ liệu huấn luyện lệch → phân biệt đối xử; **trách nhiệm pháp lí** khi AI gây thiệt hại.

> Mẹo ghép: *"thất nghiệp" → ảnh hưởng việc làm; "dữ liệu cá nhân" → quyền riêng tư; "hộp đen" → minh bạch; "bị xâm nhập/tấn công" → an ninh; "thiên lệch" → đạo đức.*

---

## PHẦN C — HTML (Tin 12: Bài 7–12, 24–27)

### C1. Khái niệm
- **HTML** = HyperText Markup Language — **ngôn ngữ đánh dấu siêu văn bản**, dùng **thẻ (tag)** để mô tả cấu trúc trang web.
- Thẻ **đôi**: `<p>…</p>` (opening/closing); thẻ **đơn (rỗng)**: `<br>`, `<hr>`, `<img>`, `<meta>`, `<input>`, `<link>`.
- **Thuộc tính** nằm trong thẻ mở: `<p style="color: red">`; giá trị đặt trong **nháy kép**.
- **Phần tử (element)** = thẻ mở + nội dung + thẻ đóng. HTML có dạng **cây**, chỉ **1 phần tử gốc `<html>`**.
- Chú thích: `<!-- nội dung -->`. Khai báo: `<!DOCTYPE html>`.

### C2. Cấu trúc tối thiểu
```html
<!DOCTYPE html>
<html lang="vi">
  <head>
    <meta charset="utf-8">        <!-- bảng mã, chống lỗi tiếng Việt -->
    <title>Tên trang web</title>  <!-- hiện trên TAB trình duyệt -->
  </head>
  <body>
    <h1>Tiêu đề</h1>
    <p>Đoạn văn</p>
  </body>
</html>
```
> `<head>` chứa **metadata** (title, meta, link, style) — **không hiển thị** trong trang; `<body>` là nội dung hiển thị.

### C3. Thẻ văn bản hay dùng
| Thẻ | Ý nghĩa |
|---|---|
| `<h1>`…`<h6>` | Tiêu đề 6 cấp (h1 lớn nhất, mỗi trang nên 1 h1) |
| `<p>` | Đoạn văn |
| `<br>` | Xuống dòng | 
| `<hr>` | Đường kẻ ngang (ngăn cách) |
| `<b>/<strong>` | In đậm / đậm + nhấn mạnh |
| `<i>/<em>` | In nghiêng / nghiêng + nhấn mạnh |
| `<u>` | Gạch chân |
| `<sup>/<sub>` | Chỉ số trên/dưới |
| `<span>` | Khối **inline** để định dạng 1 đoạn nhỏ |
| `<div>` | Khối **block** để nhóm nội dung |
| `<pre>` | Giữ nguyên định dạng khoảng trắng |
| `<code>` | Mã nguồn |

### C4. Danh sách (Bài 9)
- **Không thứ tự**: `<ul><li>…</li></ul>`
- **Có thứ tự**: `<ol><li>…</li></ol>` (thuộc tính `type="1|a|A|i|I"`, `start="n"`)
- **Danh sách mô tả**: `<dl><dt>thuật ngữ</dt><dd>giải thích</dd></dl>`
- CSS đổi kiểu dấu đầu dòng: `list-style-type: disc | circle | square | none | decimal | lower-alpha | upper-roman`.

### C5. Bảng (Bài 10)
```html
<table>
  <caption>Tiêu đề bảng</caption>
  <tr><th>Mã</th><th>Tên</th></tr>     <!-- th: ô tiêu đề -->
  <tr><td>01</td><td>Lan</td></tr>     <!-- td: ô dữ liệu -->
</table>
```
- Thuộc tính: `border`, `cellpadding` (đệm trong ô), `cellspacing` (khoảng cách ô), `colspan` (**gộp cột**), `rowspan` (**gộp hàng**).
- Nhóm: `<thead>`, `<tbody>`, `<tfoot>`.

### C6. Liên kết & ảnh (Bài 11)
```html
<a href="https://azota.vn" target="_blank">Mở Azota</a>
<a href="#muc1">Tới mục 1</a>
<a href="mailto:abc@gmail.com">Gửi thư</a>
<img src="anh.jpg" alt="Mô tả ảnh" width="300">
```
- `href`: đường dẫn (**tuyệt đối** = có http://…; **tương đối** = trong cùng site).
- `target`: `_self` (mặc định), `_blank` (tab mới).
- `alt`: mô tả khi ảnh không tải được (bắt buộc để thân thiện).

### C7. Đa phương tiện & khung nội tuyến (Bài 11)
- `<video src="a.mp4" controls>` — `controls`, `autoplay`, `loop`, `muted`.
- `<audio src="a.mp3" controls>`
- `<iframe src="…" width height frameborder="0">` — nhúng trang web khác (YouTube, Google Maps).

### C8. Cấu trúc trang web hiện đại (Bài 24–26)
- `<header>` (đầu trang: logo, tiêu đề), `<nav>` (**thanh điều hướng**), `<main>`, `<section>`, `<article>`, `<aside>`, `<footer>` (chân trang).
- **Liên kết nội bộ** trong `nav` trỏ tới các `id` của section: `href="#gioi-thieu"`.

### C9. Biểu mẫu — form (Bài 27)
```html
<form action="xu-ly.php" method="post">
  <label for="ten">Tên:</label>
  <input type="text" id="ten" name="ten" placeholder="Nhập tên" required>
  <input type="email" name="email">
  <input type="password" name="mk">
  <input type="checkbox" name="sothich" value="bong"> Bóng đá
  <input type="radio" name="gioitinh" value="nam"> Nam
  <select name="lop"><option>12A4</option></select>
  <textarea name="noidung" rows="4" placeholder="Bài làm của bạn"></textarea>
  <button type="submit">Gửi</button>
</form>
```
| Thuộc tính | Ý nghĩa |
|---|---|
| `action` | Đường dẫn máy chủ nhận dữ liệu |
| `method` | `get` (dữ liệu trên URL) / `post` (ẩn trong body) |
| `name` | **Tên trường** — máy chủ dùng để lấy giá trị |
| `required`, `placeholder`, `maxlength` | Bắt buộc / gợi ý / giới hạn kí tự |
| `<select>` | Danh sách chọn; `<option>` từng mục; `<textarea>` văn bản dài |

---

## PHẦN D — CSS (Tin 12: Bài 13–18)

### D1. Khái niệm
- **CSS** = Cascading Style Sheets — **ngôn ngữ mẫu định dạng**, tách **nội dung (HTML)** khỏi **trình bày**.
- Ra đời **1996** do **Håkon Wium Lie** (Na Uy) đề xuất tại **CERN** (cùng Tim Berners-Lee).
- **Cú pháp**: `bộ_chọn { thuộc_tính: giá_trị; }` — ví dụ `h1 { color: red; font-size: 20px; }`

### D2. 3 cách nhúng
| Cách | Vị trí | Ghi chú |
|---|---|---|
| **Inline** | `style="…"` trong thẻ | chỉ 1 phần tử, **ưu tiên cao nhất** (trừ `!important`) |
| **Internal** | `<style>…</style>` trong `<head>` | cho cả trang |
| **External** | `<link rel="stylesheet" href="style.css">` | dùng chung nhiều trang — **nên dùng** |

### D3. Bộ chọn (selector)
| Bộ chọn | Ví dụ | Chọn |
|---|---|---|
| Thẻ | `p { }` | mọi `<p>` |
| **id** | `#tieude { }` | phần tử `id="tieude"` (**duy nhất** trong trang) |
| **class** | `.do { }` | mọi phần tử `class="do"` |
| Nhóm | `h1, h2 { }` | nhiều bộ chọn |
| Con | `div > p { }` | `p` là **con trực tiếp** |
| Hậu duệ | `div p { }` | `p` nằm trong `div` |
| Thuộc tính | `a:hover { }` | trạng thái rê chuột (`:hover`, `:visited`, `:active`) |

### D4. Mức ưu tiên (Bài 17) — "cascading"
**Inline > id > class > thẻ**, và **quy tắc viết sau thắng** khi cùng độ ưu tiên; `!important` phá vỡ thứ tự trên. CSS của **trình duyệt mặc định** yếu nhất, CSS **kế thừa** từ phần tử cha (font, color) nếu không khai báo.

### D5. Thuộc tính định dạng hay hỏi
| Nhóm | Thuộc tính | Giá trị |
|---|---|---|
| **Chữ** | `color` | `red`, `#ff0000`, `rgb(255,0,0)` |
| | `font-family` | `Arial, sans-serif` (**danh sách dự phòng**) |
| | `font-size` | `16px`, `1.2em`, `100%` |
| | `font-weight` | `normal`, `bold` |
| | `font-style` | `normal`, `italic` |
| | `text-align` | `left/center/right/justify` |
| | `text-decoration` | `none`, `underline`, `line-through` |
| | `line-height`, `letter-spacing` | giãn dòng / chữ |
| **Nền** | `background-color`, `background-image`, `background-size: cover` | |
| **Hộp (box)** | `width/height`, `margin` (ngoài), `padding` (trong), `border: 1px solid #333`, `border-radius`, `box-shadow` | |
| **Bố cục** | `display: block/inline/inline-block/none/flex/grid`, `position: static/relative/absolute/fixed/sticky`, `float`, `z-index` | |
| **Danh sách** | `list-style-type`, `list-style: none` | |

- Đơn vị: **px**, **%**, **em/rem**, **vw/vh**.
- `margin: 10px 20px` = trên-dưới 10, trái-phải 20; `margin: auto` + `width` → **căn giữa khối**.

---

## PHẦN E — CƠ SỞ DỮ LIỆU & SQL (Tin 11: Bài 11–23)

### E1. Khái niệm
- **CSDL (database)**: tập dữ liệu có cấu trúc, lưu trên máy tính, phục vụ khai thác.
- **Hệ QTCSDL (DBMS)**: phần mềm quản trị CSDL (MySQL, SQL Server, Access, PostgreSQL, Oracle).
- **Bảng (table)** = các **bản ghi (record/hàng)** × **trường (field/cột)**.
- **Khoá chính (primary key)**: trường (hoặc nhóm trường) **xác định duy nhất** mỗi bản ghi, **không null, không trùng**.
- **Khoá ngoài (foreign key)**: trường tham chiếu tới **khoá chính của bảng khác** → tạo **liên kết**, bảo đảm **toàn vẹn tham chiếu**.
- CSDL **quan hệ** (bảng), **phân tán** (nhiều site) vs **tập trung**.

### E2. SQL — 4 nhóm lệnh
| Nhóm | Lệnh |
|---|---|
| **DDL** (định nghĩa) | `CREATE TABLE`, `ALTER TABLE`, `DROP TABLE` |
| **DML** (dữ liệu) | `INSERT`, `UPDATE`, `DELETE`, `SELECT` |
| **DCL** (quyền) | `GRANT`, `REVOKE` |
| **TCL** (giao dịch) | `COMMIT`, `ROLLBACK` |

### E3. Truy vấn
```sql
SELECT <danh sách trường>       -- hoặc * (tất cả)
FROM <bảng>
WHERE <điều kiện>               -- AND, OR, NOT, LIKE, BETWEEN, IN, IS NULL
GROUP BY <trường> HAVING <điều kiện nhóm>
ORDER BY <trường> [ASC|DESC]    -- ASC mặc định
```
- Hàm gộp: `COUNT(*)`, `SUM`, `AVG`, `MAX`, `MIN`.
- **Liên kết bảng**:
  - `INNER JOIN` — chỉ dòng **khớp ở cả hai bảng**.
  - `LEFT JOIN` — **tất cả bảng trái** + dòng khớp bên phải.
  - `RIGHT JOIN` — ngược lại.
- Cập nhật: `INSERT INTO t(cols) VALUES(...)`; `UPDATE t SET col=val WHERE ...`; `DELETE FROM t WHERE ...` (**thiếu WHERE = xoá cả bảng**).

### E4. Bảo mật & quản trị CSDL
- Nguy cơ: mất dữ liệu, rò rỉ, **SQL Injection** (dùng tham số/Prepared Statement).
- Biện pháp: **phân quyền** người dùng, sao lưu (**backup**) định kì, mã hoá, nhật kí (log).
- Quản trị: cài đặt, cấu hình, **sao lưu/phục hồi**, cấp quyền, tối ưu, giám sát.

---

## PHẦN F — TIN HỌC 11 (phần còn lại, hay xuất hiện trong đề)

- **Hệ điều hành (OS)**: quản lí phần cứng, tệp, tiến trình, người dùng; Windows, Linux, macOS, Android, iOS. **Chức năng**: quản lí thiết bị, lưu trữ, cấp phát tài nguyên, giao diện người dùng.
- **Phần mềm nguồn mở**: mã nguồn công khai, được sửa/phát triển (Linux, LibreOffice, Firefox, GIMP, VLC); **miễn phí ≠ nguồn mở**.
- **Bên trong máy tính**: **CPU** (ALU + Control Unit + thanh ghi), **RAM** (nhanh, mất khi tắt), **ROM**, bộ nhớ ngoài (SSD/HDD), bo mạch chủ, bus. Đơn vị: bit → byte → KB → MB → GB → TB.
- **Lưu trữ & chia sẻ tệp trên Internet**: Google Drive, OneDrive, Dropbox; quyền **xem/sửa**, chia sẻ bằng liên kết; lưu ý **bảo mật** và **bản quyền**.
- **Tìm kiếm hiệu quả**: dùng **toán tử** (`""` chính xác, `-` loại trừ, `site:`, `filetype:`, `OR`), chọn nguồn tin cậy, kiểm chứng chéo.
- **Thư điện tử**: cấu trúc địa chỉ `ten@tenmien`; CC (xem), BCC (ẩn); đính kèm; **lừa đảo phishing** → không mở link lạ, kiểm tra tên miền gửi.
- **Mạng xã hội**: đăng tải, quyền riêng tư, **bắt nạt trực tuyến**, tin giả; nguyên tắc **suy nghĩ trước khi đăng**.

---

## PHẦN G — HƯỚNG NGHIỆP TIN HỌC (Tin 12: Bài 19–20, Tin 11: Bài 25–29)

- **Dịch vụ sửa chữa & bảo trì máy tính**: chẩn đoán lỗi phần cứng/phần mềm, vệ sinh, cập nhật, thay thế linh kiện; kĩ năng: kiên nhẫn, cẩn thận, giao tiếp khách.
- **Nhóm nghề quản trị thuộc ngành CNTT**: quản trị **hệ thống**, quản trị **mạng**, quản trị **CSDL**, **an toàn thông tin**, hỗ trợ người dùng (helpdesk). Yêu cầu: kiến thức hệ điều hành/mạng/CSDL, cẩn thận, trách nhiệm, học liên tục.
- **Chỉnh sửa ảnh**: lớp (layer), vùng chọn, mặt nạ; chỉnh **màu sắc** (hue/saturation/brightness), **tông màu**, cân bằng trắng; công cụ **vẽ** (pen, brush, shape); **ảnh động** (GIF, frame, timeline); **làm phim** (kịch bản → quay/dựng → hậu kì → xuất bản).

---

## PHẦN H — BẪY THI HAY GẶP (rút từ các đề đã làm)
1. "AI theo **chức năng**" → **2 loại** (hẹp/yếu và tổng quát/mạnh), không phải 3–4.
2. "Robot hình người **đầu tiên** tích hợp AI" → **Asimo (Honda, 1986)**, không phải Sophia.
3. **MYCIN** dùng **luật suy diễn** (hệ chuyên gia), **không** dùng học máy; lĩnh vực **y học**, ĐH **Stanford**, **600 luật**, từ **1972**.
4. **Dartmouth 1956** = nơi **ra đời thuật ngữ AI**; Deep Blue 1997; AlphaGo 2016; ChatGPT 2022.
5. **AIoT** giúp nhà khoa học → **giám sát môi trường & biến đổi khí hậu**.
6. "Rủi ro **an ninh, an toàn**" → **bị xâm nhập/tấn công thay đổi dữ liệu, mô hình**; "quyền riêng tư" → thu thập dữ liệu cá nhân; "hộp đen" → **minh bạch**.
7. **Hub** phát cho mọi cổng – **switch** đúng cổng trong LAN – **router** nối **các LAN** (cổng LAN/WAN).
8. **TCP** lo **chia gói, đánh số, sửa/đảm bảo tin cậy**; **IP** lo **địa chỉ + định tuyến**.
9. **UTP** = cáp **4 đôi dây xoắn**, giắc **RJ45** (không phải cáp đồng trục/quang).
10. Giao tiếp nhân văn: **Tôn trọng / Thấu hiểu / Lịch sự / Hỗ trợ** — đề hay đưa **hành vi** rồi hỏi **phẩm chất** (đặt mình vào hoàn cảnh = **thấu hiểu**; động viên an ủi = **hỗ trợ**; không lăng mạ, châm chọc = **lịch sự**; không làm tổn thương, tôn trọng riêng tư/quan điểm = **tôn trọng**).
11. HTML: **1 phần tử gốc**; `<meta charset>` nằm trong `<head>`; `title` hiện ở **tab**; `colspan` gộp **cột**, `rowspan` gộp **hàng**.
12. CSS: cùng độ ưu tiên → **mẫu viết sau thắng**; `font-family` nên có **nhiều phông dự phòng**; `margin` = **ngoài**, `padding` = **trong**.
