const test = require('node:test'), assert = require('node:assert');
const C = require('../js/scripts.js'), Q = require('../js/questions.js'), S = require('../js/scorer.js'), G = require('../js/grammar.js');
const ids = ['intro', ...Q.TOPICS.map(t => t.id), ...Q.ROLEPLAYS.map(t => t.id)];
const svs = [{ job: 0, student: 1, living: 2, picks: ['0-0', '2-1', '1-4'] }, { job: 3, student: 0, living: 3, picks: [] }, {}];

test('모든 주제와 유형에 세 수준의 스크립트가 있고 문법 검사를 통과한다', () => {
  for (const id of ids) { assert.ok(C.has(id), id);
    for (const ty of C.types(id)) for (const sv of svs) { let prev = 0;
      for (const lv of [1, 2, 3]) { const a = C.build(id, ty, lv, sv), t = a.map(C.plain).join(' ');
        assert.ok(a.length > prev, id + ty + lv); prev = a.length;
        assert.ok(!/undefined|[{}\[\]|]/.test(t), t); assert.deepStrictEqual(G.check(t), [], t);
        assert.ok(C.split(a.join(' ')).length >= a.length, id + ty + lv); } } }
});
test('수준이 높을수록 채점 점수도 높고, 고급은 과제를 충족한다', () => {
  const audio = n => ({ duration: n / 2, span: n / 2, pauseRatio: .2, longPauses: 0 }), weak = [];
  for (const id of ids) for (const ty of C.types(id)) {
    const r = [1, 2, 3].map(l => { const t = C.build(id, ty, l, svs[0]).map(C.plain).join(' '); return S.scoreAnswer(Q.question(id, ty), t, audio(S.words(t).length)); });
    assert.ok(r[2].overall > r[0].overall, id + ty); assert.equal(r[2].flags.length, 0, id + ty + r[2].flags);
    if (r[2].m.fn < .6) weak.push(id + ':' + ty + ' ' + r[2].m.fn.toFixed(2)); }
  assert.deepStrictEqual(weak, []);
});
test('문제의 주제 이름으로 스크립트를 찾는다', () => { for (const level of [1, 4, 6]) for (const x of Q.buildTest({ mode: 'full', level, chosen: ['golf'] })) assert.ok(C.types(Q.idOf(x.topic)).includes(x.type)); });
