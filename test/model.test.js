const assert = require('node:assert/strict');
const test = require('node:test');
const M = require('../src/assets/model.js');

test('photo: 48 addresses, 8 codes and 20 exactly specified seed IDs', () => {
  const x = M.parse(M.SAMPLE);
  assert.deepEqual(x.errors, []);
  assert.equal(x.items.length, 48);
  assert.deepEqual(x.items.map(i => i.slot), Array.from({length: 48}, (_, i) => i + 1));
  const seeds = M.seeds();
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
  assert.ok(seeds.every(e => e.qrText === null));
  assert.deepEqual(x.items.slice(0, 8).map(i => map.get(i.code).code),
    ['9493G79', '9494G79', '9493G79', '9494G79', '9493G79', '9494G79', '9493K34', '9494K34']);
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

test('automatic serials reorder only neighboring pairs and keep all non-serial bytes', () => {
  const prefix = '  66087632614#T261012';
  const suffix = '#V576075# \r\n';
  const template = M.serialTemplate(prefix + '000080' + suffix);
  let sequence;
  const issued = Array.from({length: 7}, (_, i) => {
    // A rescan of a different example from the same date does not restart the established sequence.
    const label = i ? M.serialTemplate(prefix + '123456' + suffix) : template;
    assert.equal(label.key, template.key);
    const result = M.issueSerial(label, sequence, () => 0);
    sequence = JSON.parse(JSON.stringify(result.sequence));
    return result.text;
  });
  assert.deepEqual(issued, ['000080', '000082', '000081', '000084', '000083', '000086', '000085'].map(s => prefix + s + suffix));
  assert.notEqual(M.serialTemplate('66087632614#T261013000080#V576075#').key, template.key);
  assert.notEqual(M.serialTemplate('66087632614#T261012000080#V999999#').key, template.key);
});

test('only supported payloads are changed, and the last six-digit number never wraps', () => {
  for (const text of [null, '66087632614#T260230000080#V576075#', '66087632614#T26101200080#V576075#',
    '66087632614#T261012000080#V576075#X', 'T261012000080']) assert.equal(M.serialTemplate(text), null);
  const template = M.serialTemplate('A#T260101999998#VB#');
  const first = M.issueSerial(template, null, () => 0);
  const last = M.issueSerial(template, first.sequence, () => 0);
  assert.equal(first.text, 'A#T260101999998#VB#');
  assert.equal(last.text, 'A#T260101999999#VB#');
  assert.equal(M.issueSerial(template, last.sequence), null);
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
  const entries = [...M.seeds(), {code: 'A9494C49', aliases: []}, {code: 'C49', aliases: []}];
  const catalog = new Map(entries.map(entry => [entry.code, entry]));
  const resolved = M.index(entries);
  assert.deepEqual(M.suffixCandidates('NEW-A9494C49', catalog, resolved).map(e => e.code), ['A9494C49', '9494C49']);
  assert.equal(resolved.has('NEW-A9494C49'), false);
  assert.deepEqual(M.suffixCandidates('X3264', catalog, resolved).map(e => e.code), ['3264']);
  assert.deepEqual(M.suffixCandidates('X32649', catalog, resolved), []);
  assert.deepEqual(M.suffixCandidates('XC49', catalog, resolved), []);
  assert.deepEqual(M.suffixCandidates('6608509494G79', catalog, resolved), []);
  assert.deepEqual(M.suffixCandidates('9494C49', catalog, resolved), []);
});
