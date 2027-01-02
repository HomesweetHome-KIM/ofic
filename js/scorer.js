/* 채점 엔진. ACTFL 말하기 평가의 네 관점(과제 수행, 문장 구성, 정확성, 내용)과
   "그 등급의 과제를 꾸준히 해내는가"라는 판정 방식을 규칙으로 옮겼습니다.
   기준값은 공개된 등급 설명을 바탕으로 직접 정한 추정치이며, 실제 채점 자료로 보정한 값이 아닙니다. */
(function (root) {
  const G = typeof module !== 'undefined' ? require('./grammar.js') : root.Grammar;
  const Q = typeof module !== 'undefined' ? require('./questions.js') : root.Questions;
  const LEVELS = ['NL', 'NM', 'NH', 'IL', 'IM1', 'IM2', 'IM3', 'IH', 'AL'];
  const WEIGHT = { task: .28, text: .24, fluency: .2, accuracy: .16, vocab: .12 };
  const CAT_KO = { task: '과제 수행', text: '문장 구성', fluency: '유창성', accuracy: '문법 정확성', vocab: '어휘' };

  const lin = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
  const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
  const words = t => t.toLowerCase().replace(/[’‘]/g, "'").match(/[a-z]+(?:'[a-z]+)*|\d+/g) || [];
  const count = (t, re) => (t.match(re) || []).length;
  const variety = (t, list) => list.filter(w => new RegExp(`\\b${w}\\b`, 'i').test(t)).length;

  const SUB = ['because', 'when', 'while', 'if', 'although', 'even though', 'since', 'before', 'after', 'until', 'so that', 'who', 'which', 'where', 'as soon as', 'unless', 'whenever', 'once'];
  const LINK = ['so', 'but', 'then', 'also', 'however', 'first', 'second', 'finally', 'for example', 'for instance', 'in addition', 'therefore', 'besides', 'after that', 'actually', 'on the other hand', 'as a result', 'in the end', 'at first', 'instead', 'moreover', 'overall', 'eventually', 'that\'s why', 'these days', 'in the past', 'to be honest', 'another'];
  const ADJ = /\b(big|small|large|old|new|nice|beautiful|quiet|cozy|comfortable|modern|clean|dark|bright|huge|tiny|wide|narrow|famous|popular|delicious|spicy|sweet|tall|white|black|blue|green|red|brown|wooden|favorite|unique|colorful|peaceful|crowded|noisy|friendly|warm|cool|interesting|expensive|cheap|fresh|lovely|spacious|convenient|amazing|great|good|different|long|short|traditional|relaxing|special)\b/gi;
  const PLACE = /\b(there (?:is|are|'s)|there's|next to|in front of|near|behind|between|on the (?:left|right|wall|table|floor|second|first|third)|in the (?:middle|corner|center)|located|around|inside|outside|surrounded)\b/gi;
  const FREQ = /\b(usually|normally|always|often|sometimes|every|typically|generally|first|then|next|after|before|finally|once|twice|times a|in the morning|at night|weekdays?|weekends?|around|until)\b/gi;
  const COMP = /\b(than|more|less|better|worse|different|difference|similar|similarity|same|used to|compared|whereas|while|however|unlike|both|in the past|nowadays|these days|now|before|bigger|smaller|easier|faster|cheaper|older|changed|but)\b/gi;
  const OPIN = /\b(i think|in my opinion|i believe|i agree|i disagree|i feel|because|problem|issue|should|need to|have to|for example|for instance|as a result|cause[sd]?|solution|solve|government|people|effect|affect|reason|however|therefore|personally|concern|such as)\b/gi;
  const APOL = /\b(sorry|unfortunately|problem|the thing is|i'm calling|i am calling|actually|but|because|can't|cannot|couldn't|doesn't work|didn't work|broken|wrong|sick|hurt|explain|situation|happened)\b/gi;
  const ALT = /\b(could (?:you|i|we)|can (?:you|i|we)|would (?:you|it)|how about|what about|what if|instead|another|alternatively|if (?:you|that|it|possible|not)|maybe|is it possible|would like|i'd like|refund|exchange|reschedule|postpone|option|or)\b/gi;
  const SELF = /\b(my name|i'm|i am|i live|i work|i like|i love|i enjoy|my family|my hobby|hobbies|student|major|job|company|years old|free time|personality|from)\b/gi;
  const IRREG = new Set(Object.values(G.PAST).filter(w => !/ed$/.test(w)).concat(['was', 'were', 'did', "didn't", "wasn't", "weren't", 'could', "couldn't", 'kept', 'brought', 'taught', 'fell', 'grew', 'flew', 'sat', 'stood', 'won', 'paid', 'sang', 'swam', 'wore', 'built', 'sent', 'held', 'chose', 'forgot', 'rode', 'hurt', 'became', 'realized']));
  const PRES = new Set(Object.keys(G.PAST).filter(w => !['work', 'study', 'play', 'drink', 'walk', 'call', 'visit', 'travel', 'start', 'run', 'need', 'use', 'like', 'watch'].includes(w)).concat(['is', 'are', 'am', "i'm", "it's", "don't", "doesn't", 'goes', 'has', 'does', 'makes']));
  const NOT_PAST = new Set(['need', 'bed', 'red', 'speed', 'seed', 'feed', 'indeed', 'hundred', 'interested', 'excited', 'tired', 'bored', 'united', 'wed', 'crowded', 'married', 'supposed', 'located', 'related', 'shed', 'limited', 'advanced', 'relaxed']);

  function sentences(text) {
    let s = text.split(/[.!?]+(?=\s|$)/).map(x => x.trim()).filter(x => /[a-z]/i.test(x));
    // 문장부호 없이 길게 이어진 인식 결과는 접속사 + 주어에서 나눕니다.
    return s.flatMap(x => words(x).length > 45 && !/[,;]/.test(x) ? x.split(/\s+(?=(?:and|so|but|then)\s+(?:i|we|he|she|it|they|there|my)\b)/i) : [x]);
  }
  const isQuestion = s => /^(?:(?:and|so|also|then|ok|okay|well|hi|hello|oh|um|uh|first|second|finally|next|lastly|excuse me|by the way|my (?:first|second|third|last) question is)[,\s]+)*(?:what|when|where|who|why|how|which|is|are|do|does|did|can|could|would|will|should|may|have|has)\b/i.test(s.trim());

  function functionScore(type, text, toks, sents) {
    const past = toks.filter(w => IRREG.has(w) || (/ed$/.test(w) && w.length > 4 && !NOT_PAST.has(w))).length;
    const pres = toks.filter(w => PRES.has(w)).length;
    const pastRatio = past + pres ? past / (past + pres) : 0;
    const asked = Math.max(sents.filter(isQuestion).length, count(text, /\?/g));
    const n = re => count(text, re);
    const info = { past, pastRatio, asked };
    switch (type) {
      case 'intro': return [lin(n(SELF), 0, 4), info];
      case 'describe': return [.6 * lin(n(ADJ), 0, 6) + .4 * lin(n(PLACE), 0, 3), info];
      case 'routine': return [lin(n(FREQ), 0, 6), info];
      case 'past': return [.5 * lin(past, 1, 9) + .5 * lin(pastRatio, .25, .7), info];
      case 'compare': return [.7 * lin(n(COMP), 1, 8) + .3 * lin(Math.min(past, pres), 0, 2), info];
      case 'issue': return [lin(n(OPIN), 1, 9), info];
      case 'ask': return [lin(asked, 0, 3), info];
      case 'solve': return [.4 * lin(n(APOL), 0, 3) + .6 * lin(n(ALT), 0, 4), info];
    }
    return [0, info];
  }

  const EMPTY = { task: 0, text: 0, fluency: 0, accuracy: 0, vocab: 0 };

  /* audio: {duration, speech, span, longPauses, pauseRatio, runs} | null */
  function scoreAnswer(q, text, audio) {
    text = (text || '').trim();
    const raw = words(text);
    const fillers = count(text, /\b(um+|uh+|er+|hmm+|ah+|you know|i mean)\b/gi);
    let repeats = 0; for (let i = 1; i < raw.length; i++) if (raw[i] === raw[i - 1] && !/^(very|really|so|that|had|\d+)$/.test(raw[i])) repeats++;
    const toks = raw.filter(w => !/^(um+|uh+|er+|hmm+|ah+)$/.test(w));
    const n = toks.length;
    if (n < 3) return { skipped: true, words: n, scores: { ...EMPTY }, inter: 0, adv: 0, overall: 0, errors: [], m: { n, fillers, repeats }, flags: ['답변이 거의 인식되지 않았습니다.'] };

    const sents = sentences(text), avg = n / sents.length;
    const errors = G.check(text), per100 = errors.length / n * 100;
    const [fn, info] = functionScore(q.type, text, toks, sents);
    const low = ' ' + toks.join(' ');
    const hits = q.kw.filter(k => low.includes(' ' + k) || (/[^aeiou]e$/.test(k) && low.includes(' ' + k.slice(0, -1) + 'ing'))).length; // hike → hiking
    // 질문을 그대로 따라 읽은 답변 걸러내기
    const grams = a => { const s = []; for (let i = 0; i + 3 < a.length; i++) s.push(a.slice(i, i + 4).join(' ')); return s; };
    const qg = new Set(grams(words(q.text))), ag = grams(toks), copied = ag.length ? ag.filter(g => qg.has(g)).length / ag.length : 0;
    const rel = hits >= 2 ? 1 : hits === 1 ? .8 : .4;

    const subs = variety(text, SUB), links = variety(text, LINK);
    const wpm = audio && audio.span > 1 ? n / audio.span * 60 : null;
    const types = new Set(toks), guiraud = types.size / Math.sqrt(n);
    const longT = [...types].filter(w => w.length >= 7).length;

    const size = lin(n, 5, 60);
    const scores = {
      task: (.75 * fn + .25 * rel) * (.35 + .65 * size) * (copied > .4 ? .4 : 1),
      text: .4 * lin(n, 5, 130) + .25 * lin(subs, 0, 5) + .2 * lin(links, 0, 6) + .15 * lin(avg, 3, 12),
      fluency: wpm === null ? .5 * size + .25 * lin(n, 30, 130)
        : (.45 * lin(wpm, 30, 125) + .3 * (1 - lin(audio.pauseRatio, .15, .55)) + .25 * (1 - lin(audio.longPauses / audio.span * 60, .5, 7))) * (.3 + .7 * size) * (1 - .25 * lin((fillers + repeats) / n, .03, .2)),
      accuracy: (1 - lin(per100, .5, 12)) * (.2 + .8 * lin(n, 5, 45)),
      vocab: .65 * lin(guiraud, 2, 7.8) + .35 * lin(longT, 0, 12)
    };
    // 말이 너무 짧으면 시간당 지표만으로 높은 점수가 나오지 않게 합니다.
    const overall = Object.keys(WEIGHT).reduce((s, k) => s + WEIGHT[k] * scores[k], 0);

    const connected = q.type === 'ask' ? .6 * lin(info.asked, 0, 3) + .4 * lin(n, 10, 45) : 0;
    const inter = Math.max(connected, .5 * lin(n, 6, 50) + .25 * lin(sents.length, 1, 5) + .25 * scores.task);
    const paragraph = .55 * lin(n, 40, q.type === 'solve' ? 95 : 120) + .3 * lin(subs + links, 1, 8) + .15 * lin(avg, 5, 12);
    const parts = [lin(fn, .2, .85), paragraph, lin(scores.accuracy, .3, .85), lin(scores.fluency, .3, .8)];
    const adv = (.5 * Math.min(...parts) + .5 * mean(parts)) * (rel < .5 ? .6 : 1) * (copied > .4 ? .4 : 1);

    const flags = [];
    if (copied > .4) flags.push('질문 문장을 그대로 반복한 비중이 큽니다.');
    if (rel < .5 && n > 15) flags.push('질문 주제와 관련된 단어가 거의 없습니다. 주제에서 벗어났거나 인식이 잘못되었을 수 있습니다.');
    return { skipped: false, words: n, scores, inter, adv, overall, errors, flags,
      m: { n, sents: sents.length, avg, per100, wpm, subs, links, guiraud, longT, fillers, repeats, fn, ...info, pauseRatio: audio ? audio.pauseRatio : null, longPauses: audio ? audio.longPauses : null, duration: audio ? audio.duration : null } };
  }

  /* 전체 판정: 중급 과제를 꾸준히 하는가 → 고급 과제를 얼마나 해내는가 순서로 봅니다. */
  function grade(items) { // [{q, r}]
    const I = mean(items.map(x => x.r.inter));
    const advItems = items.filter(x => Q.ADVANCED.includes(x.q.type));
    const A = mean(advItems.map(x => x.r.adv));
    const overall = mean(items.map(x => x.r.overall));
    const cats = {}; for (const k in WEIGHT) cats[k] = Math.round(100 * mean(items.map(x => x.r.scores[k])));
    let pos; // 0~9 연속값. 정수 부분이 등급입니다.
    const seg = (x, a, b, lv) => lv + Math.min(.999, lin(x, a, b));
    if (I < .12) pos = seg(I, 0, .12, 0);
    else if (I < .3) pos = seg(I, .12, .3, 1);
    else if (I < .5) pos = seg(I, .3, .5, 2);
    else if (I < .68) pos = seg(I, .5, .68, 3);
    else {
      const x = .5 * A + .5 * overall;
      pos = x < .42 ? seg(x, .28, .42, 4) : x < .54 ? seg(x, .42, .54, 5) : x < .66 ? seg(x, .54, .66, 6) : x < .8 ? seg(x, .66, .8, 7) : seg(x, .8, .95, 8);
      const held = advItems.length ? advItems.filter(x => x.r.adv >= .6).length / advItems.length : 0;
      if (advItems.length < 2) pos = Math.min(pos, 6.999);      // 고급 과제 증거 부족
      else if (held < .5) pos = Math.min(pos, 6.999);           // IH: 고급 과제의 절반 이상
      else if (held < .85 || items.some(x => x.r.skipped)) pos = Math.min(pos, 7.999); // AL: 거의 모두, 빈 답변 없음
    }
    const lv = Math.floor(pos), frac = pos - lv, few = items.length < 10;
    const lo = Math.max(0, few || frac < .3 ? lv - 1 : lv), hi = Math.min(8, few || frac > .7 ? lv + 1 : lv);
    return { level: LEVELS[lv], lv, pos, range: [LEVELS[lo], LEVELS[hi]], overall: Math.round(overall * 100), cats, inter: I, adv: A,
      advHeld: advItems.filter(x => x.r.adv >= .6).length, advTotal: advItems.length, skipped: items.filter(x => x.r.skipped).length };
  }

  const TEMPLATE = {
    intro: ['이름과 하는 일: My name is ___, and I work as / study ___.', '사는 곳과 성격: I live in ___ with ___. People say I am ___.', '취미 하나를 이유와 함께: In my free time, I ___ because ___.', '마무리: So that is a little bit about me.'],
    describe: ['핵심 한 문장: The place I like the most is ___.', '위치와 첫인상: It is located ___, and when you walk in, you can see ___.', '세부 묘사 두세 가지: There are ___ next to ___. It feels ___ because ___.', '느낌으로 마무리: That is why I feel ___ whenever I go there.'],
    routine: ['언제, 얼마나 자주: I usually ___ about twice a week.', '순서대로: First, I ___. After that, I ___. Before I ___, I always ___.', '이유나 예외: I do this because ___. But on weekends, ___.', '마무리: So that is pretty much my routine.'],
    past: ['시점과 배경: It was about two years ago. I was ___ with ___.', '사건 시작: While I was ___, suddenly ___ happened.', '대처와 결과: At first I did not know what to do, so I ___. In the end, ___.', '느낀 점: Looking back, it was ___ because ___. 모든 동사는 과거형으로.'],
    compare: ['결론 먼저: There are a few big differences between ___ and ___.', '과거: In the past, people used to ___.', '현재: These days, however, ___ because ___.', '공통점과 의견: One thing that has not changed is ___. Personally, I prefer ___.'],
    issue: ['이슈 소개: One issue that people talk about a lot is ___.', '원인: The main reason is that ___.', '영향과 예시: As a result, ___. For example, ___.', '해결책과 의견: I think we should ___, so that ___.'],
    ask: ['인사와 용건: Hi, I am calling because I would like to ___.', '질문 1, 2: Could you tell me how much ___? What time do you ___?', '질문 3, 4: Is there ___? Do I need to ___?', '마무리: That is all I wanted to know. Thank you for your help.'],
    solve: ['사과와 상황: Hi, I am sorry, but I have a problem. I ___ yesterday, but ___.', '대안 1: Would it be possible to ___?', '대안 2, 3: If not, how about ___? Or maybe I could ___.', '확인: Please let me know which one works for you.']
  };

  function feedback(q, r) {
    const good = [], fix = [], m = r.m;
    if (r.skipped) return { good, fix: ['한 문장이라도 말하는 편이 무응답보다 훨씬 유리합니다. 아래 틀의 첫 문장부터 시작해 보세요.'], template: TEMPLATE[q.type] };
    const s = r.scores, target = q.type === 'ask' ? 50 : 90;
    if (m.n >= target) good.push(`분량이 충분합니다 (${m.n}단어).`); else fix.push(`분량이 ${m.n}단어입니다. ${target}단어 이상을 목표로 이유나 예시를 한두 문장 더하세요.`);
    if (q.type === 'past') (m.pastRatio >= .65 && m.past >= 6) ? good.push('과거 시제를 안정적으로 유지했습니다.') : fix.push(`과거 이야기인데 과거형 동사 비율이 ${Math.round(m.pastRatio * 100)}%입니다. 사건은 처음부터 끝까지 과거형으로 말하세요.`);
    else if (q.type === 'ask') m.asked >= 3 ? good.push(`질문을 ${m.asked}개 했습니다.`) : fix.push(`질문이 ${m.asked}개로 들립니다. 서로 다른 내용으로 3~4개를 물어보세요.`);
    else if (m.fn < .5) fix.push({ intro: '하는 일, 사는 곳, 취미처럼 자신에 대한 정보를 더 넣으세요.', describe: '모양, 색, 크기, 위치를 나타내는 표현(next to, cozy, spacious)이 부족합니다.', routine: '빈도와 순서 표현(usually, first, after that)을 넣으세요.', compare: '비교 표현(than, used to, unlike)과 과거·현재 대비가 부족합니다.', issue: '의견, 원인, 결과를 나타내는 표현(I think, because, as a result)이 부족합니다.', solve: '상황 설명 뒤에 대안을 두 개 이상 제시하세요 (Could I…, How about…, If not…).' }[q.type]);
    else if (m.fn >= .8) good.push(`${Q.TYPE_KO[q.type]} 과제가 요구하는 표현을 잘 썼습니다.`);
    if (m.subs + m.links >= 7) good.push('연결 표현이 다양해 문단처럼 이어집니다.'); else if (m.n > 20) fix.push('문장이 따로 끊깁니다. because, when, after that, however 같은 연결 표현을 섞으세요.');
    if (m.wpm !== null) {
      if (m.longPauses / Math.max(.3, m.duration / 60) > 4) fix.push(`1초 넘는 침묵이 ${m.longPauses}번 있었습니다. 막힐 때 "Let me think about that." 같은 말로 이어 가세요.`);
      if (m.wpm < 80) fix.push(`말 속도가 분당 ${Math.round(m.wpm)}단어입니다. 100단어 안팎이면 더 유창하게 들립니다.`); else if (m.wpm <= 170 && m.pauseRatio < .3) good.push(`말 속도와 흐름이 좋습니다 (분당 ${Math.round(m.wpm)}단어).`);
      if (m.wpm > 190) fix.push('말이 매우 빠릅니다. 외운 답변처럼 들릴 수 있으니 의미 단위로 쉬어 주세요.');
    }
    if (!r.errors.length && m.n > 40) good.push('자주 나오는 문법 오류가 발견되지 않았습니다.'); else if (m.per100 > 4) fix.push(`100단어당 오류가 ${m.per100.toFixed(1)}개입니다. 아래 교정 문장을 소리 내어 다시 말해 보세요.`);
    if (m.fillers + m.repeats > Math.max(4, m.n * .06)) fix.push(`머뭇거림이나 같은 단어 반복이 ${m.fillers + m.repeats}번 있었습니다.`);
    if (s.vocab < .45 && m.n > 30) fix.push('쉬운 단어가 반복됩니다. good, nice, very 대신 cozy, impressive, incredibly처럼 구체적인 단어를 써 보세요.');
    return { good, fix, template: TEMPLATE[q.type] };
  }

  /* 다음 등급까지 부족한 점 */
  function nextSteps(g, items) {
    if (g.lv >= 8) return { next: null, steps: ['고급 과제를 꾸준히 수행했습니다. 돌발 주제와 난이도 6으로 같은 결과가 반복되는지 확인해 보세요.'] };
    const live = items.filter(x => !x.r.skipped), steps = [], avgW = Math.round(mean(items.map(x => x.r.words)));
    if (g.skipped) steps.push(`답하지 않은 문항 ${g.skipped}개를 먼저 없애세요. 빈 답변은 등급을 가장 크게 떨어뜨립니다.`);
    const goalW = g.lv < 3 ? 30 : g.lv < 5 ? 60 : g.lv < 7 ? 90 : 120;
    if (avgW < goalW) steps.push(`평균 답변 길이를 ${avgW}단어에서 ${goalW}단어로 늘리세요.`);
    if (g.lv >= 4 && g.advTotal) { const need = Math.ceil(g.advTotal * (g.lv >= 7 ? .85 : .5)); if (g.advHeld < need) steps.push(`고급 과제(과거 경험, 비교, 문제 해결, 이슈) ${g.advTotal}개 중 ${g.advHeld}개를 문단 수준으로 해냈습니다. ${need}개 이상이 목표입니다.`); }
    const worst = Object.entries(g.cats).sort((a, b) => a[1] - b[1])[0];
    steps.push(`가장 약한 영역은 ${CAT_KO[worst[0]]}(${worst[1]}점)입니다. ` + { task: '질문이 요구한 일(묘사, 과거 서술, 질문하기)을 먼저 정확히 해내세요.', text: '한 문장에 이유나 시간을 나타내는 절을 붙여 길게 말하는 연습을 하세요.', fluency: '같은 질문에 세 번 연속으로 답하며 침묵을 줄여 보세요.', accuracy: '아래 반복 오류 한 가지만 골라 일주일 동안 집중해서 고치세요.', vocab: '주제마다 새로운 형용사와 동사를 다섯 개씩 준비하세요.' }[worst[0]]);
    const w = live.slice().sort((a, b) => a.r.overall - b.r.overall)[0];
    if (w && items.length > 1) steps.push(`점수가 가장 낮은 유형은 "${Q.TYPE_KO[w.q.type]}"입니다. 유형별 연습으로 한 문제씩 반복하세요.`);
    return { next: LEVELS[g.lv + 1], steps };
  }

  function topErrors(items) {
    const by = {};
    for (const { r } of items) for (const e of r.errors) (by[e.cat] = by[e.cat] || { cat: e.cat, n: 0, ex: e }).n++;
    return Object.values(by).sort((a, b) => b.n - a.n).slice(0, 4);
  }

  /* 무료 챗봇에 붙여 넣어 두 번째 의견을 받기 위한 채점 요청문 */
  function aiPrompt(g, items) {
    return `You are an experienced OPIc rater who follows the ACTFL Proficiency Guidelines (functions, text type, accuracy, content/context). Rate the interview below holistically.
Use the levels NL, NM, NH, IL, IM1, IM2, IM3, IH, AL. A level counts only when it is sustained across the tasks for that level.
The answers are automatic speech-recognition transcripts, so do not penalize punctuation, spelling, or likely recognition errors.

Reply in Korean with:
1. 예상 등급과 근거 (등급 기준 네 가지 각각)
2. 문항별로 가장 중요한 수정 1~2개 (원문 → 자연스러운 표현)
3. 가장 약한 문항 2개에 대해 제 내용을 살린 한 단계 위 등급의 모범 답변 (영어)
4. 다음 등급으로 가기 위한 1주일 연습 계획

` + items.map(({ q, r, text }, i) => `[Q${i + 1} | ${q.type}] ${q.text}\n[Answer | ${r.m.wpm ? Math.round(r.m.wpm) + ' wpm, ' + r.m.longPauses + ' long pauses' : 'no timing data'}] ${text || '(no response)'}`).join('\n\n');
  }

  const api = { LEVELS, CAT_KO, scoreAnswer, grade, feedback, nextSteps, topErrors, aiPrompt, words };
  if (typeof module !== 'undefined') module.exports = api; else root.Scorer = api;
})(typeof self !== 'undefined' ? self : this);
