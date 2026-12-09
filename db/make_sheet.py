"""Tạo DuDuaDuaz_database.xlsx: khung cơ sở dữ liệu nội bộ (tracks, lịch sử kiểm tra, kiểm thử, cấu hình)."""
import json, sys, pathlib
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.datavalidation import DataValidation

root = pathlib.Path(__file__).resolve().parent.parent
dump = json.load(open(sys.argv[1]))
cfg = {k: json.loads((root/'config'/f).read_text()) for k, f in
       [('rules','legal_rules.json'),('platforms','platforms.json'),('ai_tools','ai_tools.json'),('destinations','release_destinations.json')]}
wb = Workbook()
HEAD = PatternFill('solid', fgColor='2B2766'); HF = Font(bold=True, color='FFFFFF')

def sheet(ws, headers, rows, widths=None, note=None):
    start = 1
    if note:
        ws.cell(1, 1, note).font = Font(italic=True, color='666666'); start = 2
    for c, h in enumerate(headers, 1):
        x = ws.cell(start, c, h); x.fill = HEAD; x.font = HF; x.alignment = Alignment(wrap_text=True, vertical='top')
    for r, row in enumerate(rows, start + 1):
        for c, v in enumerate(row, 1):
            ws.cell(r, c, v)
    ws.freeze_panes = ws.cell(start + 1, 1)
    for i, w in enumerate(widths or [], 1):
        ws.column_dimensions[ws.cell(start, i).column_letter].width = w
    return start

j = lambda v: ', '.join(v) if isinstance(v, list) else v
yn = lambda v: 'yes' if v else 'no'

# 1. tracks
ws = wb.active; ws.title = 'tracks'
H = ['track_id','title','artists','isrc','iswc','origin','is_folk_or_traditional',
     'comp_authors','comp_author_alive','comp_last_death_year','comp_publisher','comp_cmo','comp_license_type',
     'deriv_exists','deriv_kind','deriv_authorized',
     'rec_label','rec_label_tier','rec_first_publication_year','rec_license_type','rec_content_id',
     'ai_is_generated','ai_tool_id','ai_plan_at_creation','ai_downloaded_on_paid_plan','ai_human_contribution','ai_prompt_mentions_real','ai_uploaded_third_party_audio',
     'data_confidence','source','note','tiktok_videos_per_day','tiktok_views_per_hour','tiktok_growth',
     'score_tiktok_personal','score_tiktok_business','score_youtube_bg_monetized','score_fb_shop_ads','verified_by','updated_on']
rows = []
for t in dump['tracks']:
    tr = t['track']; c, d, r, a = tr['composition'], tr['derivative'], tr['recording'], tr.get('ai', {})
    au = c['authors']
    rows.append([f"trend-{t['i']+1:02d}", t['title'], t['artist'], '', '', tr['origin'], yn(tr['is_folk_or_traditional']),
        ', '.join(x['name'] for x in au if x['name']) or ('(không rõ)' if not au else ''), yn(any(x.get('is_alive') for x in au)) if au else '',
        max([x.get('death_year') or 0 for x in au], default=0) or '', '', j(c['cmo']), c['license_type'],
        yn(d['exists']), d['kind'] or '', d['authorized_by_composition_owner'],
        r['label'] or '', r['label_tier'], r['first_publication_year'] or '', r['license_type'], r['content_id_registered'],
        yn(a.get('is_ai_generated')), '', '', '', '', '', '',
        tr['data_confidence'], 'vidIQ TikTok chart 24/11–07/12/2026 + giả định', tr.get('note',''), t['vpd'], t['vph'], t['gr'],
        t['scores']['tt_personal'], t['scores']['tt_business'], t['scores']['yt_bg'], t['scores']['fb_shop'], 'CHƯA XÁC MINH', '2026-12-09'])
s = sheet(ws, H, rows, [11,30,24,14,14,9,9,18,9,9,14,16,16,9,14,10,22,12,10,16,10,9,10,10,10,16,9,9,9,26,50,9,9,8,9,9,9,9,14,11],
          'Mỗi dòng một bài. Cột giá trị mã (license_type, label_tier…) dùng đúng mã trong đặc tả v2. Dữ liệu hãng/năm/Content ID của bài trend là giả định, cần xác minh.')
for col, opts in [('F','"vn,foreign,unknown"'),('M','"all_rights_reserved,cc_by,cc_by_sa,cc_by_nc,cc0,royalty_free,unknown"'),
                  ('O','"arrangement,translation,vn_lyrics_for_foreign,adaptation"'),('P','"yes,no,unknown"'),
                  ('R','"major,regional_big,indie,self,unknown"'),('T','"all_rights_reserved,cc_by,cc_by_sa,cc_by_nc,cc0,royalty_free,unknown"'),
                  ('U','"yes,no,unknown"'),('X','"free,paid,unknown"'),('Y','"yes,no,unknown"'),('Z','"prompt_only,own_lyrics,rearranged_or_rerecorded,demo_only_fully_rewritten"')]:
    dv = DataValidation(type='list', formula1=opts, allow_blank=True); ws.add_data_validation(dv); dv.add(f'{col}{s+1}:{col}2000')

# 2. checks_log
ws = wb.create_sheet('checks_log')
sheet(ws, ['check_id','checked_at','track_id','title','usage_type','platform','release_destination_id','monetized','commercial','excerpt_seconds','territory',
           'license_has','license_evidence','license_valid_to','s_rights','s_usage','s_detect','platform_risk','legal_risk','final','level','overrides_applied','reasons','next_steps','data_confidence','engine_version','json_result'],
      [], [10,18,11,28,18,12,14,9,9,9,8,8,14,12,7,7,7,8,8,7,10,30,40,40,8,10,40],
      'Lịch sử mỗi lần kiểm tra. Dán kết quả từ nút "Sao chép kết quả JSON" vào cột json_result, điền các cột tóm tắt để lọc.')

# 3. test_cases
ws = wb.create_sheet('test_cases')
sheet(ws, ['#','Tình huống','Kỳ vọng','Điểm','Mức','Rủi ro nền tảng','Rủi ro pháp lý','Luật cứng','Kết quả'],
      [[x['n'], x['name'], x['exp'], x['r']['scores']['final'], x['r']['label'], x['r']['scores']['platform_risk'], x['r']['scores']['legal_risk'],
        '; '.join(x['r']['overrides_applied']), 'Đạt' if x['pass'] else 'Không đạt'] for x in dump['tests']],
      [5,52,26,7,16,10,10,50,10], 'Kết quả 19 ca kiểm thử bắt buộc (engine v2, ngày 09/12/2026).')

# 4. legal_rules (phẳng hóa)
def flat(o, p=''):
    for k, v in o.items():
        if isinstance(v, dict): yield from flat(v, p + k + '.')
        else: yield p + k, json.dumps(v, ensure_ascii=False) if isinstance(v, list) else v
ws = wb.create_sheet('legal_rules')
sheet(ws, ['key','value'], list(flat(cfg['rules'])), [48,60], 'Bản sao legal_rules.json để luật sư SHTT duyệt. Nguồn chuẩn vẫn là file JSON.')

# 5. platforms / ai_tools / destinations
ws = wb.create_sheet('platforms')
sheet(ws, ['platform_id','name','auto_detection','typical_action'], [[k, v['name'], v['auto_detection'], v['typical_action']] for k, v in cfg['platforms'].items()], [16,40,14,20])
ws = wb.create_sheet('ai_tools')
sheet(ws, ['tool_id','name','terms_checked_on','free_commercial_use','paid_commercial_use','requires_download_on_paid_plan','user_owns_copyright_claimed','retroactive_license_on_upgrade','tool_in_litigation_with','licensed_partners','source_note'],
      [[k, v['name'], v['terms_checked_on'], v['free_plan']['commercial_use'], v['paid_plan']['commercial_use'], v['paid_plan']['requires_download_on_paid_plan'],
        v['paid_plan']['user_owns_copyright_claimed'], v['retroactive_license_on_upgrade'], j(v['tool_in_litigation_with']), j(v['licensed_partners']), v.get('source_note','')]
       for k, v in cfg['ai_tools'].items() if not k.startswith('_')], [10,20,14,12,12,14,14,14,20,16,50])
ws = wb.create_sheet('release_destinations')
sheet(ws, ['destination_id','name','type','ai_policy','in_litigation_with_ai_tools','partnered_ai_tools','requires_ownership_warranty','requires_ai_disclosure','checked_on'],
      [[k, v['name'], v['type'], v['ai_policy'], j(v['in_litigation_with_ai_tools']), j(v['partnered_ai_tools']), v['requires_ownership_warranty'], v['requires_ai_disclosure'], v['checked_on']]
       for k, v in cfg['destinations'].items() if not k.startswith('_')], [16,36,12,26,18,16,12,12,12],
      'Dữ liệu mẫu (Hãng A/C, Nhà phân phối D). Thay bằng hồ sơ thật.')
out = root/'db'/'DuDuaDuaz_database.xlsx'; wb.save(out); print(out, out.stat().st_size)
