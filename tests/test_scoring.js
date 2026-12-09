const path = require('path'), E = require('../src/engine.js'), C = p => require(path.join(__dirname, '../config', p));
const cfg = { rules: C('legal_rules.json'), platforms: C('platforms.json'), ai_tools: C('ai_tools.json'), destinations: C('release_destinations.json') };
const { TEST_CASES } = require('./cases.js');
let fail = 0;
for (const [n, name, t, u, ok, exp] of TEST_CASES) {
  const r = E.check(t, u, cfg, 2026), p = ok(r, E, cfg); if (!p) fail++;
  const s = r.scores;
  console.log(`${p ? 'PASS' : 'FAIL'} #${String(n).padStart(2)} ${String(s.final).padStart(3)} ${r.label.padEnd(17)} R${s.rights} U${s.usage} D${s.detect} P${s.platform_risk} L${s.legal_risk}${r.overrides_applied.length ? ' [override]' : ''}  kỳ vọng ${exp}: ${name}`);
}
console.log(fail ? `\n${fail} ca KHÔNG đạt` : `\nĐạt ${TEST_CASES.length}/${TEST_CASES.length}`);
process.exit(fail ? 1 : 0);
