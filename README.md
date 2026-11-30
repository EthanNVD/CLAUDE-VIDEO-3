# youtubeclaude-story3d

Biến **lời dẫn** (file giọng đọc và/hoặc SRT, **ngôn ngữ nào cũng được**) thành **video hoạt hình 3D kể chuyện** theo
phong cách kênh Nguyễn Văn Kê / Ricks Clips. Nhân vật 2D (đầu to, viền đen) diễn từng vế câu trong bối cảnh 3D chi tiết,
máy quay đổi góc theo từng vế, phụ đề hiện từng cụm chữ, có âm thanh nền và hiệu ứng. Khung dọc 1080×1920 hoặc ngang
1920×1080. Render bằng card đồ hoạ (NVIDIA / AMD / Intel) hoặc CPU.

**Hình vẽ hoàn toàn bằng code** (three.js + nhân vật SVG), không dùng AI tạo ảnh hay tạo video.

## Dùng nhanh
```
python tools/make.py new <ten-du-an> --format vertical      (hoặc horizontal)
# bỏ giọng đọc (.mp3/.wav) và/hoặc .srt vào projects/<ten-du-an>/input/
python tools/make.py projects/<ten-du-an> prepare            # tự nhận ngôn ngữ, thời gian từng chữ, bản chép lời
# model viết cards/_film.json (nhân vật + bối cảnh) rồi:
python tools/make.py projects/<ten-du-an> preview            # ảnh xem trước nhân vật, bối cảnh
# model viết cards/01.json ... (mỗi vế câu một nhịp) rồi:
python tools/make.py projects/<ten-du-an> cards              # biên dịch, báo lỗi rõ ràng
python tools/make.py projects/<ten-du-an> review             # ảnh tổng hợp từng nhịp để duyệt
python tools/make.py projects/<ten-du-an> audio
python tools/make.py projects/<ten-du-an> video              # -> out/<ten-du-an>.mp4
```
Trong Claude Code: skill `story3d-video` (`.claude/skills/story3d-video/SKILL.md`). Model đọc `AGENTS.md` trước,
rồi làm theo `playbook/` từng bước. Mọi tên hợp lệ (nhân vật, trang phục, đồ vật, máy quay) nằm trong `catalog/` kèm ảnh.

## Có gì bên trong
| | |
|---|---|
| `engine/` | bộ dựng phim three.js + nhân vật 2D (lấy từ RicksClips, giấy phép CC BY 4.0, xem `ATTRIBUTION.md`) |
| `kit/story_kit.js` | ~95 loại đồ vật bối cảnh: lán, nhà Việt, chùa, tam quan, nhà thờ, tháp canh, hàng rào thép gai, chiến hào, xe tăng, tàu, ruộng lúa, tre, bàn cờ, thùng quà... |
| `tools/` | `make.py` (lệnh duy nhất), `compile.py` (thẻ -> phim), `words.py` (giọng/SRT -> chữ, nhận ngôn ngữ), `mix.py` (âm thanh), `catalog.py` |
| `catalog/` | danh mục có ảnh: 509 trang phục, 47 mũ, 18 mũ sắt, 75 kiểu tóc, 150 nhân vật dựng sẵn, 144 nét mặt, 58 tư thế, các đồ vật, góc máy |
| `playbook/` | hướng dẫn từng bước cho model (tiếng Anh, ví dụ tiếng Việt) |
| `projects/demo-christmas-truce/` | ví dụ hoàn chỉnh 21 giây (đình chiến Giáng sinh 1914) |
| `reference/` | video mẫu, luật máy quay, bài học lỗi của RicksClips; hướng dẫn YouTube của repo cũ |

## Yêu cầu máy
Node 20+, Python 3.11+ (`numpy scipy pillow faster-whisper`), ffmpeg. Chạy `npm install` một lần.
Đo trên máy này (AMD RX 580): ~0,2 giây/khung ở 1080×1920 bằng GPU → video 2 phút ≈ 12 phút render.
