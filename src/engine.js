/* DuDuaDuaz v2: bộ máy chấm điểm rủi ro bản quyền âm nhạc.
   Logic NHÂN (không cộng): rủi ro chỉ có khi bài còn bảo hộ VÀ cách dùng thật sự xâm phạm.
   Mọi tham số đọc từ cfg = { rules, platforms, ai_tools, destinations } (config/*.json). */
(function (root) {
  const OPEN = ['cc_by', 'cc_by_sa', 'cc_by_nc', 'royalty_free'];
  const UL = { reupload_original:'Re-upload nguyên bản', commercial_release:'Phát hành thương mại', foreign_with_vn_lyrics:'Nhạc ngoại lời Việt', remix_sample:'Remix / sample', advertising:'Quảng cáo', business_background:'Nhạc nền kinh doanh', background_in_video:'Nhạc nền trong video', cover:'Cover', live_performance:'Biểu diễn trực tiếp', commentary_excerpt:'Trích đoạn bình luận', education_noncommercial:'Giáo dục phi thương mại', personal_listening:'Nghe cá nhân' };
  const HC = { prompt_only:'Rất thấp: phần do AI tự tạo hoàn toàn rất có thể không được bảo hộ', own_lyrics:'Lời do bạn viết được bảo hộ; phần nhạc không chắc', rearranged_or_rerecorded:'Trung bình đến cao', demo_only_fully_rewritten:'Cao: gần như sáng tác của người' };
  const isCom = u => !!(u.commercial || u.monetized);
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  /* 3.1 Trạng thái từng lớp */
  function compositionStatus(t, year, R) {
    const c = t.composition || {}, lic = c.license_type || 'unknown';
    if (lic === 'cc0') return { status: 'PUBLIC', note: 'Giấy phép CC0' };
    if (OPEN.includes(lic)) return { status: 'LICENSED_OPEN', lic, note: 'Giấy phép mở ' + lic };
    const a = c.authors || [];
    if (!a.length) return t.is_folk_or_traditional && R.folk_without_known_author_is_public
      ? { status: 'PUBLIC', note: 'Dân ca / truyền thống, không rõ tác giả: coi là hết bảo hộ' }
      : { status: 'UNKNOWN', note: 'Không rõ tác giả' };
    if (a.some(x => x.death_year == null && !x.is_alive)) return { status: 'UNKNOWN', note: 'Thiếu năm mất của tác giả' };
    if (a.some(x => x.is_alive)) return { status: 'PROTECTED', note: 'Có tác giả còn sống' };
    const exp = Math.max(...a.map(x => x.death_year)) + R.composition_term_years_after_death;
    return year > exp ? { status: 'PUBLIC', note: 'Hết bảo hộ từ 01/01/' + (exp + 1) } : { status: 'PROTECTED', note: 'Bảo hộ đến 31/12/' + exp };
  }
  function derivativeStatus(t, comp) {
    const d = t.derivative || {};
    if (!d.exists) return { status: 'NONE', note: 'Không có bản phái sinh' };
    if (comp.status === 'PUBLIC') return { status: 'OWNED_OR_OPEN', note: 'Phái sinh từ tác phẩm đã hết bảo hộ' };
    const m = { yes: ['AUTHORIZED', 'Chủ lớp sáng tác đã cho phép'], no: ['UNAUTHORIZED', 'Phái sinh (' + (KIND[d.kind] || 'bản chuyển thể') + ') chưa được chủ lớp sáng tác cho phép'] }[d.authorized_by_composition_owner];
    return m ? { status: m[0], note: m[1] } : { status: 'UNKNOWN', note: 'Chưa rõ đã xin phép làm bản phái sinh chưa' };
  }
  const KIND = { arrangement:'bản phối', translation:'lời dịch', vn_lyrics_for_foreign:'lời Việt cho nhạc ngoại', adaptation:'bản chuyển thể' };
  function recordingStatus(t, year, R) {
    const r = t.recording || {}, lic = r.license_type || 'unknown';
    if (r.label_tier === 'self') return { status: 'OWNED', note: 'Tự thu âm' };
    if (lic === 'cc0') return { status: 'PUBLIC', note: 'Giấy phép CC0' };
    if (OPEN.includes(lic)) return { status: 'LICENSED_OPEN', lic, note: 'Giấy phép mở ' + lic };
    if (r.first_publication_year == null) return { status: 'UNKNOWN', note: 'Không rõ năm phát hành bản ghi' };
    const exp = r.first_publication_year + R.recording_term_years_after_publication;
    return year > exp ? { status: 'PUBLIC', note: 'Bản ghi hết bảo hộ từ 01/01/' + (exp + 1) } : { status: 'PROTECTED', note: 'Bản ghi bảo hộ đến 31/12/' + exp };
  }
  function aiStatus(t, u, tools) {
    const a = t.ai || {}, tool = tools[a.tool_id];
    if (a.uploaded_third_party_audio || a.prompt_mentions_real_artist_or_song)
      return { status: 'AI_THIRD_PARTY_RISK', note: 'Prompt nêu tên ca sĩ/bài thật hoặc tải lên audio của người khác: bản tạo ra có thể giống bài thật' };
    if (!tool) return { status: 'UNKNOWN', note: 'Chưa có hồ sơ điều khoản của công cụ AI này' };
    if (isCom(u)) {
      const planOk = a.plan_at_creation === 'paid' ? tool.paid_plan.commercial_use : a.plan_at_creation === 'free' ? tool.free_plan.commercial_use : false;
      if (!planOk) return { status: 'AI_TERMS_VIOLATION', note: 'Tạo bằng gói ' + (a.plan_at_creation || 'không rõ') + ': ' + tool.name + ' không cho gói này dùng thương mại; nâng cấp sau ' + (tool.retroactive_license_on_upgrade ? 'có' : 'không có') + ' hiệu lực hồi tố' };
      if (a.plan_at_creation === 'paid' && tool.paid_plan.requires_download_on_paid_plan && a.downloaded_on_paid_plan !== 'yes') return { status: 'AI_TERMS_VIOLATION', note: tool.name + ' chỉ cho quyền thương mại với bài tải về khi đang trả phí' };
    }
    return { status: 'AI_LICENSED_USE', note: 'Được dùng theo điều khoản ' + tool.name + ', nhưng có quyền dùng không có nghĩa là có quyền tác giả' };
  }

  /* 3.2 Giấy phép */
  function licenseCompatible(lic, u) {
    if (lic === 'cc_by_nc' && isCom(u)) return false;
    if (lic === 'cc_by_sa' && u.usage_type === 'commercial_release') return 'NEEDS_SHARE_ALIKE';
    return true;
  }
  function licenseValid(l, u) {
    if (!l || !l.has_license) return { ok: false, why: null };
    const d = u.use_date || today(), terr = u.territory || 'VN';
    if (!(l.scope_usage_types || []).includes(u.usage_type)) return { ok: false, why: 'Giấy phép không bao gồm cách dùng này' };
    if (!(l.scope_platforms || []).includes(u.platform)) return { ok: false, why: 'Giấy phép không bao gồm nền tảng này' };
    if (!(l.scope_territories || []).includes(terr)) return { ok: false, why: 'Giấy phép không bao gồm lãnh thổ ' + terr };
    if (l.valid_from && d < l.valid_from) return { ok: false, why: 'Giấy phép chưa có hiệu lực (từ ' + l.valid_from + ')' };
    if (l.valid_to && d > l.valid_to) return { ok: false, why: 'Giấy phép đã hết hạn ngày ' + l.valid_to };
    return { ok: true };
  }

  /* 3.3 Điểm thành phần */
  function layerScore(L, layer, t, u, S) {
    const s = L.status;
    if (s === 'LICENSED_OPEN') { const c = licenseCompatible(L.lic, u); return c === true ? S.LICENSED_OPEN : c === false ? S.LICENSED_OPEN_MISUSE : S.LICENSED_OPEN_NEEDS_SHARE_ALIKE; }
    if (s !== 'PROTECTED') return S[s] ?? S.UNKNOWN;
    const tier = (t.recording || {}).label_tier;
    if (layer === 'recording') return tier === 'major' ? S.PROTECTED_major : tier === 'regional_big' ? S.PROTECTED_cmo_or_regional_big : S.PROTECTED_indie;
    return ((t.composition || {}).cmo || []).length ? S.PROTECTED_cmo_or_regional_big : S.PROTECTED_indie;
  }
  function usageScore(u, R) {
    let s = R.usage_scores[u.usage_type] ?? 75;
    if (u.usage_type === 'personal_listening') return 0;
    if (u.usage_type === 'commentary_excerpt' && (u.excerpt_seconds || 0) > R.commentary_long_excerpt_seconds) s += R.commentary_long_excerpt_bonus;
    if (u.monetized) s += R.monetized_bonus;
    if (u.commercial) s += R.commercial_bonus;
    return Math.min(100, s);
  }
  function detectScore(t, u, cfg) {
    const D = cfg.rules.detect_scores;
    if (u.usage_type === 'personal_listening') return D.personal_listening;
    const r = t.recording || {}, auto = !!(cfg.platforms[u.platform] || {}).auto_detection, c = [];
    if (r.content_id_registered === 'yes' && auto) c.push(D.content_id_and_auto);
    if (['major', 'regional_big'].includes(r.label_tier) && auto) c.push(D.big_label_and_auto);
    if (u.usage_type === 'commercial_release' && (u.release_destination_id || u.platform === 'streaming_dsp')) c.push(D.release_via_label_or_distributor);
    if (['offline_store', 'event'].includes(u.platform) && ((t.composition || {}).cmo || []).length) c.push(D.offline_with_cmo);
    if (r.content_id_registered === 'unknown') c.push(D.content_id_unknown);
    if (!c.length) c.push(D.indie_no_content_id);
    return Math.max(...c);
  }

  function levelOf(s, R) {
    const L = R.levels;
    if (s <= L.low) return { level: 'LOW', label: 'Rủi ro thấp', color: 'green' };
    if (s <= L.medium) return { level: 'MEDIUM', label: 'Rủi ro trung bình', color: 'yellow' };
    if (s <= L.high) return { level: 'HIGH', label: 'Rủi ro cao', color: 'orange' };
    return { level: 'VERY_HIGH', label: 'Rủi ro rất cao', color: 'red' };
  }

  function check(t, u, cfg, year) {
    const R = cfg.rules, S = R.rights_scores, W = R.weights, O = R.overrides;
    year = year || new Date().getFullYear();
    const isAI = !!(t.ai && t.ai.is_ai_generated);
    const plat = cfg.platforms[u.platform] || { auto_detection: false };
    const dest = u.release_destination_id ? cfg.destinations[u.release_destination_id] : null;
    const layers = {}, reasons = [], steps = [], overrides = [];

    if (isAI) {
      layers.ai = aiStatus(t, u, cfg.ai_tools); layers.ai.score = S[layers.ai.status];
      layers.composition = null; layers.recording = null;
      layers.derivative = { status: 'NONE', note: 'Không áp dụng', score: 0 };
    } else {
      layers.composition = compositionStatus(t, year, R);
      layers.derivative = derivativeStatus(t, layers.composition);
      layers.recording = recordingStatus(t, year, R);
      layers.ai = null;
      for (const k of ['composition', 'derivative', 'recording']) layers[k].score = layerScore(layers[k], k, t, u, S);
    }
    const sR = Math.max(...Object.values(layers).filter(Boolean).map(l => l.score));
    const sU = usageScore(u, R), sD = detectScore(t, u, cfg), conf = t.data_confidence ?? 0.5;
    const lic = licenseValid(u.license, u), evidence = (u.license && u.license.has_license) ? (u.license.evidence || 'self_declared') : 'none';
    let score, rule = 'formula', platformRisk, legalRisk;

    if (lic.ok) {
      const strong = ['document_uploaded', 'verified'].includes(evidence);
      score = strong ? R.license_score.evidenced : R.license_score.self_declared; rule = 'license';
      reasons.push(strong ? 'Có giấy phép đúng phạm vi, còn hiệu lực, đã có bằng chứng' : 'Có giấy phép đúng phạm vi THEO KHAI BÁO: chưa có bằng chứng nên không chấm thấp nhất');
    } else if (sR === 0) {
      score = R.public_or_owned_score; rule = 'public';
      reasons.push('Mọi lớp quyền đã hết bảo hộ hoặc do bạn sở hữu');
    } else {
      const L = sR * sU / 100;
      score = L * (W.detect_base + W.detect_amp * sD / 100) + (1 - conf) * W.uncertainty_max_penalty;
      score = Math.min(100, Math.round(score));
      const sp = R.split, heavy = isCom(u) || sp.legal_heavy_usages.includes(u.usage_type);
      platformRisk = Math.round(plat.auto_detection ? score : score * sp.no_auto_detection_factor);
      legalRisk = Math.round(heavy ? score : score * sp.non_commercial_legal_factor);
      score = Math.max(platformRisk, legalRisk);

      const floor = (min, why) => { if (score < min) { score = min; overrides.push(why + ' (tối thiểu ' + min + ')'); } };
      const ob = O.obvious_infringement;
      if (sU >= ob.min_usage && sR >= ob.min_rights) floor(ob.floor, 'Vi phạm hiển nhiên: cách dùng rất nặng khi quyền còn bảo hộ');
      if (layers.derivative.status === 'UNAUTHORIZED' && isCom(u)) floor(O.unauthorized_derivative_commercial, 'Bản phái sinh không phép dùng thương mại / kiếm tiền');
      if (isAI && layers.ai.status === 'AI_TERMS_VIOLATION' && isCom(u)) floor(O.ai_terms_violation_commercial, 'Nhạc AI dùng thương mại trái điều khoản công cụ');
      if (isAI && dest && (dest.in_litigation_with_ai_tools || []).includes(t.ai.tool_id)) floor(O.destination_litigating_ai_tool, 'Đích phát hành đang kiện công cụ AI đã dùng');
      if (isAI && dest && dest.requires_ownership_warranty && t.ai.human_contribution === 'prompt_only') floor(O.ownership_warranty_prompt_only, 'Đích đòi cam kết sở hữu quyền, nhưng bài chỉ do prompt tạo ra');
      if (conf < O.low_confidence.below) floor(O.low_confidence.floor, 'Dữ liệu nhận diện quá ít');
    }
    if (u.usage_type === 'personal_listening' && score > O.personal_listening_max) { score = O.personal_listening_max; overrides.push('Nghe cá nhân (tối đa ' + O.personal_listening_max + ')'); }
    if (platformRisk == null) platformRisk = legalRisk = score;
    const lv = levelOf(score, R);

    /* Giải thích */
    if (lic.why) reasons.push(lic.why + ': chấm như chưa có phép');
    if (rule !== 'license') for (const [n, k] of [['Lớp sáng tác', 'composition'], ['Lớp phái sinh', 'derivative'], ['Lớp bản ghi', 'recording'], ['Nhạc AI', 'ai']])
      if (layers[k] && layers[k].status !== 'NONE') reasons.push(n + ': ' + layers[k].note);
    if (rule === 'formula') {
      if (u.monetized) reasons.push('Nội dung bật kiếm tiền');
      if (u.commercial) reasons.push('Mục đích thương mại');
      if (sD >= 80) reasons.push('Khả năng cao bị phát hiện (quét tự động hoặc thẩm định khi phát hành)');
      if (conf < 0.6) reasons.push('Dữ liệu chưa chắc chắn (' + Math.round(conf * 100) + '%): điểm đã được đẩy lên');
      if (u.usage_type === 'commentary_excerpt' || (u.excerpt_seconds > 0 && u.excerpt_seconds <= 15)) reasons.push('Đoạn ngắn không tự động được miễn trừ: luật không có quy tắc "dưới X giây"');
      if (layers.composition && ['PROTECTED', 'UNKNOWN'].includes(layers.composition.status)) steps.push('Xin phép lớp sáng tác (nhạc sĩ/NXB, hoặc CMO đại diện như VCPMC)');
      if (['UNAUTHORIZED', 'UNKNOWN'].includes(layers.derivative.status)) steps.push('Xin phép chủ lớp sáng tác trước khi phối lại / dịch / viết lời Việt');
      if (layers.recording && ['PROTECTED', 'UNKNOWN'].includes(layers.recording.status)) steps.push('Xin phép bản ghi từ hãng / nhà sản xuất bản ghi' + (t.recording.label ? ' (' + t.recording.label + ')' : ''));
      if (u.usage_type === 'business_background') steps.push('Ký hợp đồng phát nhạc kinh doanh; tài khoản streaming cá nhân không bao gồm quyền này');
      if (isAI && layers.ai.status === 'AI_TERMS_VIOLATION') steps.push('Tạo lại bài khi đang dùng gói trả phí và tải về ngay trong thời gian trả phí');
      if (isAI && layers.ai.status === 'AI_THIRD_PARTY_RISK') steps.push('Tạo lại bài, không nêu tên ca sĩ/bài thật và không tải audio của người khác lên');
      if (conf < 0.6) steps.push('Xác minh lại tác giả, hãng, năm phát hành trước khi quyết định');
      steps.push('Hoặc dùng nhạc thay thế an toàn (thư viện miễn phí của nền tảng, royalty-free có hợp đồng, tự sản xuất)');
    }
    if (isAI) {
      reasons.push('Khả năng được bảo hộ quyền tác giả: ' + (HC[t.ai.human_contribution] || 'chưa rõ mức đóng góp của người'));
      if (layers.ai.status === 'AI_LICENSED_USE') reasons.push('Cảnh báo: gói trả phí cho quyền dùng, không bảo đảm quyền tác giả; người khác có thể dùng lại bài mà bạn khó ngăn chặn');
      if (dest && dest.requires_ai_disclosure) steps.push('Khai báo trung thực việc dùng AI với ' + dest.name);
      steps.push('Đường an toàn hơn: dùng AI làm demo, tự viết lại giai điệu/lời, phối, thu giọng thật; lưu file project và bản nháp làm bằng chứng');
    }
    if (u.paid_streaming) reasons.push('Tài khoản streaming trả phí là quyền nghe cá nhân, không phải quyền phát công khai/kinh doanh: không được tính');
    if (rule === 'license' && evidence === 'self_declared') steps.push('Tải lên hợp đồng / bằng chứng giấy phép để hạ điểm xuống mức thấp nhất');
    if (lv.level === 'LOW') steps.push('Vẫn nên lưu bằng chứng nguồn gốc và giấy phép');

    return {
      tool: 'DuDuaDuaz',
      layers,
      scores: { rights: sR, usage: sU, detect: sD, platform_risk: platformRisk, legal_risk: legalRisk, final: score },
      overrides_applied: overrides, level: lv.level, label: lv.label, color: lv.color, rule,
      reasons, next_steps: steps, license_evidence: evidence,
      license_label: rule === 'license' && evidence === 'self_declared' ? 'theo khai báo' : null,
      typical_action: plat.typical_action || null,
      data_confidence: conf,
      limitations: ['Không phát hiện đạo nhạc (bài "mới" nhưng giống giai điệu bài khác)', 'Không thay thế việc tra cứu chủ quyền thực tế'],
      disclaimer: 'Kết quả là ước tính rủi ro, không phải tư vấn pháp lý. Với mục đích thương mại lớn, hãy tham vấn luật sư sở hữu trí tuệ.'
    };
  }

  const api = { check, compositionStatus, derivativeStatus, recordingStatus, aiStatus, licenseCompatible, licenseValid, usageScore, detectScore, USAGE_LABELS: UL, HUMAN_CONTRIB: HC };
  if (typeof module !== 'undefined') module.exports = api; else root.CopyrightEngine = api;
})(this);
