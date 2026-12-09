/* 19 ca kiểm thử bắt buộc (DuDuaDuaz v2). Dùng chung cho Node và trình duyệt. */
(function (root) {
  const T = (o = {}) => ({ origin: 'vn', is_folk_or_traditional: false, data_confidence: 0.9,
    ...Object.fromEntries(Object.entries(o).filter(([k]) => !['composition', 'recording', 'derivative', 'ai'].includes(k))),
    composition: { authors: [{ name: 'X', is_alive: true }], cmo: [], license_type: 'all_rights_reserved', ...(o.composition || {}) },
    derivative: { exists: false, kind: null, authorized_by_composition_owner: 'unknown', ...(o.derivative || {}) },
    recording: { label: null, label_tier: 'indie', first_publication_year: 2019, license_type: 'all_rights_reserved', content_id_registered: 'unknown', ...(o.recording || {}) },
    ai: { is_ai_generated: false, ...(o.ai || {}) } });
  const U = o => ({ platform: 'youtube', monetized: false, commercial: false, excerpt_seconds: 0, territory: 'VN', use_date: '2026-12-09', release_destination_id: null, license: { has_license: false }, ...o });
  const LIC = (u, p, extra = {}) => ({ has_license: true, evidence: 'document_uploaded', scope_usage_types: [u], scope_platforms: [p], scope_territories: ['VN'], valid_from: null, valid_to: null, ...extra });
  const vpop = { composition: { cmo: ['VCPMC'] }, recording: { label_tier: 'regional_big', content_id_registered: 'yes', label: 'Hãng lớn VN' } };
  const AI = (a, o = {}) => T({ composition: { authors: [] }, recording: { label_tier: 'self', content_id_registered: 'no' }, ai: { is_ai_generated: true, tool_id: 'suno', plan_at_creation: 'paid', downloaded_on_paid_plan: 'yes', human_contribution: 'prompt_only', prompt_mentions_real_artist_or_song: false, uploaded_third_party_audio: false, ...a }, ...o });
  const noLicAd = U({ usage_type: 'advertising', platform: 'facebook', commercial: true });
  root.TEST_CASES = [
    [1, 'Re-upload hit hãng lớn lên YouTube, bật kiếm tiền', T(vpop), U({ usage_type: 'reupload_original', monetized: true }), r => r.scores.final >= 90, '🔴 ≥ 90'],
    [2, 'Nhạc ngoại lời Việt không phép, đăng TikTok', T({ origin: 'foreign', derivative: { exists: true, kind: 'vn_lyrics_for_foreign', authorized_by_composition_owner: 'no' }, recording: { label_tier: 'self' } }), U({ usage_type: 'foreign_with_vn_lyrics', platform: 'tiktok' }), r => r.scores.final >= 90, '🔴 ≥ 90'],
    [3, 'Cover bài nhạc sĩ còn sống, YouTube, không kiếm tiền', T({ composition: { cmo: ['VCPMC'] }, recording: { label_tier: 'self' } }), U({ usage_type: 'cover' }), r => r.scores.final >= 45 && r.scores.final <= 69, '🟠 45–69'],
    [4, 'Quán cà phê phát playlist streaming cá nhân, chưa trả phí', T(vpop), U({ usage_type: 'business_background', platform: 'offline_store', commercial: true, paid_streaming: true }), r => r.scores.final >= 60, '≥ 60'],
    [5, 'Dân ca hết hạn, dùng bản thu của hãng năm 2018', T({ is_folk_or_traditional: true, composition: { authors: [] }, recording: { label_tier: 'regional_big', first_publication_year: 2018, content_id_registered: 'yes' } }), U({ usage_type: 'background_in_video', monetized: true }), r => r.scores.final >= 45, '🟠/🔴 ≥ 45'],
    [6, 'Dân ca tự hát, tự thu', T({ is_folk_or_traditional: true, composition: { authors: [] }, recording: { label_tier: 'self' } }), U({ usage_type: 'cover', monetized: true }), r => r.scores.final < 20, '🟢 < 20'],
    [7, 'Nhạc CC BY-NC trong video kiếm tiền', T({ composition: { license_type: 'cc_by_nc' }, recording: { license_type: 'cc_by_nc', content_id_registered: 'no' } }), U({ usage_type: 'background_in_video', monetized: true }), r => r.scores.final >= 45, '🟠/🔴 ≥ 45'],
    [8, 'Nhạc thư viện miễn phí dùng đúng điều kiện', T({ composition: { license_type: 'royalty_free' }, recording: { license_type: 'royalty_free', content_id_registered: 'no' } }), U({ usage_type: 'background_in_video', monetized: true }), r => r.scores.final < 20, '🟢 < 20'],
    [9, 'Trích 10 giây để bình luận, bài hãng major', T({ origin: 'foreign', recording: { label_tier: 'major', content_id_registered: 'yes' } }), U({ usage_type: 'commentary_excerpt', excerpt_seconds: 10 }), r => r.scores.final >= 20 && r.scores.final <= 69, '🟡/🟠 20–69'],
    [10, 'Không nhận diện được, độ tin cậy 0.2', T({ data_confidence: 0.2, origin: 'unknown', composition: { authors: [] }, recording: { label_tier: 'unknown', first_publication_year: null } }), U({ usage_type: 'background_in_video' }), r => r.scores.final >= 45, '≥ 45'],
    [11, 'Có giấy phép đúng phạm vi, đã upload hợp đồng', T(vpop), U({ usage_type: 'advertising', platform: 'facebook', commercial: true, license: LIC('advertising', 'facebook') }), r => r.scores.final <= 5, '🟢 ≤ 5'],
    [12, 'Nghe cá nhân', T({ recording: { label_tier: 'major', content_id_registered: 'yes' } }), U({ usage_type: 'personal_listening' }), r => r.scores.final <= 10, '🟢 ≤ 10'],
    [13, 'Giấy phép tự khai, không bằng chứng', T(vpop), U({ usage_type: 'advertising', platform: 'facebook', commercial: true, license: LIC('advertising', 'facebook', { evidence: 'self_declared' }) }), r => r.scores.final === 15 && r.license_label === 'theo khai báo', '15 + "theo khai báo"'],
    [14, 'Giấy phép đã hết hạn / sai lãnh thổ', T(vpop), U({ usage_type: 'advertising', platform: 'facebook', commercial: true, license: LIC('advertising', 'facebook', { valid_to: '2025-12-31', scope_territories: ['TH'] }) }), (r, E, cfg) => r.scores.final === E.check(T(vpop), noLicAd, cfg, 2026).scores.final, 'Bằng điểm khi không có phép'],
    [15, 'Nhạc AI gói free, đăng YouTube kiếm tiền', AI({ plan_at_creation: 'free', downloaded_on_paid_plan: 'no' }), U({ usage_type: 'background_in_video', monetized: true }), r => r.scores.final >= 75, '🔴 ≥ 75'],
    [16, 'Nhạc AI gói trả phí, tải khi đang trả phí, nhạc nền video', AI({}), U({ usage_type: 'background_in_video', monetized: true }), r => r.color === 'yellow' && r.reasons.some(x => x.startsWith('Cảnh báo')), '🟡 + cảnh báo quyền tác giả'],
    [17, 'Nhạc AI, prompt nêu tên ca sĩ/bài thật', AI({ prompt_mentions_real_artist_or_song: true }, { recording: { label_tier: 'self', content_id_registered: 'unknown' } }), U({ usage_type: 'background_in_video', monetized: true }), r => r.scores.final >= 45, '🟠/🔴 ≥ 45'],
    [18, 'Nhạc AI prompt_only gửi hãng đang kiện công cụ đó', AI({ tool_id: 'tool_x' }), U({ usage_type: 'commercial_release', platform: 'streaming_dsp', commercial: true, release_destination_id: 'label_a' }), r => r.scores.final >= 85, '🔴 ≥ 85'],
    [19, 'Bản phối mới bài còn bảo hộ, không phép, phát hành thương mại', T({ composition: { cmo: ['VCPMC'] }, derivative: { exists: true, kind: 'arrangement', authorized_by_composition_owner: 'no' }, recording: { label_tier: 'self' } }), U({ usage_type: 'commercial_release', platform: 'streaming_dsp', commercial: true }), r => r.scores.final >= 90, '🔴 ≥ 90'],
  ];
})(typeof module !== 'undefined' ? module.exports : this);
