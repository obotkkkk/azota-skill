# KIẾN THỨC CẦN NHỚ — CÔNG NGHỆ 12 (Điện – Điện tử, KNTT)

Nguồn: OCR **SGK Công nghệ 12 – Công nghệ Điện – Điện tử (KNTT)**, 148 trang → `work/ocr/cn12/cn12_full.txt`.
Sách 2 phần: **Kĩ thuật điện** (Bài 1–14) và **Kĩ thuật điện tử** (Bài 15–26).

---

## PHẦN 1 — KĨ THUẬT ĐIỆN

### Bài 1–2. Tổng quan & ngành nghề
- **Kĩ thuật điện**: lĩnh vực ứng dụng điện năng vào sản xuất và đời sống (sản xuất, truyền tải, phân phối, sử dụng điện).
- Thiết bị cơ bản trong hệ thống điện: **máy phát điện, động cơ điện, máy biến áp**.
- Người đặt nền móng: **Michael Faraday (1791–1867)** — cảm ứng điện từ.
- Nghề: kĩ sư điện, kĩ thuật viên điện, thợ lắp đặt – sửa chữa điện, kĩ thuật viên điện tử, tự động hoá.

### Bài 3. Mạch điện xoay chiều ba pha ⭐ (hay ra bài tập)
- **Nguồn ba pha**: 3 sức điện động cùng biên độ, cùng tần số, **lệch pha nhau 120°** (1/3 chu kì).
- Kí hiệu: dòng điện pha **I_p**, dòng điện dây **I_d**, điện áp pha **U_p**, điện áp dây **U_d**.
  - **Điện áp pha U_p**: giữa điểm đầu và điểm cuối mỗi pha (hay giữa **dây pha và dây trung tính**).
  - **Điện áp dây U_d**: giữa **hai dây pha**.
- **Nối hình sao (Y)**: 3 điểm cuối nối chung thành **điểm trung tính O** → có thể ra **3 dây** (Y không dây trung tính) hoặc **4 dây** (có dây trung tính).
  - **U_d = √3 · U_p** ; **I_d = I_p**
- **Nối hình tam giác (Δ)**: điểm cuối pha này nối điểm đầu pha kia.
  - **U_d = U_p** ; **I_d = √3 · I_p**
- Tải ba pha **đối xứng**: 3 tổng trở bằng nhau → dòng trong dây trung tính **= 0**.
- Tổng trở tải: **Z = √(R² + X²)**, `X = X_L − X_C`, **X_L = ωL = 2πfL**, **X_C = 1/(ωC) = 1/(2πfC)**, **ω = 2πf**.
- Ví dụ SGK: U_p = 220 V, R = 50 Ω nối sao → I_p = I_d = 220/50 = **4,4 A**; U_d = 220√3 ≈ **381 V**.

### Bài 4. Hệ thống điện quốc gia
- 3 khâu: **sản xuất → truyền tải → phân phối** (tiêu thụ).
- **Lưới truyền tải**: điện áp **cao** (220 kV, 500 kV…) đưa điện từ nhà máy đến trạm biến áp trung tâm.
- **Lưới phân phối**: điện áp **≤ 110 kV**, từ trạm phân phối chính đến tải.
- **Cấp điện áp**: **hạ áp ≤ 1 kV**; **trung áp > 1 kV đến 35 kV**; **cao áp > 35 kV đến 220 kV**; **siêu cao áp > 220 kV**.
- Trạm biến áp: **tăng áp** (đầu nguồn, giảm hao phí truyền tải) và **hạ áp** (gần nơi tiêu thụ).

### Bài 5. Sản xuất điện năng
| Nhà máy | Nguyên lí | Ưu / nhược |
|---|---|---|
| **Nhiệt điện** | đốt than/khí → hơi → tuabin → máy phát | ổn định, chủ động; **ô nhiễm**, phụ thuộc nhiên liệu |
| **Thuỷ điện** | thế năng nước → tuabin nước | sạch, rẻ; phụ thuộc mùa, ảnh hưởng môi trường |
| **Điện mặt trời** | pin quang điện: quang năng → điện năng | sạch, phân tán; **công suất phụ thuộc bức xạ**, giá cao |
| **Điện gió** | tuabin gió | sạch; ồn, phụ thuộc gió |
| **Điện hạt nhân** | phân hạch → nhiệt → hơi | công suất lớn; **chất thải phóng xạ**, rủi ro |

### Bài 7. Mạng điện hạ áp dùng trong sinh hoạt ⭐ (số liệu dễ hỏi)
- **Điện áp định mức: 380/220 V** — **tần số 50 Hz** — **ba pha bốn dây** (3 dây pha + 1 dây trung tính).
- Sai số cho phép về điện áp (SGK: ±5% với lưới hạ áp).
- Việt Nam: **220 V – 50 Hz**; Bắc Mỹ: **110 V**.
- Kết nối từ **công tơ điện** → đường rẽ nhánh của mạng hạ áp → **tủ điện** trong nhà.

### Bài 8. Hệ thống điện trong gia đình
- Thiết bị: **công tơ điện**, **aptomat tổng**, **aptomat nhánh**, **ổ cắm**, **công tắc**, **đèn**, **dây dẫn (L – pha, N – trung tính, PE – bảo vệ)**.
- **Aptomat (CB)**: đóng – cắt và **bảo vệ quá tải, ngắn mạch**; **cầu chì** chỉ bảo vệ, không đóng cắt.
- **Tủ điện phân phối**: chứa thiết bị đóng cắt + bảo vệ cho các nhánh.
- Sơ đồ: **sơ đồ nguyên lí** (chức năng) và **sơ đồ lắp đặt** (vị trí, dây).

### Bài 9–10. Thiết bị điện & thiết kế, lắp đặt mạch điện cơ bản
- Thiết bị đóng cắt: công tắc, cầu dao, aptomat, rơ le, khởi động từ.
- Thiết bị bảo vệ: cầu chì, aptomat, rơ le nhiệt.
- Thiết bị tiêu thụ: đèn, quạt, động cơ, bàn là, nồi cơm.
- Quy trình: **xác định nhu cầu → chọn thiết bị, dây dẫn → vẽ sơ đồ → lắp đặt → kiểm tra, thử**.

### Bài 11. An toàn điện ⭐
- Nguy hiểm: **điện giật**, **bỏng do hồ quang**, **cháy nổ**; dòng qua người **> 10 mA** đã nguy hiểm, ~**50 mA** có thể tử vong (tuỳ thời gian).
- Nguyên nhân: chạm trực tiếp dây pha, thiết bị rò điện, vi phạm khoảng cách an toàn, ẩm ướt.
- Biện pháp: **ngắt nguồn trước khi sửa**, dùng **thiết bị bảo vệ (aptomat, RCD/chống giật)**, **nối đất – tiếp địa**, **cách điện**, **dụng cụ có tay cầm cách điện**, biển báo, không dùng tay ướt.
- Cấp cứu người bị điện giật: **cắt nguồn ngay** (không chạm trực tiếp người bệnh) → gọi cấp cứu **115** → hô hấp nhân tạo nếu cần.

### Bài 12. Tiết kiệm điện năng
- Điện năng tiêu thụ: **A = P · t** (Wh; 1 kWh = "1 số điện").
- Chọn thiết bị **nhãn năng lượng nhiều sao** (hiệu suất cao), **đèn LED** thay đèn sợi đốt/compact.
- Thói quen: tắt khi không dùng, chế độ tiết kiệm, vệ sinh thiết bị, dùng **cảm biến/hẹn giờ**, sử dụng giờ thấp điểm.

### Bài 13–14. Khái quát kĩ thuật điện tử & nghề
- **Kĩ thuật điện tử**: ứng dụng linh kiện điện tử để xử lí tín hiệu.
- Nhánh: **điện tử tương tự** (tín hiệu liên tục) và **điện tử số** (tín hiệu rời rạc 0/1).

---

## PHẦN 2 — KĨ THUẬT ĐIỆN TỬ

### Bài 15. Điện trở, tụ điện, cuộn cảm (linh kiện thụ động) ⭐
| Linh kiện | Kí hiệu | Đơn vị | Công dụng |
|---|---|---|---|
| **Điện trở R** | hình chữ nhật/ ziczac | **Ω** (kΩ, MΩ) | **hạn chế hoặc điều chỉnh dòng điện**, **phân chia điện áp** |
| **Tụ điện C** | hai bản song song | **F** (µF, nF, pF) | **tích phóng điện**, lọc nguồn, **chặn dòng một chiều – cho xoay chiều qua**, ghép tín hiệu |
| **Cuộn cảm L** | cuộn dây | **H** (mH, µH) | **cản trở dòng xoay chiều (cảm kháng)**, tích luỹ năng lượng từ trường, lọc |

- Điện trở: `Ω`; **R = U/I**; công suất `P = U·I = I²R = U²/R`.
- Mã vòng màu (thường 4 vòng): 1–2 = trị số, 3 = **số mũ (bội)**, 4 = **sai số**.
  Thứ tự màu: **Đen 0 – Nâu 1 – Đỏ 2 – Cam 3 – Vàng 4 – Lục 5 – Lam 6 – Tím 7 – Xám 8 – Trắng 9**; **Nhũ vàng ±5%**, **Nhũ bạc ±10%**.
- Tụ điện: `X_C = 1/(2πfC)` — tần số càng cao, cản càng nhỏ; **tụ phân cực** phải mắc đúng chiều (+/–).
- Cuộn cảm: `X_L = 2πfL`.
- **Linh kiện thụ động** = không tự tạo năng lượng, không khuếch đại.

### Bài 16. Diode, transistor và mạch chỉnh lưu
- **Diode**: cho dòng qua **một chiều** (anode → cathode), chặn chiều ngược; dùng **chỉnh lưu**, ổn áp (Zener), phát quang (LED).
- **Transistor BJT**: 3 cực **B – C – E**, hai loại **NPN / PNP**; dùng để **khuếch đại** và **đóng cắt (khoá điện tử)**; `I_E = I_C + I_B`, hệ số **β = I_C/I_B**.
- **Mạch chỉnh lưu**: một nửa chu kì (1 diode) / cả chu kì (**4 diode – cầu chỉnh lưu**), sau đó **lọc tụ** để san phẳng.

### Bài 17–20. Mạch điện tử ứng dụng
- **Mạch phân áp** bằng điện trở; **mạch phát hiện dòng xoay chiều trong dây dẫn** (thực hành Bài 17).
- **Khuếch đại thuật toán (op-amp)**: khuếch đại, **mạch cộng đảo** — hệ số mỗi lối vào = **R_f / R_in**; mạch so sánh; mạch trừ.
- **Mạch tạo xung**, **mạch ổn áp**, **mạch điều khiển**.

### Bài 21. Tín hiệu số và các cổng logic ⭐
- **Tín hiệu số**: 2 mức **0 (thấp ~0 V)** và **1 (cao ~5 V)**; tín hiệu tương tự biến thiên liên tục.
- Hàm/cổng cơ bản: **NOT (Y = X̄)**, **AND (Y = X₁·X₂)**, **OR (Y = X₁ + X₂)**, **NAND**, **NOR**, **XOR**.
- **IC tích hợp**: **74LS08** = 4 cổng **AND** (2 lối vào); **74LS32** = 4 cổng **OR**; **74LS04** = 6 cổng **NOT**; **74LS00** = 4 cổng **NAND**; **74LS02** = 4 cổng **NOR**; **74LS86** = 4 cổng **XOR**.
- Chân IC: **chân 1** ở góc có **vạch/khuyết** (nhìn từ trên), đánh số **ngược chiều kim đồng hồ**; **GND** và **Vcc** ở 2 góc đối diện.
- **Bảng chân trị**: với n lối vào có **2ⁿ** tổ hợp.

### Bài 22. Một số mạch xử lí tín hiệu số
- Mạch **giải mã**, **đếm**, **so sánh**, **chọn kênh (MUX/DEMUX)**, **chốt/flip-flop**.
- Ứng dụng: hiển thị LED 7 đoạn, cảnh báo, điều khiển.

### Bài 23. Thực hành: mạch báo cháy
- Cảm biến **nhiệt/khói** → mạch so sánh/khuếch đại → **rơ le/còi báo**; cấp nguồn 5–12 V DC.

### Bài 24–25. Vi điều khiển & bo mạch lập trình ⭐
- **Vi điều khiển (MCU)**: máy tính tích hợp trên 1 chip, gồm khối **CPU, bộ nhớ (ROM/RAM), cổng vào/ra (I/O), bộ định thời, chuyển đổi ADC, khối truyền thông**.
- Truyền thông: **UART**, **I²C**, **SPI** (thiết bị ngoài thường dùng USB/Wi-Fi → cần khối giao tiếp).
- **Arduino Uno**: vi điều khiển **ATmega328P**, lập trình bằng **Arduino IDE**, ngôn ngữ C/C++ rút gọn; cổng **digital**, **analog**, **USB**, **nguồn**.
- Cấu trúc chương trình bắt buộc:
  - `void setup() { ... }` — chạy **một lần** khi khởi động (khai báo chân, Serial.begin…).
  - `void loop() { ... }` — chạy **lặp mãi mãi**.
- Hàm hay dùng: `pinMode(chân, INPUT/OUTPUT)`, `digitalWrite(chân, HIGH/LOW)`, `digitalRead(chân)`, `analogRead(A0)` (0–1023), `analogWrite(PWM 0–255)`, `delay(ms)`.
- Quy trình: viết code → **biên dịch (compile)** → **nạp (upload)** → chạy thử; lỗi cú pháp báo vị trí dòng.

### Bài 26. Thực hành: tự động điều chỉnh cường độ sáng
- **Cảm biến quang (LDR/quang trở)** → đọc giá trị analog → **so sánh ngưỡng** → điều khiển **PWM** cho **LED** (hoặc rơ le bật đèn khi trời tối).

---

## BẢNG BẪY THI (Công nghệ 12)
1. **Nối sao (Y)**: U_d = **√3**U_p, I_d = **I_p**. **Nối tam giác (Δ)**: U_d = **U_p**, I_d = **√3**I_p. (Đề hay đảo 2 cặp này.)
2. **Điện áp pha** = giữa **dây pha và dây trung tính**; **điện áp dây** = giữa **2 dây pha**.
3. Mạng hạ áp VN: **380/220 V – 50 Hz – 3 pha 4 dây**.
4. **Hạ áp ≤ 1 kV**, **trung áp 1–35 kV**, lưới **phân phối ≤ 110 kV**.
5. **Cầu chì** chỉ bảo vệ (không đóng cắt); **aptomat** vừa đóng cắt vừa bảo vệ **quá tải + ngắn mạch**.
6. **Điện trở**: hạn chế/điều chỉnh dòng, **phân chia điện áp**; **tụ điện**: **chặn DC, cho AC**, tích phóng; **cuộn cảm**: cản AC (X_L = 2πfL).
7. **X_C = 1/(2πfC)** → f tăng thì X_C **giảm**; X_L → f tăng thì X_L **tăng**.
8. **74LS32 = OR**, **74LS08 = AND**, **74LS04 = NOT**, **74LS00 = NAND** (dễ lộn 32/08).
9. n lối vào → **2ⁿ** hàng trong bảng chân trị.
10. Arduino: **setup() chạy 1 lần**, **loop() lặp vô hạn**; `analogRead` trả **0–1023**, `analogWrite` nhận **0–255**.
11. **Điện năng A = P·t**; 1 số điện = **1 kWh**.
12. **Máy biến áp tăng áp** đặt ở **đầu nguồn** để **giảm hao phí** trên đường dây (hao phí ∝ 1/U²).
