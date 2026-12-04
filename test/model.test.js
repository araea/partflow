const assert = require('node:assert/strict');
const test = require('node:test');
const M = require('../src/assets/model.js');

test('photo: 48 addresses, 8 codes and 20 exactly specified seed IDs', () => {
  const x = M.parse(M.SAMPLE);
  assert.deepEqual(x.errors, []);
  assert.equal(x.items.length, 48);
  assert.deepEqual(x.items.map(i => i.slot), Array.from({length: 48}, (_, i) => i + 1));
  const seeds = M.seeds().filter(e => e.note === '雾灯');
  assert.equal(seeds.length, 20);
  assert.equal(seeds.filter(e => e.aliases.length).length, 8);
  assert.deepEqual(seeds.slice(-4).map(e => e.code), ['3261', '3262', '3263', '3264']);
  const map = M.index(seeds);
  assert.equal(map.size, 28);
  assert.equal(map.get('6608509493I66').code, '9493I66');
  assert.equal(map.get('6608509494I66').code, '9494I66');
  assert.equal(map.has('XXXXXX9493I66'), false);
  assert.equal(map.has('6608509493C49'), false);
  assert.ok(x.items.every(i => map.has(i.code)));
  assert.ok(seeds.every(e => M.serialTemplate(e.qrText, e.note)?.width === 6));
  assert.equal(seeds.filter(e => e.templateQr).length, 4);
  assert.deepEqual(x.items.slice(0, 8).map(i => map.get(i.code).code),
    ['9493G79', '9494G79', '9493G79', '9494G79', '9493G79', '9494G79', '9493K34', '9494K34']);
});

test('all 80 supplier tails preserve color rules, leading zeroes and placement', () => {
  const entries = M.vendorSeeds();
  assert.equal(M.seeds().length, 100);
  assert.equal(entries.length, 80);
  for (const [note, ordinary, p] of [
    ['物产', '3006 3007 3008 3009 3005 3004 2493 2494 2495 2496', '0425 0426 0424 0427 0092 0094 6819 6821 6824 6832'],
    ['乔路铭', '2827 2828 2829 2830 2831 2832 2823 2824 2825 2826', '3879 3877 3880 3878 3882 3881 3873 3874 3875 3876']
  ]) {
    const expected = [...ordinary.split(' ').flatMap(prefix => ['BD7', 'E69', 'K48'].map(color => prefix + color)), ...p.split(' ').map(prefix => prefix + 'BD7')];
    assert.deepEqual(entries.filter(e => e.note === note).map(e => e.code), expected);
  }
  assert.ok(entries.every(e => !e.aliases.length && M.validQrText(e.qrText)));
  assert.equal(entries.filter(e => e.templateQr).length, 78);
  for (const entry of entries.filter(e => e.templateQr)) {
    assert.ok(entry.qrText.startsWith(`P${entry.code}#`), entry.qrText);
    assert.doesNotMatch(entry.qrText, /^P(?:660838|660869)/);
  }
  assert.equal(M.vendorDetails('3005BD7').label, '轮眉前段（非P） · 右前 · 黑');
  assert.equal(M.vendorDetails('2823E69').label, '门下 · 右后 · 红');
  assert.equal(M.vendorDetails('0094BD7').label, '轮眉前段 · 左前 · 黑');
  assert.equal(M.catalogCategory('门下 / 物产'), '物产');
  assert.equal(M.catalogCategory('灯罩 / 雾灯', ['物产', '乔路铭']), undefined);
});

test('left and right pairs require matching primary-code prefixes and suffixes', () => {
  const groups = M.groupCatalog([...M.seeds(), ...['A9493G79', 'A9494G79', 'B9493G79'].map(code => ({code, aliases: ['9494G79']}))]);
  const g79 = groups.filter(group => group.family === 'G79').map(group => group.rows.map(({entry, side}) => [entry.code, side]));
  assert.deepEqual(g79, [[['9494G79', '左'], ['9493G79', '右']], [['A9494G79', '左'], ['A9493G79', '右']], [['B9493G79', '右']]]);
  assert.equal(groups.find(group => group.rows[0].entry.code === '3264').rows[0].side, null);
});

test('QR text accepts exact payloads and enforces the UTF-8 capacity', () => {
  assert.equal(M.validQrText('  66087632614#T261012000080#V576075#\r\n😀'), true);
  assert.equal(M.validQrText('é'.repeat(1165)), true);
  for (const invalid of [null, '', '\uD800', 'é'.repeat(1166)]) assert.equal(M.validQrText(invalid), false);
});

test('editing a QR date preserves untouched whitespace and line endings', () => {
  assert.equal(M.updateQrText(' \r\n#T260101# \r\n', ' \n#T260102# \n'), ' \r\n#T260102# \r\n');
  assert.equal(M.updateQrText('a\rb', 'a\n\nb').replace(/\r\n?/g, '\n'), 'a\n\nb');
});

test('automatic serials reorder only neighboring pairs and keep all non-serial bytes', () => {
  const prefix = '  66087632614#T261012';
  const suffix = '#V576075# \r\n';
  const template = M.serialTemplate(prefix + '000080' + suffix);
  let sequence;
  const issued = Array.from({length: 7}, () => {
    const result = M.issueSerial(template, sequence, () => 0);
    sequence = JSON.parse(JSON.stringify(result.sequence));
    return result.text;
  });
  assert.deepEqual(issued, ['000080', '000082', '000081', '000084', '000083', '000086', '000085'].map(s => prefix + s + suffix));
  assert.notEqual(M.serialTemplate('66087632614#T261013000080#V576075#').key, template.key);
  assert.equal(M.serialTemplate('66087632614#T261012000080#V999999#'), null);
});

test('only supported payloads are changed, and the last six-digit number never wraps', () => {
  for (const text of [null, '66087632614#T260230000080#V576075#', '66087632614#T26101200080#V576075#',
    '66087632614#T261012000080#V576075#X', 'T261012000080', 'A#T261012000080#V999999#']) {
    assert.equal(M.serialTemplate(text), null, text);
  }
  const template = M.serialTemplate('A#T260101999998#V576075#');
  const first = M.issueSerial(template, null, () => 0);
  const last = M.issueSerial(template, first.sequence, () => 0);
  assert.equal(first.text, 'A#T260101999998#V576075#');
  assert.equal(last.text, 'A#T260101999999#V576075#');
  assert.equal(M.issueSerial(template, last.sequence), null);
});

test('a new box may jump the serial forward, but an older label never moves it back', () => {
  const template = M.serialTemplate('A#T261012000080#V576075#');
  const next = M.issueSerial(template, {start: 80, count: 3, swap: false}, () => 1);
  assert.deepEqual(next.sequence, {start: 80, count: 4, swap: false});
  assert.equal(next.digits, '000083');

  const newBox = M.serialTemplate('A#T261012000500#V576075#');
  const adopted = M.issueSerial(newBox, {start: 80, count: 3, swap: true}, () => 1);
  assert.deepEqual(adopted.sequence, {start: 500, count: 1, swap: false});
  assert.equal(adopted.digits, '000500');

  const older = M.issueSerial(template, {start: 500, count: 2, swap: false}, () => 1);
  assert.equal(older.digits, '000502', 'an older saved label keeps the established run');

  const repaired = M.issueSerial(template, {start: 'bad', count: -1, swap: true}, () => 1);
  assert.deepEqual(repaired.sequence, {start: 80, count: 1, swap: false});
  assert.equal(repaired.digits, '000080');
});

test('serial counters merge without moving backwards', () => {
  assert.deepEqual(M.mergeSerialBatches(
    {'A#T1#VB#': {start: 10, count: 5, swap: false, latest: '000014'}},
    {'A#T1#VB#': {start: 20, count: 2, swap: false, latest: '000021'}, 'B#T1#VB#': {start: 1, count: 2, swap: true}}
  ), {
    'A#T1#VB#': {start: 20, count: 2, swap: false, latest: '000021'},
    'B#T1#VB#': {start: 1, count: 2, swap: true}
  });
  assert.deepEqual(M.mergeSerialBatches({'A#T1#VB#': {start: 10, count: 5, swap: false}}, {}),
    {'A#T1#VB#': {start: 10, count: 5, swap: false}});
});

test('Wuchan five-digit serials, static Qiaoluming and supplier mismatches', () => {
  const exact = M.index(M.seeds());
  const w = exact.get('2495BD7');
  assert.equal(w.qrText, 'P6608382495BD7#T2026112602626#V574452#');
  const t = M.serialTemplate(w.qrText, w.note);
  assert.equal(t.digits, '02626');
  const first = M.issueSerial(t);
  assert.equal(first.text, w.qrText);
  assert.equal(M.issueSerial(t, first.sequence, () => 1).text, 'P6608382495BD7#T2026112602627#V574452#');
  assert.equal(M.issueSerial(t, {start: 99999, count: 1}), null);
  assert.equal(M.serialTemplate(w.qrText.replace('20261126', '20260229')), null);
  assert.equal(M.serialTemplate(w.qrText, '雾灯'), null);
  assert.equal(M.serialTemplate(w.qrText, '备注：乔路铭'), null);
  assert.equal(M.serialTemplate(w.qrText, '物产 / 乔路铭'), null);
  assert.equal(M.serialTemplate('P6608692826BD7#T261005000001#V280088#'), null);
  for (const {code, note, qrText, templateQr} of M.seeds()) {
    const template = M.serialTemplate(qrText, note);
    if (note === '乔路铭') {
      assert.equal(template, null);
      assert.equal(qrText, templateQr ? `P${code}#T2026/10/5#V280088#` : `P660869${code}#T2026/10/5#V280088#`);
    }
    if (note === '物产') {
      const prefix = templateQr ? `P${code}` : `P660838${code}`;
      assert.match(qrText, new RegExp(`^${prefix}#T20261126\\d{5}#V574452#$`));
    }
    if (templateQr) assert.equal(M.resolvePart(qrText.split('#')[0].replace(/^P(?=\d)/, ''), exact)?.code, code);
  }
  assert.deepEqual(M.seeds(), M.seeds(), 'generated starts stay stable across restores');
});

test('preset changes preserve custom rows and only restore missing rows when requested', () => {
  const rows = new Map([
    ['2826BD7', {code: '2826BD7', note: '乔路铭', aliases: ['CUSTOM'], qrText: null}],
    ['2495BD7', {code: '2495BD7', note: '物产', aliases: [], qrText: 'saved'}],
    ['3264', {code: '3264', note: '雾灯', aliases: [], image: {}}],
    ['OTHER', {code: 'OTHER', note: '', aliases: ['3261'], qrText: null}]
  ]);
  const migration = M.presetChanges(rows, false);
  assert.equal(migration.writes.length, 1);
  assert.deepEqual(migration.writes[0].aliases, ['CUSTOM']);
  assert.match(migration.writes[0].qrText, /#V280088#/);
  const restore = M.presetChanges(rows, true);
  assert.equal(restore.added, 96);
  assert.equal(restore.conflicts, 1);
  assert.equal(restore.filled, 1);
});

test('batch labels follow exact aliases, then unique preset tails, and flag errors by row', () => {
  const entries = new Map(M.seeds().map(e => [e.code, e]));
  const exact = M.index(entries.values());
  const newLabel = 'P6608382495BD7#T2026112602631#V574452#';
  assert.deepEqual(M.batchRows(` ${newLabel} \r\n66087632614#T261012000081#V576075#\nCUSTOM | 备注 | raw#x|y\n0099`, entries, exact), [
    {code: '2495BD7', note: '', qrText: ` ${newLabel} `},
    {code: '3264', note: '', qrText: '66087632614#T261012000081#V576075#'},
    {code: 'CUSTOM', note: '备注', qrText: 'raw#x|y'}, {code: '0099', note: '', qrText: ''}
  ]);
  assert.throws(() => M.batchRows('TEST\nP6608382826BD7#T2026112602631#V574452#', entries, exact), /第 2 行.*供应商/);
  assert.throws(() => M.batchRows(`2495BD7\n${newLabel}`, entries, exact), /第 2 行.*重复/);
  entries.set('5BD7', {code: '5BD7', note: '', aliases: [], qrText: null});
  const ambiguous = 'P8888882495BD7#T2026112602631#V574452#';
  assert.throws(() => M.batchRows(ambiguous, entries, M.index(entries.values())), /唯一/);
});

test('OCR prompt asks for complete part numbers', () => {
  assert.match(M.PROMPT, /完整的零件号/);
  assert.doesNotMatch(M.PROMPT, /白名单/);
  assert.doesNotMatch(M.PROMPT, /雾灯：.*3261/);
  assert.equal(M.ocrPrompt(), M.PROMPT);
});

test('template placeholders are replaced by the full part number and keep everything else', () => {
  assert.equal(M.replacePart('P3006BD7#T2026112677363#V574452#', '3006BD7', '6608203006BD7'),
    'P6608203006BD7#T2026112677363#V574452#');
  assert.equal(M.replacePart('P6608383006BD7#T2026/10/5#V280088#', '3006BD7', 'P6608203006BD7'),
    'P6608203006BD7#T2026/10/5#V280088#');
  assert.equal(M.replacePart('P3006BD7#T2026112677363#V574452#', '3006BD7', '3006BD7'),
    'P3006BD7#T2026112677363#V574452#');
  assert.equal(M.replacePart('P3006BD7#T2026112677363#V574452#', '3006BD7', '6608203007BD7'), null);
});

test('fences, CRLF, full width punctuation, leading zero, repeated code and numeric order', () => {
  const x = M.parse('```text\r\nSORTQR/1\r\nRANGE ０９-１１\r\n000a ｜ 2 ｜ 11，09\r\n000a | 1 | 10\r\n```');
  assert.deepEqual(x.items, [{slot: 9, code: '000A'}, {slot: 10, code: '000A'}, {slot: 11, code: '000A'}]);
});

test('detects counts, gaps, duplicate and out of range, never returns a partial queue', () => {
  const x = M.parse('SORTQR/1\nRANGE 1-5\nA | 2 | 2,02,6\nB | 2 | 3,5');
  assert.equal(x.items, undefined);
  for (const word of ['数量', '重复', '范围之外', '缺 2']) assert.ok(x.errors.some(e => e.includes(word)), word);
});

test('? does not silently pass and interval is bounded', () => {
  for (const text of ['RANGE ?', 'RANGE 0-48', 'RANGE 1-999999', 'RANGE 3-2', 'RANGE 1-1\n? | 1 | 1', 'RANGE 1-1\nA | ? | 1', 'RANGE 1-1\nA | 1 | ?']) {
    assert.ok(M.parse('SORTQR/1\n' + text).errors.length, text);
  }
});

test('cross-catalog duplicate aliases/primary code rejected', () => {
  const entries = M.seeds();
  assert.throws(() => M.index([...entries, {code: 'X', aliases: ['9494I66']}]), /9494I66/);
  assert.throws(() => M.index([...entries, {code: '6608509493I66', aliases: []}]), /6608509493I66/);
  assert.throws(() => M.index([...entries, {code: '3264', aliases: []}]), /3264/);
});

test('suffix suggestions are longest first, never resolve implicitly, and do not override exact aliases', () => {
  const exact = M.index([...M.seeds(), {code: 'A9494C49', aliases: ['OTHER']}, {code: 'C49', aliases: []}]);
  assert.deepEqual(M.suffixCandidates('NEW-A9494C49', exact).map(e => e.code), ['A9494C49', '9494C49']);
  assert.equal(M.resolvePart('NEW-A9494C49', exact), undefined);
  assert.deepEqual(M.suffixCandidates('X3264', exact).map(e => e.code), ['3264']);
  for (const code of ['X32649', 'XC49', 'XOTHER', '6608509494G79', '9494C49']) assert.deepEqual(M.suffixCandidates(code, exact), []);
});

test('unique preset fog-lamp and supplier tails auto-match; exact IDs and aliases win', () => {
  const seeds = M.seeds();
  const exact = M.index(seeds);
  for (const {code} of seeds) {
    assert.equal(M.resolvePart(`660876${code}`, exact)?.code, code);
    assert.equal(M.resolvePart(code, exact)?.code, code);
    assert.equal(exact.has(`660876${code}`), false, 'auto-matching does not write aliases');
  }
  for (const code of ['660876094BD7', '6608760094E69', '6608763005BD7Z', '66087632649', '6608769494C48']) assert.equal(M.resolvePart(code, exact), undefined);
  const custom = M.index([{code: 'ABCD', aliases: []}]);
  assert.equal(M.resolvePart('XYZABCD', custom), undefined, 'custom tails still require confirmation');
  const ambiguous = [...M.seeds(), {code: '5BD7', aliases: ['MANUAL3005BD7']}, {code: 'FULL3005BD7', aliases: []}];
  const withCustom = M.index(ambiguous);
  assert.deepEqual(M.suffixCandidates('PREFIX3005BD7', withCustom).map(e => e.code), ['3005BD7', '5BD7']);
  assert.equal(M.resolvePart('PREFIX3005BD7', withCustom), undefined);
  assert.equal(M.resolvePart('MANUAL3005BD7', withCustom)?.code, '5BD7');
  assert.equal(M.resolvePart('FULL3005BD7', withCustom)?.code, 'FULL3005BD7');
});

test('relatedLists generates the example rear wheel-arch list in the other direction', () => {
  const text = `SORTQR/1
RANGE 1-34
6608203006BD7 | 29 | 1,2,3,4,5,6,7,8,9,10,11,12,13,14,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30
6608203006K48 | 1 | 15
6608390425BD7 | 4 | 31,32,33,34`;
  const parsed = M.parse(text);
  const related = M.relatedLists(parsed.items, parsed.first, parsed.last);
  assert.equal(related.label, '右后 · 轮眉后段');
  assert.deepEqual(related.companions.map(c => c.direction), ['左后']);
  assert.equal(related.companions[0].text, `SORTQR/1
RANGE 1-34
6608203007BD7 | 29 | 1,2,3,4,5,6,7,8,9,10,11,12,13,14,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30
6608203007K48 | 1 | 15
6608390426BD7 | 4 | 31,32,33,34`);
  const reverse = M.parse(related.companions[0].text);
  assert.equal(M.relatedLists(reverse.items, reverse.first, reverse.last).companions[0].direction, '右后');
});

test('relatedLists changes only direction codes across vendors, colors and P variants', () => {
  const text = `SORTQR/1
RANGE 1-5
6608382493BD7 | 1 | 1
6608382493E69 | 1 | 2
6608692823K48 | 1 | 3
6608386819BD7 | 1 | 4
6608693873BD7 | 1 | 5`;
  const parsed = M.parse(text);
  const related = M.relatedLists(parsed.items, parsed.first, parsed.last);
  assert.equal(related.label, '右后 · 门下');
  assert.deepEqual(related.companions.map(c => c.direction), ['左后', '右前', '左前']);
  assert.deepEqual(related.companions.map(c => M.parse(c.text).items.map(i => i.code)), [
    ['6608382494BD7', '6608382494E69', '6608692824K48', '6608386821BD7', '6608693874BD7'],
    ['6608382495BD7', '6608382495E69', '6608692825K48', '6608386824BD7', '6608693875BD7'],
    ['6608382496BD7', '6608382496E69', '6608692826K48', '6608386832BD7', '6608693876BD7']
  ]);
  for (const companion of related.companions) {
    assert.equal(M.parse(companion.text).errors.length, 0);
    assert.equal(M.parse(companion.text).items.length, 5);
  }
});

test('front wheel-arch lists stay within their own front or rear direction pair', () => {
  const rear = M.parse(`SORTQR/1
RANGE 1-2
6608203008BD7 | 1 | 1
6608390424BD7 | 1 | 2`);
  assert.deepEqual(M.relatedLists(rear.items, rear.first, rear.last).companions.map(c => [c.direction, M.parse(c.text).items.map(i => i.code)]),
    [['左后', ['6608203009BD7', '6608390427BD7']]]);
  const front = M.parse(`SORTQR/1
RANGE 1-2
3005BD7 | 1 | 1
0092BD7 | 1 | 2`);
  assert.deepEqual(M.relatedLists(front.items, front.first, front.last).companions.map(c => [c.direction, M.parse(c.text).items.map(i => i.code)]),
    [['左前', ['3004BD7', '0094BD7']]]);
});

test('relatedLists refuses mixed directions, mixed parts and unknown codes', () => {
  const mixed = M.parse(`SORTQR/1
RANGE 1-2
6608382493BD7 | 1 | 1
6608382494BD7 | 1 | 2`);
  assert.match(M.relatedLists(mixed.items, mixed.first, mixed.last).reason, /多个方向/);
  const parts = M.parse(`SORTQR/1
RANGE 1-2
6608382493BD7 | 1 | 1
6608203006BD7 | 1 | 2`);
  assert.match(M.relatedLists(parts.items, parts.first, parts.last).reason, /多个部位/);
  const unknown = M.parse(`SORTQR/1
RANGE 1-2
6608382493BD7 | 1 | 1
UNKNOWN | 1 | 2`);
  assert.match(M.relatedLists(unknown.items, unknown.first, unknown.last).reason, /UNKNOWN/);
});

test('templateLinks updates every related direction template with the same full prefix', () => {
  const exact = M.index(M.seeds());
  const links = M.templateLinks([
    {slot: 1, code: '6608203006BD7'},
    {slot: 2, code: '6608390425BD7'}
  ], exact);
  assert.deepEqual(links.map(({entry, fullCode}) => [entry.code, fullCode]), [
    ['3006BD7', '6608203006BD7'],
    ['3007BD7', '6608203007BD7'],
    ['0425BD7', '6608390425BD7'],
    ['0426BD7', '6608390426BD7']
  ]);
  assert.match(links[1].qrText, /^P6608203007BD7#/);
  assert.match(links[3].qrText, /^P6608390426BD7#/);
});

test('templateLinks works even when the source direction is not a template', () => {
  const entries = M.seeds().map(entry => entry.code === '3006BD7'
    ? {...entry, qrText: entry.qrText.replace('P3006BD7', 'P6608203006BD7'), templateQr: false}
    : entry);
  const links = M.templateLinks([{slot: 1, code: '6608203006BD7'}], M.index(entries));
  assert.deepEqual(links.map(({entry, fullCode}) => [entry.code, fullCode]), [
    ['3007BD7', '6608203007BD7']
  ]);
});

test('templateLinks updates all four door directions but leaves finished codes and short-only input alone', () => {
  const exact = M.index(M.seeds());
  const links = M.templateLinks([{slot: 1, code: '6608382493BD7'}], exact);
  assert.deepEqual(links.map(({entry, fullCode}) => [entry.code, fullCode]), [
    ['2493BD7', '6608382493BD7'],
    ['2494BD7', '6608382494BD7'],
    ['2496BD7', '6608382496BD7']
  ]);
  assert.deepEqual(M.templateLinks([{slot: 1, code: '3006BD7'}], exact), []);
});

test('templateLinks refuses conflicting prefixes for the same direction', () => {
  const exact = M.index(M.seeds());
  assert.deepEqual(M.templateLinks([
    {slot: 1, code: '6608203006BD7'},
    {slot: 2, code: '6608213006BD7'}
  ], exact), []);
});

test('production dates are read and replaced for fog, Wuchan and Qiaoluming labels', () => {
  const cases = [
    ['66087632614#T261011000080#V576075#', '2026-10-11', '66087632614#T261203000080#V576075#'],
    [' P6608382495BD7#T2026112602626#V574452# ', '2026-11-26', ' P6608382495BD7#T2026120302626#V574452# '],
    ['P6608692826BD7#T2026/10/5#V280088#', '2026-10-05', 'P6608692826BD7#T2026/12/3#V280088#'],
    ['P6608692826BD7#T2026/10/05#V280088#', '2026-10-05', 'P6608692826BD7#T2026/12/03#V280088#']
  ];
  for (const [text, iso, next] of cases) {
    const info = M.qrDate(text);
    assert.equal(info?.iso, iso, text);
    assert.equal(M.withQrDate(text, '2026-12-03'), next);
  }
  assert.equal(M.withQrDate('66087632614#T261012000080#V576075#', '2026-12-03'),
    '66087632614#T261203000080#V576075#', 'serial stays byte-for-byte');
  for (const bad of ['66087632614#T261232000080#V576075#', '66087632614#T261012000080#V576075#X', 'T261012']) {
    assert.equal(M.qrDate(bad), null, bad);
  }
  assert.equal(M.withQrDate('66087632614#T261012000080#V576075#', '2026-02-30'), null);
  assert.equal(M.validIsoDate('2026-2-3'), '2026-02-03');
  assert.equal(M.validIsoDate('2026-02-30'), null);
  assert.equal(M.qrDate('P1#T201012150080#V576075#')?.iso, '2020-10-12',
    'a twelve-digit fog field is parsed as YYMMDD, not as an accidental YYYYMMDD date');
  assert.equal(M.withQrDate('P1#T201012150080#V576075#', '2020-12-03'),
    'P1#T201203150080#V576075#');
});

test('date plan only refreshes old labels and spreads new dates around today', () => {
  const entries = M.seeds();
  let state = 7;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const plan = M.datePlan(entries, {
    today: new Date(2026, 11, 3), thresholdDays: 30, windowDays: 30, random
  });
  assert.equal(plan.today, '2026-12-03');
  assert.ok(plan.rows.length > 0);
  assert.equal(plan.candidates, plan.rows.length + plan.unchanged);
  assert.equal(plan.noDate, 0);
  const newDays = new Set(plan.rows.map(row => row.iso));
  assert.ok(newDays.size > Math.min(10, plan.rows.length), 'dates should not all collapse to one day');
  for (const row of plan.rows) {
    assert.notEqual(row.iso, row.oldIso);
    assert.ok(row.daysAgo >= 0 && row.daysAgo <= 30, row.daysAgo);
    assert.equal(M.qrDate(row.text)?.iso, row.iso);
    assert.equal(M.qrDate(row.text)?.part, M.qrDate(row.entry.qrText)?.part);
  }
  const recent = M.datePlan(entries, {
    today: new Date(2026, 11, 3), thresholdDays: 30, windowDays: 7, random
  });
  assert.ok(recent.rows.every(row => row.daysAgo <= 7));
  const all = M.datePlan([{code: 'A', qrText: 'P3006BD7#T2026113000001#V574452#'}], {
    today: new Date(2026, 11, 3), thresholdDays: null, windowDays: 30, random: () => 0
  });
  assert.equal(all.rows.length, 1);
  assert.equal(all.rows[0].iso, '2026-12-02');
  assert.ok(all.rows[0].iso > all.rows[0].oldIso, 'refreshing never moves a date backwards');
  const today = M.datePlan([{code: 'A', qrText: 'P3006BD7#T2026120300001#V574452#'}], {
    today: new Date(2026, 11, 3), thresholdDays: null, windowDays: 30, random: () => 0
  });
  assert.equal(today.rows.length, 0);
  assert.equal(today.unchanged, 1);
});

test('date plan skips labels without a date and accepts a latest-code text source', () => {
  const entries = [
    {code: 'A', qrText: null},
    {code: 'B', qrText: 'not a label'},
    {code: 'C', qrText: '66087632614#T261012000080#V576075#'},
    {code: 'D', qrText: 'P6608692826BD7#T2026/10/5#V280088#'}
  ];
  const plan = M.datePlan(entries, {
    today: new Date(2026, 11, 3), thresholdDays: 10, windowDays: 30, random: () => 0.25,
    textOf: entry => entry.code === 'C' ? '66087632614#T261120000081#V576075#' : entry.qrText
  });
  assert.equal(plan.noDate, 2);
  assert.deepEqual(plan.rows.map(row => row.entry.code), ['C', 'D']);
  assert.equal(plan.rows[0].oldIso, '2026-11-20');
  assert.match(plan.rows[0].text, /#T\d{6}000081#/, 'a text source outside the stored entry is used');
  assert.notEqual(plan.rows[0].text, '66087632614#T261120000081#V576075#');
  const empty = M.datePlan([{code: 'A', qrText: '66087632614#T261201000080#V576075#'}], {
    today: new Date(2026, 11, 3), thresholdDays: 30, windowDays: 30, random: () => 0
  });
  assert.equal(empty.rows.length, 0);
  assert.equal(empty.tooNew, 1);
});
