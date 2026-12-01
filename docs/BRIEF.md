# Bản tóm tắt: nâng cấp CLAUDE-VIDEO-3 (story3d), học từ repo claude video 2

Đây là kết quả brainstorm có thử nghiệm thật, làm trên bản sao ngoài repo.
**Trạng thái: đã đưa vào repo ngày 2026-12-01** (xem `CHANGELOG.md`), kèm phần chống lỗi người lồng vào đồ vật (`playbook/10-mistakes.md`).
Bằng chứng: thư mục `docs/brief/`.

## 1. Vấn đề (từ demo Bạch Đằng)

| điều anh thấy | nguyên nhân trong code |
|---|---|
| Bối cảnh trơ trọi, ít cây, ít đồ | Mỗi nơi chỉ có 6–7 món, đặt tay từng món trên mặt đất phẳng một màu. Kit không có cách rải đồ hàng loạt. |
| Không có chiều sâu | Nền xa chỉ là một dải đồi thấp. Sương bắt đầu từ 30 m, hết ở 260 m, nên gần như không tác dụng trong cảnh sâu 40 m. |
| Đoạn thuyền va cọc không thấy thuyền | "boat" là một cái hộp có mái. Máy quay đặt ngang mặt nước (1,9 m), sau hàng cọc, nên cọc che thuyền. Thuyền đứng yên: không va, không nghiêng, không nước bắn. |
| Không thấy quy mô | Chỉ có diễn viên có tên (2–3 lính). Không có quân đông, không có đoàn thuyền. |
| Bản đồ nghèo | Tờ giấy da chỉ có ghim và đường đỏ. Không có bờ biển, không có sông. Đường thuyền vẽ thẳng qua đất liền. |

## 2. Repo claude video 2 có gì đáng học

| thứ | nằm ở đâu trong video-2 | có dùng cho story3d? |
|---|---|---|
| Cảnh ghép lớp: lớp xa (đồi, núi, rừng, rặng cây, dừa, biển, phố), sương, hàng cây theo chiều sâu có chừa khoảng trống | `src/sets/Compose.tsx`, `library/places` | **Có.** Chuyển sang 3D thành `scatter`, `far`, `haze`. |
| Bản đồ thật theo thời kỳ: 26 file `world_<năm>.json` (từ năm 323 TCN đến 2010), `physical.json` (1430 sông, 412 hồ) | `public/maps` | **Có.** Cắt theo khung bản đồ, vẽ lên tờ giấy da. |
| `map_route`: nhiều biểu tượng (thuyền, xe…) nối đuôi nhau trên đường đi | `recipes/map_route.md` | **Có.** |
| Công thức cảnh quy mô: đám đông, hành quân, đoàn xe, hải chiến, vượt sông, chìm tàu | `recipes/` | Lấy ý: lính phụ, đoàn thuyền. |
| Thời tiết có tham số: sương, hơi ẩm, khói, mưa to, bão cát… | `src/fx/Weather.tsx` | Một phần (sương, khói, lửa). Phần còn lại để sau. |
| Thư viện sống: hồ sơ `asset.json`, ảnh thành vector, `lib match/promote` | `library/`, `tools/lib.py` | **Chưa.** Đồ trong đó là SVG 2D cho engine Remotion. Ghép vào cảnh 3D sẽ lệch phong cách. |

## 3. Đã thử gì, giữ gì, bỏ gì

Cách thử: cùng lời Bạch Đằng 20 giây, dựng lại trên bản sao, so cạnh nhau với video cũ.

| # | đề xuất | kết quả | quyết định |
|---|---|---|---|
| 1 | `scatter`: rải đồ theo hàng hoặc theo khu, tự chừa sân diễn. Món mới: lau sậy, rừng ngập mặn, núi đá vôi. | Khoảng 250 món chỉ cần 10 dòng thẻ. Cảnh dày hẳn. | **GIỮ** |
| 2 | Lớp nền xa `far` (núi đá vôi, rặng cây, dừa, làng) và `haze` (sương theo khoảng cách) | Có chiều sâu, chân trời mềm | **GIỮ.** Núi đá vôi còn hơi giống cột, cần chỉnh dáng và màu. |
| 3 | Thuyền chiến `junk` và cọc `coc2`, có chuyển động và hiệu ứng (chi tiết bên dưới) | Thấy rõ đoàn thuyền tràn vào, va cọc, nghiêng, nước bắn, bốc cháy | **GIỮ** |
| 4 | Máy quay cao 3/4 cho cảnh trận (`height`, `side: far_left`) | Cọc không còn che thuyền | **GIỮ.** Làm mặc định cho cảnh trận. |
| 5 | Quân đông: 18 lính phụ là rối thật, và `troops` (60 người cắt giấy nhỏ ở xa) | Có quy mô, render vẫn nhanh | **GIỮ.** Cần luật riêng cho lính phụ: compiler đang cảnh báo "hơn 5 người". |
| 6 | Tự ẩn đồ trang trí chắn ống kính, xét từng khung hình | Hết cây và cờ che mặt nhân vật | **GIỮ.** Bắt buộc đi kèm #1. |
| 7 | Nước sông `river2`: tự sáng theo màu trời, có gợn chảy | Đọc rõ là nước dưới mọi ánh sáng. Nước cũ bị đèn hoàng hôn làm xám. | **GIỮ.** Giảm gợn thêm một chút. |
| 8 | Bản đồ thật (chi tiết bên dưới) | Thấy đúng đường biển Quảng Châu → Bạch Đằng | **GIỮ** |
| 9 | kit3d có sẵn trong engine: mây thật, cây chi tiết | Mây trắng xanh lạc màu trời hoàng hôn. Khác biệt nhỏ. Tài liệu engine ghi chậm 3–4 lần. | **BỎ** (để sau) |

Chi tiết #3:
- `junk` (thuyền chiến) có:
  - thân cong;
  - lâu đuôi;
  - buồm có nẹp;
  - cờ đuôi nheo;
  - mái chèo chèo thật;
  - khiên;
  - mắt vẽ ở mũi;
  - lính trên boong.
- `coc2`: ba hàng cọc đầu bịt sắt.
- Chuyển động:
  - `anim`: chạy tới, va, nghiêng, chìm dần;
  - `bob`: dập dềnh.
- Hiệu ứng: nước bắn, lửa, khói.

Chi tiết #8:
- bờ biển và ranh giới thời kỳ (`world_1100`);
- sông;
- nhãn vùng: NAM HÁN, GIAO CHÂU, BIỂN ĐÔNG;
- khung nhìn `view`;
- điểm ẩn để đường thuyền đi vòng qua biển;
- đoàn 5 thuyền chạy trên đường.

**Chi phí:** 310 ms/khung, trước đây khoảng 200 ms (RX 580, 2 luồng GPU). Video 1 phút mất khoảng 9–10 phút render.

**Lỗi sẵn có tìm thấy khi thử:** điểm bản đồ viết dạng `{"name", "lon", "lat"}` trong `route` làm compiler sập (`unhashable type: 'dict'` ở `resolve_map`).

## 4. Kế hoạch đưa vào repo (khi anh duyệt)

1. **kit, rải cảnh:**
   - `scatter` (hàng/khu, `clear`, chừa sân diễn);
   - món "scenery": không anchor, không box camera, không đổ bóng;
   - tự ẩn đồ chắn ống kính.
2. **kit, nền và món mới:**
   - `far` và `haze`;
   - món mới: `reeds`, `mangrove`, `karst`, `river2` (thay `river`), `coc2`, `junk`, thuyền Đại Việt, `troops`, `fire_fx`, `smoke_fx`, `splash_fx`.
3. **Chuyển động đồ vật** (`anim`, `bob`): thẻ viết theo lời (`"on": "mắc kẹt"`), compiler đổi chữ thành giây như đang làm với bản đồ.
4. **compiler:**
   - `extras`: lính phụ tự sinh cast, vị trí, lệch nhịp động tác; không tính vào cảnh báo "hơn 5 người";
   - khung máy quay cảnh trận (cao 3/4);
   - sửa lỗi điểm bản đồ dạng dict.
5. **Bản đồ:**
   - chép `world_<năm>.json` và `physical.json` từ video-2 (khoảng 13 MB) vào `kit/maps`;
   - compiler tự cắt theo `era` và `view`;
   - nhãn vùng;
   - đoàn biểu tượng (`icons`, `count`).
6. **Tài liệu và mẫu:**
   - `catalog/PLACES.md`: món mới, `scatter`, `far`, `haze`;
   - `playbook` 03 và 04: cảnh trận, quân đông, bản đồ;
   - ảnh catalog;
   - dựng lại demo Bạch Đằng;
   - ghi `CHANGELOG`.

Cần chỉnh thêm khi làm thật:
- cột cờ mảnh vẫn lọt giữa khung;
- biểu tượng thuyền đè nhãn "Bạch Đằng" ở cuối đường;
- dáng núi đá vôi;
- gợn nước hơi mạnh khi chạy.

## 5. Không làm lần này

- Thư viện sống và đường ảnh → vector của video-2 (đồ 2D, lệch phong cách 3D).
- kit3d mây và cây (lệch màu, chậm).
- Cảnh trận ban đêm. Bản thử dùng hoàng hôn cho dễ nhìn. Đêm cần ánh lửa chiếu sáng, sẽ làm khi đưa vào repo.

## 6. Bằng chứng (`docs/brief/`)

| file | là gì |
|---|---|
| `compare_final.mp4` | demo Bạch Đằng: trái là bản cũ, phải là bản dựng bằng repo sau khi nâng cấp (có tiếng) |
| `compare_bach_dang.mp4` | lúc thử nghiệm: trái là bản cũ, phải là bản thử |
| `cmp_sheet1.jpg`, `cmp_sheet2.jpg` | 6 khoảnh khắc trước và sau (lúc thử) |
| `before_strip.jpg`, `final_strip.jpg` | khung hình video cũ và video cuối |
| `kit3d_cmp.jpg` | thử kit3d (bỏ) |
| code | code thử đã thành code thật: `kit/story_kit.js`, `tools/compile.py`; thẻ: `projects/demo-bach-dang/cards` |
