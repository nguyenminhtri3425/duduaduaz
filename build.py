"""Ghép engine + ca kiểm thử + config/*.json vào web/index.html (trang chạy độc lập)."""
import json, pathlib
b = pathlib.Path(__file__).parent
cfg = {k: json.loads((b/'config'/f).read_text()) for k, f in
       [('rules','legal_rules.json'),('platforms','platforms.json'),('ai_tools','ai_tools.json'),('destinations','release_destinations.json')]}
t = (b/'web/template.html').read_text()
t = t.replace('/*ENGINE*/', (b/'src/engine.js').read_text()).replace('/*TESTS*/', (b/'tests/cases.js').read_text()) \
     .replace('/*CFG*/', json.dumps(cfg, ensure_ascii=False)) \
     .replace('/*AIDETECT*/', (b/'src/aidetect.js').read_text() + '\nconst AIW="' + (b/'third_party/ai-music-detector/weights.b64').read_text().strip() + '", AIB=' + (b/'third_party/ai-music-detector/bias.txt').read_text().strip() + ';')
(b/'web/index.html').write_text(t)
print('web/index.html', len(t), 'bytes')
