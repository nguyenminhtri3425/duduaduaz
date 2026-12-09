# DuDuaDuaz

Công cụ ước tính rủi ro bản quyền âm nhạc theo luật Việt Nam (đặc tả v2). Kết quả là ước tính rủi ro, không phải tư vấn pháp lý.

- `src/engine.js`: bộ máy chấm điểm (công thức nhân, 4 lớp quyền, nhạc AI, giấy phép, đích phát hành, luật cứng, tách rủi ro nền tảng / pháp lý). Chạy được cả trong Node và trình duyệt.
- `config/*.json`: legal_rules, platforms, ai_tools, release_destinations, label_tiers. Không hard-code tham số pháp lý.
- `tests/cases.js` + `tests/test_scoring.js`: 19 ca kiểm thử bắt buộc. Chạy: `node tests/test_scoring.js`
- `web/template.html` → `python3 build.py` → `web/index.html` (trang chạy độc lập, mở trực tiếp bằng trình duyệt).
- `db/make_sheet.py`: tạo file Google Sheet / Excel làm cơ sở dữ liệu nội bộ.

## Soi file nhạc AI

`src/aidetect.js` là bản JavaScript của [lofcz/ai-music-detector](https://github.com/lofcz/ai-music-detector) (MIT, giấy phép ở `third_party/ai-music-detector/LICENSE`): trích "fakeprint" phổ 1–8 kHz rồi chạy hồi quy logistic với trọng số gốc (`third_party/ai-music-detector/weights.b64`). Chạy hoàn toàn trong trình duyệt. `tests/aidetect_parity.py` so khớp bản JS với bản tham chiếu numpy/scipy.

## Cập nhật hằng tuần

Một tác vụ chạy theo lịch mỗi sáng thứ Hai làm theo `docs/cap-nhat-hang-tuan.md`.
