# DuDuaDuaz_SKILL · Bảng tổng quan mô hình và nguồn tham khảo

Liệt kê mọi thứ DuDuaDuaz vay mượn hoặc tham khảo: mô hình, mã nguồn, dữ liệu, căn cứ pháp lý, tin thị trường và hạ tầng. Mỗi dòng ghi lấy từ nền tảng nào, dùng vào phần nào của trang, giấy phép và độ tin cậy.

Cập nhật: 14/12/2026. Thêm hoặc bỏ một nguồn trong code thì sửa bảng này cùng lúc.

**Mức tin cậy**
- **A**: nguồn gốc hoặc chính thức (mã nguồn, văn bản luật, thông cáo của chính nền tảng).
- **B**: báo chí hoặc trang chuyên ngành có dẫn nguồn.
- **C**: trang tổng hợp, ước tính, hoặc giả định của DuDuaDuaz cần đối chiếu lại.

## 1. Mô hình và mã nguồn vay mượn

| # | Thứ vay mượn | Nền tảng | Dùng ở đâu | Giấy phép | Tin cậy | Ghi chú |
|---|---|---|---|---|---|---|
| 1 | Bộ soi nhạc AI `ai-music-detector` (lofcz): phổ Fourier, lấy đường bao dưới, hồi quy logistic trên 3.585 tần số từ 1 đến 8 kHz | GitHub: https://github.com/lofcz/ai-music-detector | Mục "Soi file nhạc AI": `src/aidetect.js`; trọng số ở `third_party/ai-music-detector/` | MIT (đã chép `LICENSE`) | A | Viết lại bằng JavaScript để chạy trong trình duyệt. Đã so với bản Python gốc: lệch tối đa khoảng 7e-8 (`tests/aidetect_parity.py`). Chưa thử trên mẫu Suno/Udio thật. |
| 2 | Bài báo "A Fourier Explanation of AI-Music Artifacts" (ISMIR 2025) | Kỷ yếu ISMIR, được dẫn trong repo lofcz | Cơ sở lý thuyết của mục 1 và lời giải thích "vân tay" trên trang | Bài báo khoa học (chỉ trích dẫn) | A | Nhạc tạo bằng AI để lại các đỉnh tuần hoàn trong phổ tần; nhạc thu thật chỉ có nhiễu không đều. |
| 3 | Mô hình dự báo lượt xem: tăng trưởng giảm dần theo hàm mũ, chu kỳ bán rã 7 ngày, ba kịch bản thấp / cơ sở / cao | DuDuaDuaz tự xây, phỏng theo cách dự báo trend ngắn hạn thường dùng | Bảng dự báo trong tab "Thị trường nhạc AI" | Mã của dự án | C | Là giả định, không phải mô hình đã kiểm định. Số rất lớn vì vidIQ cộng lượt xem của mọi video dùng cùng sound; trang có ghi rõ. |
| 4 | Công thức chấm rủi ro: L = S_quyền × S_cách dùng / 100, rồi điều chỉnh theo khả năng bị phát hiện và độ chắc chắn | Đặc tả DuDuaDuaz v2 | `src/engine.js`, `config/legal_rules.json` | Mã của dự án | C | Trọng số do dự án đặt; cần luật sư sở hữu trí tuệ xác nhận trước khi vận hành thật. |

## 2. Dữ liệu từ nền tảng

| # | Dữ liệu | Nền tảng | Dùng ở đâu | Tin cậy | Ghi chú |
|---|---|---|---|---|---|
| 5 | Sound trend TikTok: video/ngày, lượt xem/giờ, tăng trưởng 14 ngày | vidIQ (`vidiq_tiktok_trending_sound_search`) | Mục "Nhạc trend" (`TREND`) và bảng dự báo | B | Cập nhật mỗi thứ Hai. Tốn 5 credit mỗi lần gọi. |
| 6 | Sound có nhắc tới nhạc AI (lọc "AI generated music… Suno") | vidIQ | `FC_EXTRA` trong bảng dự báo | C | Chỉ là sound có video nói về nhạc AI, chưa chắc bản thân bài là nhạc AI. |
| 7 | Cơ chế tự nhận diện bản quyền: Content ID của YouTube; tắt tiếng / gỡ video trên TikTok, Facebook, Instagram | Chính sách công khai của từng nền tảng | `config/platforms.json` (có tự nhận diện không, thường xử lý thế nào) | B | Mô tả khái quát, không phải điều khoản nguyên văn. |
| 8 | Điều khoản dùng thương mại của công cụ tạo nhạc AI (gói miễn phí / trả phí, có cấp quyền lùi về trước khi nâng gói không) | Trang Terms của Suno; "Công cụ X" là ví dụ | `config/ai_tools.json` | C | Ghi "cần đối chiếu lại Terms chính thức"; kiểm ngày 09/12/2026. |
| 9 | Phân hạng hãng (major / hãng lớn khu vực / indie) và chính sách AI của hãng, nhà phân phối | Đặc tả DuDuaDuaz; các mục trong config là ví dụ | `config/label_tiers.json`, `config/release_destinations.json` | C | "Hãng A", "Hãng C", "Nhà phân phối D" là tên giả để minh họa. |

## 3. Căn cứ pháp lý

| # | Căn cứ | Nguồn | Dùng ở đâu | Tin cậy | Ghi chú |
|---|---|---|---|---|---|
| 10 | Thời hạn bảo hộ: tác phẩm 50 năm sau khi tác giả mất; bản ghi âm 50 năm từ khi công bố; tác phẩm khuyết danh 75 năm; tính đến hết ngày 31/12 | Luật Sở hữu trí tuệ Việt Nam (Điều 27 và Điều 34) | `config/legal_rules.json` (dùng để xác định bài đã thuộc phạm vi công cộng chưa) | A | Dân ca không rõ tác giả được coi là công cộng. Cần luật sư xác nhận. |
| 11 | 94 luật chấm điểm viết thành câu dễ đọc | Tab "Luật chấm điểm" trong Google Sheet | Mục "Luật chấm" trên trang | C | Diễn giải lại từ config, không phải văn bản luật. |

## 4. Tin thị trường nhạc AI (tab "Thị trường nhạc AI")

| # | Nguồn | Nền tảng | Nội dung dùng | Tin cậy |
|---|---|---|---|---|
| 12 | Deezer Newsroom, 04/2026 và 07/2026 | https://newsroom-deezer.com | Tỷ lệ nhạc AI trong lượt tải lên mỗi ngày: 44%, rồi trên 50% | A |
| 13 | TechCrunch, 20/04/2026 | https://techcrunch.com | Xác nhận số liệu Deezer 44% | B |
| 14 | Music Business Worldwide | https://www.musicbusinessworldwide.com | TIDAL cấm nhạc hoàn toàn do AI tạo | B |
| 15 | Wikipedia: Breaking Rust, Xania Monet, Sienna Rose | https://en.wikipedia.org | Nghệ sĩ AI lên bảng xếp hạng, số stream | B |
| 16 | BeatIntel: AI artists on Billboard charts | https://www.beatintel.io | Danh sách nghệ sĩ AI trên Billboard | B |
| 17 | OneLittleWeb, SoundGen, TeamDay, Bytewaves | onelittleweb.com, soundgen.ai, teamday.ai, bytewaves.news | Thị phần và lượt truy cập của các công cụ tạo nhạc AI | C (ước tính) |
| 18 | Báo Việt Nam: Tiền Phong (2 bài), Báo Tuyên Quang, Raccoon | tienphong.vn, baotuyenquang.com.vn, raccoon.vn | Nhạc AI viral ở Việt Nam, cover bằng AI, tranh chấp bản quyền | B |

Danh sách đầy đủ, luôn khớp với trang, nằm trong `MKT.src` của `web/template.html`. Tác vụ hằng tuần có thể thêm nguồn mới vào đó; khi ấy cập nhật luôn bảng này.

## 5. Thư viện, phông chữ và hạ tầng

| # | Thứ dùng | Nền tảng | Dùng ở đâu | Giấy phép |
|---|---|---|---|---|
| 19 | Phông Be Vietnam Pro | Google Fonts | Toàn bộ giao diện | SIL Open Font License |
| 20 | NumPy, SciPy | PyPI | Chỉ dùng trong `tests/aidetect_parity.py` để làm bản đối chiếu | BSD |
| 21 | Playwright + Chromium | Có sẵn trong môi trường chạy | Kiểm tra trang không lỗi console | Apache 2.0 |
| 22 | Google Sheets / Drive | Google Workspace | Cơ sở dữ liệu `14Guln6FT6m5CumqT4MkHzOUvAxFumcd09-BNJuWiW8g` | Tài khoản của chủ dự án |
| 23 | Trang Claude (artifact) và GitHub Pages | claude.ai, github.io | Nơi phát hành trang | Tài khoản của chủ dự án |
| 24 | Tác vụ chạy theo lịch của Claude Code | claude.ai | Cập nhật 8:17 sáng thứ Hai theo `docs/cap-nhat-hang-tuan.md` | Tài khoản của chủ dự án |

## Lưu ý khi dùng lại

- Dùng lại bộ soi nhạc AI (mục 1) thì phải giữ file `third_party/ai-music-detector/LICENSE` và ghi công lofcz.
- Các mục có độ tin cậy C chỉ để tham khảo. Không dùng làm kết luận pháp lý hay số liệu chính thức.
