# DuDuaDuaz

Công cụ soát rủi ro bản quyền nhạc (giao diện tiếng Việt): chấm điểm rủi ro, soi file nhạc AI, dashboard, thị trường nhạc AI và dự báo nhạc trend. Trả lời người dùng bằng tiếng Việt.

## Cấu trúc

- `web/template.html`: toàn bộ giao diện và dữ liệu (`TREND`, `FC_META`, `FC_EXTRA`, `MKT`). Sửa ở đây, không sửa `web/index.html`.
- `python3 build.py`: ghép `src/engine.js`, `src/aidetect.js`, `config/*.json` và trọng số trong `third_party/ai-music-detector/` vào template, ra `web/index.html`.
- `src/engine.js`: công thức chấm điểm. `config/*.json`: luật nền tảng, công cụ AI, nơi phát hành.
- `src/aidetect.js`: bản port bộ soi nhạc AI của lofcz/ai-music-detector (MIT, giữ file LICENSE).
- `db/`: script và file Excel gốc của Google Sheet.
- `index.html` ở gốc chỉ chuyển hướng tới `web/` cho GitHub Pages.

## Kiểm tra trước khi publish hay push

```
pip install numpy scipy
python3 build.py
node tests/test_scoring.js        # phải đạt hết
python3 tests/aidetect_parity.py  # phải in KHỚP
```

Có ca nào không đạt thì dừng, không publish, báo lại.

## Nơi phát hành

| Thứ | Địa chỉ |
|---|---|
| Trang claude.ai (chỉ chủ xem) | artifact slug `73eb70cd-5923-4ed1-81cc-d1a9a75e4b79`, publish bằng `publish_files` với `index.html` = `web/index.html` |
| Trang công khai | https://nguyenminhtri3425.github.io/duduaduaz/ (GitHub Pages từ `main`, tự cập nhật khi push) |
| Google Sheet | `14Guln6FT6m5CumqT4MkHzOUvAxFumcd09-BNJuWiW8g` (tab `Thị trường nhạc AI`, `Luật chấm điểm`, `tracks`, `checks_log`, `test_cases`) |

## Quy tắc của chủ dự án

- Sửa Google Sheet thì ghi vào đúng file trên (cùng link), không tạo file mới.
- Không bịa số liệu; chưa chắc thì giữ nguyên và ghi rõ nguồn.
- Trong tab thị trường: nội dung về bài hát đặt lên đầu, số liệu công cụ và tuyên bố thị trường để cuối, thu gọn, chỉ để tham khảo.
- Giữ thang chữ đang dùng (12/14/16/18/22, tiêu đề co giãn, chữ thân 16px, cách dòng 1.6).
- vidIQ tốn 5 credit mỗi lần gọi; xem `vidiq_balance` trước.
- Tác vụ hằng tuần chạy 8:17 sáng thứ Hai (giờ Việt Nam) theo `docs/cap-nhat-hang-tuan.md`; tránh sửa dự án đúng lúc đó.
- Thêm hoặc bỏ mô hình, mã nguồn, nguồn dữ liệu hay nguồn tin (kể cả `MKT.src`) thì cập nhật `DuDuaDuaz_SKILL.md` cùng lúc.
