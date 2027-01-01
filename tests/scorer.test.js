// 실행: node --test tests/*.test.js
const test = require('node:test'), assert = require('node:assert');
const G = require('../js/grammar.js'), S = require('../js/scorer.js'), Q = require('../js/questions.js');

const AUDIO = { slow: n => ({ duration: n / 45 * 60, span: n / 45 * 60, pauseRatio: .5, longPauses: Math.round(n / 7) }),
  mid: n => ({ duration: n / 85 * 60, span: n / 85 * 60, pauseRatio: .32, longPauses: Math.round(n / 25) }),
  fast: n => ({ duration: n / 125 * 60, span: n / 125 * 60, pauseRatio: .18, longPauses: Math.round(n / 90) }) };
const q = (type, kw) => ({ type, kw, text: 'Sample question.' });
const QS = [q('describe', ['park', 'tree', 'walk']), q('past', ['trip', 'beach', 'hotel']), q('ask', ['gym', 'price', 'open', 'hour']), q('solve', ['phone', 'store', 'refund']), q('compare', ['phone', 'battery', 'screen'])];

// 등급 설명에 맞춰 직접 쓴 표본 답변(실제 응시자 자료 아님)
const SAMPLES = {
  novice: ['slow', ['Park. Big park. I like.', 'Trip. Jeju. Beach. Good.', 'Price? Gym open?', 'Phone no. Sorry. Refund.', 'Phone. Old phone small. New phone big.']],
  low: ['slow', [
    'I like park. Park is big. I go to park. I walk with my friend. It is good.',
    'I go to trip last year. I go to Jeju. I eat fish. The beach is beautiful. I am happy.',
    'Hello. How much is it? What time open? Thank you.',
    'Hello. I buy phone. Phone is not work. I want refund. Please help me.',
    'My old phone is small. My new phone is big. The screen is good. I like new phone.']],
  mid: ['mid', [
    'I usually go to a park near my house. It is very big and there are many trees. I like to walk there because the air is fresh. In the evening many people come with their dogs. There is a small river, so I sit on the bench and listen to music. I like this park because it is quiet.',
    'Last summer I went to Jeju with my friends. We stayed at a small hotel near the beach. On the first day it rained a lot, so we stayed in the hotel and played games. The next day the weather was good and we went swimming. I lost my phone at the beach, but my friend found it. It was a fun trip.',
    'Hi, I want to join your gym. What time do you open? How much is the price for one month? Do you have a yoga class? Can I use the locker? Thank you.',
    'Hi, I bought a phone at your store yesterday, but it does not work. I charged it all night, but the screen is black. Can I get a refund? Or can you give me another phone? Please tell me what I should do.',
    'My first phone was very small and it had no camera. The battery was good, but I could not use the internet. Now my phone has a big screen and I can watch videos. It is more expensive than my old phone, but it is very convenient. I like my phone now.']],
  high: ['fast', [
    "The park I visit most often is a riverside park about ten minutes away from my apartment. When you walk in, the first thing you notice is a long path surrounded by huge old trees, and next to it there is a quiet river where people ride bikes. In the middle of the park there is a wooden stage, and on weekends local musicians perform there while families have picnics on the grass. What I like the most is a small bench behind the flower garden, because it is peaceful and the view is incredibly beautiful when the sun goes down. Whenever I feel stressed from work, I go there after dinner and walk for about an hour, so that park is really special to me.",
    "The trip I remember the most was about three years ago, when I visited Busan with two of my college friends. We had booked a hotel near the beach, but when we arrived late at night, the receptionist told us that there was no reservation under my name. At first I panicked because every other hotel was full. Then I realized that I had chosen the wrong month on the website. I explained the situation to the manager, and luckily he was really understanding. He called another hotel that his friend managed, and they gave us a small room at a discount. After that, we walked along the beach until two in the morning and laughed about my mistake. In the end, it became one of my favorite memories, although I always check the dates carefully now.",
    "Hi, my name is Jimin and I'm calling because I recently moved here and I'm interested in joining your gym. Could you tell me how much the monthly membership costs, and is there a discount if I sign up for a whole year? Also, what time do you open on weekdays? I usually exercise before work, so I need a place that opens early. Do you offer any group classes, such as yoga or spinning? And finally, would it be possible to try the gym for a day before I decide?",
    "Hi, I'm calling about a phone that I bought at your store yesterday. Unfortunately, when I got home and turned it on, the screen kept flashing, and then it suddenly went black. I charged it for three hours because I thought the battery was dead, but it still doesn't work. I actually need it for a business trip on Friday, so I'd like to solve this quickly. Could I exchange it for a new one if I bring the receipt this afternoon? If you don't have the same model, would it be possible to get a refund instead? Or maybe you could lend me another phone while you repair this one. Please let me know which option works best for you.",
    "There are several big differences between my first phone and the one I have now. My first phone was a tiny flip phone that my parents bought me when I was in middle school. It only had a few buttons, and I used to send short messages because each one cost money. However, the battery lasted for almost a week, which is hard to imagine these days. In contrast, the smartphone I use now has a much larger screen and an excellent camera, so I use it for everything from banking to watching movies. On the other hand, I have to charge it every night, and I spend far more time looking at it than I did before. Both of them helped me stay connected with my friends, but personally I think my life was simpler in the past."]]
};
const run = name => { const [a, t] = SAMPLES[name]; const items = QS.map((q, i) => ({ q, r: S.scoreAnswer(q, t[i], AUDIO[a](S.words(t[i]).length)), text: t[i] })); return { g: S.grade(items), items }; };

test('표본 답변의 등급이 수준 순서대로 나온다', () => {
  const r = Object.keys(SAMPLES).map(k => [k, run(k).g]);
  for (const [k, g] of r) console.log(k.padEnd(7), g.level.padEnd(4), g.pos.toFixed(2), g.range.join('~'), 'I', g.inter.toFixed(2), 'A', g.adv.toFixed(2), 'total', g.overall, JSON.stringify(g.cats));
  const idx = r.map(x => x[1].lv);
  assert.ok(idx[0] <= 1, 'novice → NL/NM'); assert.ok(idx[1] >= 2 && idx[1] <= 4, 'low → NH~IM1');
  assert.ok(idx[2] >= 4 && idx[2] <= 6, 'mid → IM'); assert.ok(idx[3] >= 7, 'high → IH/AL');
});

test('맞는 문장을 틀렸다고 하지 않는다', () => {
  const clean = SAMPLES.high[1].concat(SAMPLES.mid[1], [
    "Does she like music? I saw him go home. My friend and I were happy. If I were you, I would go.", "I'm used to going there alone. I am used to living here.", "I went to shopping malls and a shopping center. There have been many changes.",
    "The number of people is growing. One of you is right. I have a two year old son.", "It was like a dream. I was interested in it. I am an interesting person.", "We waited my turn. I wanted to go. What did he eat? I had him make dinner.",
    "Two friends came and three people left. Many restaurants closed. One of my friends is here.", "They should have known. I could have gone. It has more good points than bad ones.", "I go to the gym and last week I ran.", "My friend and I are close. I want to see a movie. Every time I go there, I smile."]);
  for (const t of clean) assert.deepStrictEqual(G.check(t).map(e => e.text + ' → ' + e.fix), [], t);
});

test('자주 틀리는 표현을 찾아 고친다', () => {
  const cases = { 'He go to school': 'he goes', "She don't know": "she doesn't", 'People is kind': 'people are', 'I am go there': 'I go', "I didn't went": "didn't go", 'Yesterday I go out': 'yesterday I went', 'I meet my friend yesterday': 'I met my friend yesterday', 'It is more better': 'better', 'It is more cheap than that': 'cheaper', 'I very like it': 'I really like', 'We discussed about it': 'discussed', 'I went to home': 'went home', 'We go to shopping': 'go shopping', 'I listen music': 'listen to music', 'every days': 'every day', 'one of my friend is': 'one of my friends', 'I have two sister.': 'two sisters', 'I enjoy to swim': 'enjoy swimming', 'I was go there': 'I went', 'I was boring': 'I was bored', 'there is many trees': 'there are many', 'because of I was late': 'because I', 'when I was child': 'when I was a child', 'I am student': "I'm a student", 'since three years': 'for three years', 'I can went': 'can go', 'I want buy it': 'want to buy', 'almost people like it': 'most people', 'I get stress.': 'get stressed', 'my house have a garden': 'my house has' };
  for (const [t, fix] of Object.entries(cases)) assert.ok(G.check(t).some(e => e.fix.toLowerCase() === fix.toLowerCase()), `${t} ⇒ ${JSON.stringify(G.check(t))}`);
});

test('빈 답변, 질문 따라 읽기, 주제 이탈은 점수가 낮다', () => {
  const qq = Q.buildTest({ mode: 'single', type: 'past' })[0];
  assert.equal(S.scoreAnswer(qq, '', null).overall, 0);
  const real = run('high').items[1].r.adv;
  assert.ok(S.scoreAnswer(qq, qq.text + ' ' + qq.text, AUDIO.fast(60)).adv < real * .5);
  const { items } = run('high'); items[0].r = S.scoreAnswer(QS[0], '', null);
  assert.ok(S.grade(items).lv <= 7, '빈 답변이 있으면 AL이 나오지 않는다');
});

test('문제 세트가 형식에 맞다', () => {
  for (let i = 0; i < 200; i++) for (const level of [1, 2, 3, 4, 5, 6]) {
    const t = Q.buildTest({ mode: 'full', level, chosen: ['movie', 'cafe'] });
    assert.equal(t.length, level <= 2 ? 12 : 15);
    assert.equal(new Set(t.map(x => x.text)).size, t.length); assert.ok(t.every(x => x.text && x.kw));
  }
  for (let i = 0; i < 100; i++) for (const level of [1, 4, 6]) for (const dir of [-1, 0, 1]) {
    const t = Q.buildTest({ mode: 'full', level, chosen: ['movie', 'cafe'] }), a = Q.adjust(t, 7, dir);
    assert.deepStrictEqual(a.slice(0, 7), t.slice(0, 7)); assert.equal(new Set(a.map(x => x.text)).size, t.length);
  }
  assert.equal(Q.buildTest({ mode: 'mini', level: 4 }).length, 5);
  for (const ty of Object.keys(Q.TYPE_KO)) assert.ok(Q.buildTest({ mode: 'single', type: ty })[0].text);
});

test('피드백과 챗봇 요청문이 만들어진다', () => {
  for (const k in SAMPLES) { const { g, items } = run(k);
    for (const x of items) { const f = S.feedback(x.q, x.r); assert.ok(f.good.length + f.fix.length > 0); assert.ok(f.fix.every(Boolean)); assert.equal(f.template.length, 4); }
    assert.ok(S.nextSteps(g, items).steps.length); assert.ok(S.aiPrompt(g, items).includes('[Q5')); }
});

test('설문 항목이 모두 문제로 이어진다', () => {
  const V = Q.SURVEY, ids = new Set(Q.TOPICS.map(t => t.id));
  assert.equal(ids.size, Q.TOPICS.length);
  for (const g of V.groups) for (const [ko, id] of g.items) assert.ok(id === null || ids.has(id), ko);
  for (const t of Q.TOPICS) for (const k of ['describe', 'routine', 'past', 'compare', 'issue']) { assert.ok(t[k], t.id + k); assert.deepStrictEqual(G.check(t[k]), [], t[k]); }
  const picks = V.groups.flatMap((g, k) => g.items.map((_, i) => k + '-' + i));
  const chosen = Q.topicsFrom({ job: 0, student: 1, course: 3, living: 2, picks });
  assert.ok(chosen.includes('golf') && chosen.includes('home') && !chosen.includes('school'));
  for (let i = 0; i < 300; i++) { const t = Q.buildTest({ mode: 'full', level: 1 + i % 6, chosen }); assert.equal(new Set(t.map(x => x.text)).size, t.length); }
});
