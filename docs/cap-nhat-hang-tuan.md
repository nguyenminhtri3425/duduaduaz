# Cập nhật hằng tuần

Tác vụ chạy theo lịch đọc file này và làm theo. Mục tiêu: số liệu trên trang và trong Google Sheet là của tuần mới, các ca kiểm thử vẫn đạt, link trang giữ nguyên.

## Địa chỉ cố định

| Thứ | Giá trị |
|---|---|
| Artifact (trang) | slug `73eb70cd-5923-4ed1-81cc-d1a9a75e4b79`, link https://claude.ai/artifact/FKEAQrh8RaxAAeMH4DDoVi |
| Google Sheet | `14Guln6FT6m5CumqT4MkHzOUvAxFumcd09-BNJuWiW8g` (tab `tracks`, `Thị trường nhạc AI`, `Luật chấm điểm`) |
| Mã nguồn trang | `web/template.html` (dữ liệu nằm trong đó), build bằng `python3 build.py` ra `web/index.html` |

## Các bước

1. **Sound trend TikTok** (vidIQ, mỗi lần gọi 5 credit; xem `vidiq_balance` trước, còn dưới 10 credit thì bỏ qua bước này và ghi lại):
   - `vidiq_tiktok_trending_sound_search` không có `query`, `limit: 20`, sort `popular`: thay mảng `const TREND = [...]` trong `web/template.html`. Mỗi dòng: `[tên, nghệ sĩ, 'song'|'original', video/ngày, lượt xem/giờ dạng '1.2M', tăng trưởng, P.xxx(...)]`. Bài giữ lại từ tuần trước thì giữ nguyên giả định quyền `P.xxx`; bài mới: âm thanh gốc dùng `P.orig()`, bài hát chưa rõ dùng `P.unver(null)`, hãng major dùng `P.major(...)`. Ghi chú tiếng Việt ngắn khi có căn cứ.
   - Cập nhật `FC_META` (thể loại, nguồn gốc) cho bài hát mới.
   - Gọi thêm một lần với `query: "AI generated music songs made with Suno"`, `limit: 15`: thay `FC_EXTRA` bằng các sound có số liệu, giữ `aiUse` = % video thuộc nhóm.
   - Cập nhật dòng nguồn ngày tháng trong mục `#trend` (`Nguồn: bảng xếp hạng TikTok của vidIQ, ...`) và câu `Tính từ số liệu 14 ngày của vidIQ (...)` trong bảng dự báo.
2. **Thị trường nhạc AI** (tìm web): tin mới trong 7 ngày về tỷ lệ nhạc AI trên Deezer / Spotify, kiện tụng và thỏa thuận cấp phép của Suno, Udio, ElevenLabs, Mureka, Lyria, nghệ sĩ AI lên bảng xếp hạng, nhạc AI viral ở Việt Nam. Chỉ sửa `const MKT = {...}` khi có nguồn đáng tin, thêm link vào `MKT.src`, đổi ngày `cập nhật dd/mm/yyyy` trong eyebrow của `#market`. Không bịa số; không chắc thì giữ nguyên.
3. **Kiểm tra** (cần `pip install numpy scipy` trước): `python3 build.py`, `node tests/test_scoring.js` (phải đạt hết), `python3 tests/aidetect_parity.py` (phải in KHỚP). Mở `web/index.html` bằng Playwright, không được có lỗi console. Có gì sai thì dừng, không publish, báo lại.
4. **Publish**: `get_artifact` lấy version hiện tại, rồi `publish_files` với `index.html` = `web/index.html`, label `Cập nhật tuần dd/mm`. Nếu phiên không có công cụ artifact (`mcp__claude-artifacts__*`), vẫn làm tiếp bước 5–6 rồi ghi rõ trong báo cáo: "Trang chưa publish, mở một phiên mới và nói: publish web/index.html của repo duduaduaz lên artifact".
5. **Google Sheet** (cùng file, không tạo file mới): ghi lại tab `Thị trường nhạc AI` nếu `MKT` đổi; thêm các bài trend mới vào tab `tracks` theo đúng cột đang có.
6. **Commit** lên nhánh `main` với message `Cập nhật tuần dd/mm/yyyy` và push.
7. **Báo cáo** ngắn bằng tiếng Việt: bài trend mới / rời bảng, số liệu thị trường thay đổi, số credit vidIQ còn lại, link trang claude.ai và link công khai https://nguyenminhtri3425.github.io/duduaduaz/ (GitHub Pages tự cập nhật sau khi push).
