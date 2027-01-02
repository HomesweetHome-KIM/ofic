{
  const A = Audio2, Q = Questions, S = Scorer;
  const app = document.getElementById('app'), $ = s => app.querySelector(s), $$ = s => [...app.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
  const LEVEL_DESC = { NL: '단어 몇 개로만 말하는 단계', NM: '외운 단어와 짧은 구로 말하는 단계', NH: '익숙한 주제에서 간단한 문장이 나오기 시작하는 단계', IL: '짧은 문장으로 일상 주제를 말하는 단계', IM1: '문장으로 기본적인 의사소통을 하는 단계', IM2: '일상 주제를 여러 문장으로 이어 말하는 단계', IM3: '대부분의 일상 주제를 자세히 말하는 단계', IH: '과거 경험과 문제 상황도 대체로 문단으로 말하는 단계', AL: '여러 시제와 복잡한 상황을 문단으로 일관되게 말하는 단계' };
  const SELF = ['단어 몇 개만 말할 수 있다', '간단한 문장으로 기본 정보를 말할 수 있다', '자신과 일상에 대해 짧은 문장으로 말할 수 있다', '익숙한 주제를 여러 문장으로 말할 수 있다', '일상 주제를 자세히, 과거 경험도 말할 수 있다', '사회 이슈까지 문단으로 자신 있게 말할 수 있다'];
  const MAX = 600; // 마이크를 켜 둔 채 자리를 비운 경우를 막는 한도(10분)
  let cfg = { mode: 'mini', engine: 'base', level: 4, type: 'past', ...store.get('opic.cfg', {}) };
  let session = null, loop = 0, busy = false, leave = null;
  const show = html => { cancelAnimationFrame(loop); loop = 0; app.innerHTML = html; scrollTo(0, 0); };
  /* 시험 화면 틀. 어느 단계, 어느 기기에서나 440x720 한 가지 크기와 배치를 씁니다.
     화면이 더 작으면 틀 전체를 같은 비율로 줄이기만 하고, 내용이 길면 틀 안에서 스크롤합니다. */
  const FW = 440, FH = 720; let fw = 0, fh = 0;
  const frame = (top, body, foot) => { show(`<div class="fit"><div class="frame"><div class="top">${top}</div><div class="body">${body}</div>${foot || '<div class="nav"></div>'}</div></div>`); fit(true); };
  function fit(force) {
    const f = $('.fit'); if (!f) return;
    const w = document.documentElement.clientWidth, h = document.documentElement.clientHeight;
    if (force !== true && w === fw && Math.abs(h - fh) < 120) return; // 휴대폰 주소창이 접힐 때는 그대로 둡니다
    fw = w; fh = h;
    const k = Math.min(1, (w - 12) / FW, Math.max(.7, (h - 76) / FH));
    f.style.cssText = `width:${FW * k}px;height:${FH * k}px`; f.firstChild.style.transform = `scale(${k})`;
  }
  addEventListener('resize', fit);
  const head = (t, r = '') => `<div class="head"><h2>${t}</h2><span class="time" id="left">${r}</span></div>`;
  const stairs = g => `<div class="stairs ${g ? 'on' : ''}" aria-hidden="true">${S.LEVELS.map((l, i) => `<div style="height:${18 + i * 10.2}%" class="${g ? i === g.lv ? 'me' : i >= S.LEVELS.indexOf(g.range[0]) && i <= S.LEVELS.indexOf(g.range[1]) ? 'near' : '' : ''}">${l}</div>`).join('')}</div>`;
  const radio = (name, v, t, d, off) => `<label><input type="radio" name="${name}" value="${v}" ${String(cfg[name]) === String(v) ? 'checked' : ''} ${off ? 'disabled' : ''}><b>${t}</b>${d ? `<span>${d}</span>` : ''}</label>`;

  /* ---------- 첫 화면 ---------- */
  function home() {
    A.hush(); A.closeMic(); session = null; busy = false; leave = null; drill = null;
    if (cfg.engine === 'browser' && !ASR.hasBrowser) cfg.engine = 'base';
    show(`<section class="field hero"><div class="in"><div><h1>영어로 말하면 오픽 예상 등급을 알려 드려요</h1><p>진행자 ${Avatar.NAME}의 질문을 듣고 말하면 음성을 자동으로 인식해 채점합니다. 회원가입, 결제, API 키가 모두 필요 없습니다.</p><p id="today"></p></div><div class="face">${Avatar.svg(true)}</div></div></section>
    <div class="in"><section class="sec"><h2>어떤 시험을 볼까요?</h2><fieldset class="opts">
      ${radio('mode', 'full', '실전 모의고사', '12~15문항, 최대 40분. 문제는 음성으로만')}${radio('mode', 'mini', '미니 테스트', '5문항, 약 8분. 빠르게 수준 확인')}${radio('mode', 'single', '유형별 연습', '한 문항씩 반복. 문제 다시 듣기 무제한')}</fieldset>
      <div class="row" id="typeRow"><label for="type">연습할 유형</label><select id="type">${Object.entries(Q.TYPE_KO).map(([k, v]) => `<option value="${k}" ${cfg.type === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div></section>
    <section class="sec"><h2>음성 인식 방식</h2><fieldset class="opts">
      ${radio('engine', 'base', '정확하게 (권장)', '첫 사용 때 모델 약 80MB를 내려받습니다. 음성은 내 기기 밖으로 나가지 않습니다.')}${radio('engine', 'tiny', '가볍게', '약 40MB. 오래된 기기나 휴대폰에 알맞지만 덜 정확합니다.')}${radio('engine', 'browser', '브라우저 내장', ASR.hasBrowser ? '내려받기 없이 바로 시작합니다. 음성이 브라우저 회사 서버로 전송됩니다.' : '이 브라우저에서는 쓸 수 없습니다.', !ASR.hasBrowser)}</fieldset></section>
    <section class="sec row"><button class="go" id="next">시작하기</button><button id="skip">지난 설문 그대로 시작하기</button></section></div>`);
    const sync = () => {
      for (const k of ['mode', 'engine']) cfg[k] = $(`input[name=${k}]:checked`).value;
      cfg.type = $('#type').value; $('#typeRow').style.cssText = cfg.mode === 'single' ? 'margin-top:14px' : 'display:none';
      $('#skip').style.display = cfg.mode !== 'single' && surveyDone() ? '' : 'none'; saveCfg();
    };
    app.onchange = sync; sync(); visits();
    $('#next').onclick = () => { app.onchange = null; cfg.mode === 'single' ? setup() : intro(); };
    $('#skip').onclick = () => { app.onchange = null; setup(); };
  }

  /* ---------- 시험 전 단계 ---------- */
  const sv = cfg.survey = { picks: [], ...cfg.survey };
  const saveCfg = () => store.set('opic.cfg', cfg);
  const enough = () => sv.picks.length >= Q.SURVEY.total && Q.SURVEY.groups.every((g, k) => sv.picks.filter(p => p.startsWith(k + '-')).length >= g.min);
  const surveyDone = () => ['job', 'student', 'course', 'living'].every(k => sv[k] != null) && enough() && cfg.level > 0;
  const STEPS = ['배경 설문', '말하기 수준', '장비 점검', '연습 문제', '시험 시작'];
  const steps = k => cfg.mode === 'single' ? '' : `<ol class="steps" aria-label="5단계 중 ${k}단계">${STEPS.map((t, i) => `<li class="${i + 1 < k ? 'ok' : i + 1 === k ? 'on' : ''}" ${i + 1 === k ? 'aria-current="step"' : ''}><b>Step ${i + 1}</b><span>${t}</span></li>`).join('')}</ol>`;
  const nav = (back, next = 'Next', off) => `<div class="nav">${back ? '<button class="go" id="back">Back</button>' : '<span></span>'}<button class="go" id="next" ${off ? 'disabled' : ''}>${next}</button></div>`;
  const pick = (name, [, items]) => `<div class="list">${items.map(([t], i) => `<label><input type="radio" name="${name}" value="${i}" ${sv[name] === i ? 'checked' : ''}>${t}</label>`).join('')}</div>`;

  function intro() {
    frame(head('영어 말하기 모의고사'), `<div class="center"><p class="lead">지금부터 영어 말하기 연습 시험을 시작합니다.</p><div class="face big">${Avatar.svg(true)}</div><p class="lead">오늘 인터뷰를 진행할 ${Avatar.NAME}입니다.</p></div>`, '<div class="nav"><button id="hi">인사 듣기</button><button class="go" id="next">Next</button></div>');
    $('#hi').onclick = () => talk(`Hi, I'm ${Avatar.NAME}. It's really nice to meet you. Just relax, take your time, and tell me your story.`);
    $('#next').onclick = () => { A.hush(); rules(); };
  }
  /* 말하는 동안 진행자의 입을 움직입니다. */
  async function talk(text, rate) { const f = $('.avatar'); f?.classList.add('talk'); const ok = await A.speak(text, rate); f?.classList.remove('talk'); return ok; }

  function rules() {
    frame(head('시작하기 전에'), `<h3>시험 중 지킬 것</h3><ul><li>외운 답변 대신, 질문을 듣고 떠오르는 내용을 내 말로 이야기합니다. 실제 시험에서는 외운 답변만 이어지면 등급이 크게 낮아질 수 있습니다.</li><li>노트, 사전, 번역기, 다른 사람의 도움 없이 혼자 답합니다.</li><li>조용한 곳에서 이어폰이나 헤드셋 마이크를 씁니다.</li></ul>
      <h3>이 사이트에 대해</h3><ul><li>문제는 시험 유형에 맞춰 새로 쓴 연습 문제이며 실제 기출이 아닙니다.</li><li>결과는 추정치이며 공식 성적으로 쓸 수 없습니다.</li><li>설문과 결과는 이 브라우저에만 저장됩니다. 녹음은 창을 닫으면 사라집니다.</li></ul>
      <label class="agree"><input type="checkbox" id="ok"> 내용을 읽었고, 혼자 힘으로 답하겠습니다.</label>`, nav(true, 'Next', true));
    $('#ok').onchange = e => { $('#next').disabled = !e.target.checked; };
    $('#back').onclick = intro; $('#next').onclick = () => survey(1);
  }

  function survey(part) {
    const V = Q.SURVEY, need = { 1: ['job'], 2: ['student', 'course'], 3: ['living'] }[part];
    const body = need ? need.map(k => `<fieldset><legend>${V[k][0]}</legend>${pick(k, V[k])}</fieldset>`).join('')
      : `<div class="count" role="status"><span>모두 합쳐 <b>${V.total}개 이상</b> 골라 주세요.</span><span id="cnt"></span></div>${V.groups.map((g, k) => `<fieldset><legend>${g.q} <span class="muted small">${g.min}개 이상</span></legend><div class="list cols">${g.items.map(([t], i) => `<label><input type="checkbox" value="${k}-${i}" ${sv.picks.includes(k + '-' + i) ? 'checked' : ''}>${t}</label>`).join('')}</div></fieldset>`).join('')}`;
    frame(steps(1) + head('배경 설문', `${part} / 4`), (need ? '<p class="muted">고른 답에 맞춰 문제가 나옵니다.</p>' : '') + body, nav(true));
    const sync = () => {
      if (need) { for (const k of need) { const c = $(`input[name=${k}]:checked`); if (c) sv[k] = +c.value; } $('#next').disabled = need.some(k => sv[k] == null); }
      else { sv.picks = $$('input:checked').map(x => x.value); $('#cnt').textContent = `${sv.picks.length}개 선택`; $('#next').disabled = !enough(); }
      saveCfg();
    };
    app.onchange = sync; sync();
    const go = f => () => { app.onchange = null; f(); };
    $('#back').onclick = go(() => part > 1 ? survey(part - 1) : rules()); $('#next').onclick = go(() => part < 4 ? survey(part + 1) : assess());
  }

  const SAMPLES = ['Music. Movie. I like… pizza.', 'I like coffee. I drink coffee every day. My bag is black.', 'I live in Seoul with my family. I work at a small company. On weekends, I watch movies.', 'I usually go to the gym after work. It is near my house, so it is convenient. I run for thirty minutes, and then I lift weights.', 'Last weekend, I was supposed to meet my friend, but my train was delayed. So I called him, and we decided to have dinner instead of lunch. It turned out to be a great evening.', 'Housing prices have risen so quickly that many young people have given up on buying a home. Although the government has introduced several policies, I believe the real solution is to create more opportunities outside of the capital.'];
  function assess() {
    frame(steps(2) + head('말하기 수준'), `<p class="muted">예시를 듣고 지금 내 말하기와 가장 비슷한 수준을 고르세요.</p><div class="levels">${SELF.map((d, i) => `<div><button data-s="${i}" aria-label="수준 ${i + 1} 예시 듣기">예시 듣기</button><label><input type="radio" name="level" value="${i + 1}" ${cfg.level === i + 1 ? 'checked' : ''}><b>${i + 1}</b><span>${d}</span></label></div>`).join('')}</div>`, nav(true));
    app.onchange = () => { cfg.level = +$('input[name=level]:checked').value; saveCfg(); };
    $$('[data-s]').forEach(b => b.onclick = async () => { b.textContent = '재생 중'; await A.speak(SAMPLES[b.dataset.s], [.65, .7, .8, .9, 1, 1.05][b.dataset.s]); if (b.isConnected) b.textContent = '예시 듣기'; });
    const go = f => () => { app.onchange = null; A.hush(); f(); };
    $('#back').onclick = go(() => survey(4)); $('#next').onclick = go(setup);
  }

  /* ---------- 장비 점검 ---------- */
  const micError = e => e.name === 'NotAllowedError' ? '마이크 사용이 차단되어 있습니다. 주소창 왼쪽의 사이트 설정에서 마이크를 허용한 뒤 다시 시도해 주세요.' : e.name === 'NotFoundError' ? '마이크를 찾지 못했습니다. 연결을 확인해 주세요.' : e.message === 'unsupported' ? '이 주소나 브라우저에서는 마이크를 쓸 수 없습니다. https 주소로 접속했는지 확인해 주세요.' : '마이크를 열지 못했습니다: ' + e.message;
  const vmeter = '<div class="vm" aria-hidden="true"><div><i id="lv"></i></div><span>MIC</span></div>';
  async function setup() {
    frame(steps(3) + head('장비 점검'), `<div class="duo"><div class="screen"><div class="face">${Avatar.svg()}</div>${vmeter}</div><div class="side"><button class="go" id="snd">질문 들어 보기</button><label class="vol">음량<input type="range" id="vol" min="0" max="1" step=".1" value="1"></label></div></div>
      <ol class="do"><li>질문을 들으며 소리 크기를 맞추세요.</li><li>녹음 시작을 누르고 영어로 한 문장 말하세요.</li><li>녹음을 들어 목소리가 또렷한지 확인하세요.</li></ol>
      <div class="row"><button class="go" id="rec" disabled>녹음 시작</button><button id="play" disabled>녹음 듣기</button></div><p id="micMsg" role="status">브라우저가 마이크 사용을 물으면 허용해 주세요.</p>
      ${cfg.engine === 'browser' ? '' : '<div class="note"><b>음성 인식 모델</b><p id="mdMsg">준비하고 있습니다.</p><div class="meter"><i id="md"></i></div></div>'}`, nav(true, cfg.mode === 'single' ? '연습 시작' : 'Next', true));
    let rec, url, player; const out = f => () => { player?.pause(); rec?.stop(); rec = null; A.hush(); f(); };
    $('#back').onclick = out(drill ? () => { drill = null; train(drillFrom); } : cfg.mode === 'single' ? home : assess); $('#next').onclick = out(() => cfg.mode === 'single' ? begin() : sample());
    $('#vol').oninput = e => A.setVolume(+e.target.value);
    $('#snd').onclick = async () => { const ok = await talk(`Hi, I'm ${Avatar.NAME}. What did you do this morning?`); if (!ok && $('#micMsg')) $('#micMsg').textContent = '이 기기에는 영어 음성이 없어 문제를 글로 보여 드립니다.'; };
    if (cfg.engine !== 'browser') loadModel();
    try { await A.openMic(); } catch (e) { const m = $('#micMsg'); if (m) { m.className = 'err'; m.textContent = micError(e); } return; }
    if (!$('#rec')) { if (!session) A.closeMic(); return; }
    $('#micMsg').textContent = '마이크가 연결되었습니다. 목소리를 녹음해 보세요.'; $('#rec').disabled = false;
    $('#rec').onclick = async () => {
      const b = $('#rec');
      if (!rec) { A.hush(); player?.pause(); rec = A.record(); b.textContent = '녹음 끝내기'; b.classList.add('red'); $('#play').disabled = true; $('#next').disabled = true; $('#micMsg').textContent = '녹음 중입니다. 영어로 말해 보세요.'; return; }
      const r = rec; rec = null; b.disabled = true; const blob = await r.stop(); let a = null; try { a = A.analyze(await A.toPCM(blob)); } catch (e) { console.error(e); }
      if (!b.isConnected) return;
      b.disabled = false; b.textContent = '다시 녹음'; b.classList.remove('red'); $('#play').disabled = false; $('#next').disabled = false;
      if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob);
      $('#micMsg').textContent = a && a.speech > .5 ? '목소리가 잘 녹음되었습니다. 들어 보고 다음으로 가세요.' : '목소리가 거의 들리지 않습니다. 마이크를 가까이하고 다시 녹음해 보세요.';
    };
    $('#play').onclick = () => { player?.pause(); player = new Audio(url); player.play(); };
    const tick = () => { const b = $('#lv'); if (!b) return; b.style.height = A.level() * 100 + '%'; loop = requestAnimationFrame(tick); }; tick();
  }
  function loadModel(tries = 2) {
    return ASR.load(cfg.engine, p => { const b = $('#md'); if (b) { b.style.width = p.loaded / p.total * 100 + '%'; $('#mdMsg').textContent = `내려받는 중 ${(p.loaded / 1e6).toFixed(0)} / ${(p.total / 1e6).toFixed(0)}MB. 기다리지 않고 다음으로 가도 됩니다.`; } })
      .then(() => { const m = $('#mdMsg'); if (m) { m.textContent = '모델이 준비되었습니다.'; $('#md').style.width = '100%'; } })
      .catch(e => { const m = $('#mdMsg'); if (!m) return; if (tries > 0) { m.textContent = '연결이 잠시 불안정해 다시 받고 있습니다.'; return setTimeout(() => $('#mdMsg') && loadModel(tries - 1), 2500); } console.error(e); { m.className = 'err'; m.innerHTML = `모델을 내려받지 못했습니다. 인터넷 연결을 확인하고 다시 시도하거나, 첫 화면에서 다른 인식 방식을 골라 주세요. <button class="link" id="re">다시 시도</button>`; $('#re').onclick = () => { m.className = ''; m.textContent = '준비하고 있습니다.'; loadModel(); }; } });
  }

  /* ---------- 시험 ---------- */
  function sample() { // 채점하지 않는 연습 문제
    session = { mode: 'sample', engine: cfg.engine, limit: 0, items: [{ q: { type: 'routine', topic: '연습', kw: [], text: 'What do you usually do when you have some free time? Tell me about it.' } }] };
    question(0);
  }
  function ready() {
    const full = cfg.mode === 'full', n = full ? cfg.level <= 2 ? 12 : 15 : 5;
    frame(steps(5) + head('시험 시작'), `<div class="face mid2">${Avatar.svg()}</div><p class="lead">준비가 끝났습니다.</p><ul><li>문항은 모두 ${n}개${full ? '이고, 전체 제한 시간은 40분입니다' : '입니다'}.</li><li>${full ? '문제는 음성으로만 나오고, 다시 듣기는 한 번만 됩니다.' : '문제를 글로 볼 수 있고, 몇 번이든 다시 들을 수 있습니다.'}</li><li>지나간 문항으로 돌아갈 수 없습니다.</li>${full ? '<li>7번이 끝나면 남은 문제의 난이도를 한 번 조정합니다.</li>' : ''}</ul>`, nav(true, '시험 시작'));
    $('#back').onclick = sample; $('#next').onclick = begin;
  }
  function begin() {
    ready2 = true;
    const test = drill ? [drill] : Q.buildTest({ mode: cfg.mode, level: cfg.level, chosen: Q.topicsFrom(sv), type: cfg.type });
    session = { id: Date.now(), mode: cfg.mode, level: cfg.level, engine: cfg.engine, items: test.map(q => ({ q, text: '', audio: null, status: 'todo' })), queue: Promise.resolve(), limit: cfg.mode === 'full' ? 2400 : 0, t0: Date.now() };
    leave = true; question(0);
  }
  const left = () => session.limit ? session.limit - (Date.now() - session.t0) / 1000 : Infinity;

  function question(i) {
    const ses = session, it = ses.items[i], trial = ses.mode === 'sample', real = ses.mode === 'full' || trial, n = ses.items.length;
    let phase = 'play', rec, lv, t0 = 0, p0 = 0, replays = 0, reveal = ses.mode === 'single', gone = false;
    const est = it.q.text.split(' ').length * .42 + 1; // 읽는 데 걸리는 예상 시간(초)
    frame((trial ? steps(4) : `<div class="nums" aria-label="${n}문항 중 ${i + 1}번">${ses.items.map((_, k) => `<span class="${k < i ? 'done' : k === i ? 'now' : ''}">${k + 1}</span>`).join('')}</div>`) + head(trial ? '연습 문제' : `문항 ${i + 1} / ${n}`, trial ? '채점하지 않습니다' : ''),
      `<div class="screen wide2"><div class="face">${Avatar.svg()}</div>${vmeter}</div><div><div class="pb"><i id="pb"></i></div><div class="stat" id="stage"><span id="state" role="status"></span><span class="time" id="clock"></span></div></div>
      <div class="row mid"><button id="again">다시 듣기</button>${real ? '' : '<button id="see">문제 보기</button>'}</div>
      <p class="tip">${real ? '<b>다시 듣기는 한 번</b>, 녹음이 시작되고 5초 안에만 됩니다.' : '문제는 몇 번이든 다시 들을 수 있습니다. 다시 들으면 녹음도 처음부터 시작합니다.'} 문제가 끝나면 <b>바로 녹음이 시작됩니다.</b></p><p class="q" id="q" lang="en" hidden></p>`,
      `<div class="nav"><button class="link" id="quit">그만두기</button><button class="go" id="next">${trial || i + 1 < n ? 'Next' : '끝내고 채점'}</button></div>`);
    const face = $('.avatar'), set = (s, c) => { $('#state').textContent = s; $('#stage').classList.toggle('rec', c); face.classList.toggle('talk', phase === 'play' && !!s); };
    const draw = () => { $('#q').hidden = !reveal; $('.tip').hidden = reveal; $('#q').textContent = it.q.text; if ($('#see')) $('#see').textContent = reveal ? '문제 숨기기' : '문제 보기'; };
    draw();

    async function play() {
      phase = 'play'; p0 = performance.now(); set('문제 재생 중', false); $('#clock').textContent = ''; $('#again').disabled = true; $('#next').disabled = true;
      const ok = await A.speak(it.q.text);
      if (gone || session !== ses) return;
      if (!ok) { reveal = true; face.classList.remove('talk'); draw(); await new Promise(r => setTimeout(r, 2500)); if (gone) return; }
      try { await A.openMic(); rec = A.record(); } catch (e) { phase = 'stop'; set(micError(e), false); $('#again').disabled = false; return; }
      if (ses.engine === 'browser') lv = ASR.live();
      t0 = performance.now(); phase = 'rec'; set('녹음 중', true); $('#next').disabled = false; $('#again').disabled = real && replays > 0;
    }
    const tick = () => {
      if (gone) return;
      const now = performance.now();
      $('#lv').style.height = (phase === 'rec' ? A.level() * 100 : 0) + '%';
      $('#pb').style.width = (phase === 'play' ? Math.min(.96, (now - p0) / 1000 / est) * 100 : 100) + '%';
      if (phase === 'rec') { const s = (now - t0) / 1000; $('#clock').textContent = mmss(s); if (real && s > 5) $('#again').disabled = true; if (s > MAX) return finish(); }
      if (ses.limit) { const l = left(); $('#left').textContent = '남은 시간 ' + mmss(Math.max(0, l)); if (l <= 0 && phase === 'rec') return finish(); }
      loop = requestAnimationFrame(tick);
    };
    async function finish() {
      if (gone) return; gone = true; cancelAnimationFrame(loop); $$('button').forEach(b => b.disabled = true);
      const r = rec, l = lv;
      if (trial) { await r.stop(); await l?.stop(); if (session === ses) { session = null; ready(); } return; }
      it.status = 'wait';
      const [blob, heard] = await Promise.all([r.stop(), l ? l.stop() : null]);
      ses.queue = ses.queue.then(() => process(ses, it, blob, heard));
      if (session !== ses) return;
      const over = left() <= 0;
      if (i + 1 >= n || over) return wrap(ses);
      if (ses.mode === 'full' && i === 6) return readjust(i + 1);
      question(i + 1);
    }
    $('#next').onclick = finish;
    $('#again').onclick = async () => { if (!rec) return play(); replays++; phase = 'stop'; const r = rec, l = lv; rec = lv = null; $('#again').disabled = true; await r?.stop(); await l?.stop(); if (!gone) play(); };
    if ($('#see')) $('#see').onclick = () => { reveal = !reveal; draw(); };
    $('#quit').onclick = async () => { if (trial) { gone = true; rec?.stop(); return home(); } gone = true; cancelAnimationFrame(loop); A.hush(); const r = rec; rec = null; await r?.stop(); await lv?.stop();
      const answered = ses.items.some(x => x.status !== 'todo');
      frame(head('시험을 그만둘까요?'), `<p>${answered ? '지금까지 답한 문항만으로 채점할 수도 있습니다.' : '아직 완료한 답변이 없습니다.'}</p><div class="stack">${answered ? '<button class="go" id="gr">여기까지 채점</button>' : ''}<button id="co">이 문항 다시 하기</button><button id="ex">첫 화면으로</button></div>`);
      if (answered) $('#gr').onclick = () => wrap(ses); $('#co').onclick = () => question(i); $('#ex').onclick = home; };
    tick(); play();
  }

  function readjust(i) {
    frame(head('나머지 문제의 난이도'), `<p>실제 시험처럼 7번이 끝나면 한 번 조정할 수 있습니다.</p><div class="stack"><button data-d="-1">쉽게</button><button class="go" data-d="0">비슷하게</button><button data-d="1">어렵게</button></div>`);
    $$('[data-d]').forEach(b => b.onclick = () => { const t = Q.adjust(session.items.map(x => x.q), i, +b.dataset.d); session.items.forEach((x, k) => { if (k >= i) x.q = t[k]; }); question(i); });
  }

  /* ---------- 인식과 채점 ---------- */
  async function process(ses, it, blob, heard) {
    try {
      it.url = URL.createObjectURL(blob);
      const pcm = await A.toPCM(blob);
      it.pcm = pcm; it.audio = A.analyze(pcm);
      if (heard) { it.text = heard.text; if (!heard.text && it.audio.speech > 1) throw new Error('브라우저 인식기가 결과를 주지 않았습니다 ' + heard.error); }
      else it.text = await ASR.whisper(pcm, it.audio, ses.engine);
      it.status = 'done';
    } catch (e) { console.error(e); it.status = 'error'; it.error = e.message; }
  }
  function score(ses) {
    const live = ses.items.filter(x => x.status === 'done');
    live.forEach(x => { x.r = S.scoreAnswer(x.q, x.text, x.audio); });
    return live.length ? S.grade(live) : null;
  }
  async function wrap(ses) {
    A.hush(); A.closeMic(); busy = true;
    // 도중에 끝낸 시험: 시간 초과로 못 본 문항은 무응답, 스스로 그만둔 경우는 제외
    const out = ses.limit && left() <= 0;
    ses.items = ses.items.filter(x => x.status !== 'todo' || out); ses.items.forEach(x => { if (x.status === 'todo') x.status = 'done'; });
    frame(head('채점하는 중입니다'), `<div class="face mid2">${Avatar.svg()}</div><p id="pm" role="status"></p><div class="meter"><i id="pb"></i></div>`);
    const upd = () => { const b = $('#pb'); if (!b) return clearInterval(tm); const d = ses.items.filter(x => x.status !== 'wait').length; b.style.width = d / ses.items.length * 100 + '%'; $('#pm').textContent = `${ses.items.length}개 답변 중 ${d}개를 받아 적었습니다. 기기에 따라 몇 분 걸릴 수 있으니 창을 닫지 마세요.`; };
    const tm = setInterval(upd, 400); upd();
    await ses.queue; clearInterval(tm); busy = false; leave = null;
    if (session !== ses) return;
    save(ses); report(ses);
  }
  function save(ses) {
    const g = ses.g = score(ses); if (!g) return;
    const h = store.get('opic.history', []).filter(x => x.id !== ses.id);
    h.unshift({ id: ses.id, mode: ses.mode, level: ses.level, engine: ses.engine, g, items: ses.items.map(x => ({ q: x.q, text: x.text, audio: x.audio, status: x.status, error: x.error })) });
    let keep = h.slice(0, 30); while (keep.length && !store.set('opic.history', keep)) keep = keep.slice(0, -1);
  }

  /* ---------- 결과 ---------- */
  const marked = (t, errs) => { let o = '', p = 0; for (const e of errs) { o += esc(t.slice(p, e.start)) + `<mark title="${esc(e.fix)}">${esc(t.slice(e.start, e.end))}</mark>`; p = e.end; } return o + esc(t.slice(p)); };
  function card(x, i) {
    const r = x.r, f = r && S.feedback(x.q, r), a = x.audio;
    const head = `<summary><b>${i + 1}. ${Q.TYPE_KO[x.q.type]}</b><span class="muted small">${esc(x.q.topic)}</span><span class="small">${!r ? '인식 실패' : r.skipped ? '무응답' : `${Math.round(r.overall * 100)}점 · ${r.words}단어`}</span></summary>`;
    return `<details class="ans" data-i="${i}">${head}<div class="bd"><p lang="en"><b>${esc(x.q.text)}</b></p>
      ${x.url ? `<audio controls preload="metadata" src="${x.url}"></audio>` : ''}
      ${a?.segs?.length ? `<div><div class="tl" title="누르면 그 위치부터 재생">${a.segs.map(s => `<i style="left:${s[0] / a.duration * 100}%;width:${(s[1] - s[0]) / a.duration * 100}%"></i>`).join('')}${a.segs.slice(1).map((s, k) => [a.segs[k][1], s[0]]).filter(p => p[1] - p[0] >= 1).map(p => `<u style="left:${p[0] / a.duration * 100}%;width:${(p[1] - p[0]) / a.duration * 100}%"></u>`).join('')}</div><p class="muted small">남색 부분은 말한 구간, 하늘색 부분은 1초 넘게 멈춘 구간입니다.${r && r.m.wpm ? ` 분당 ${Math.round(r.m.wpm)}단어, 긴 침묵 ${a.longPauses}번.` : ''}</p></div>` : ''}
      ${!r ? `<p class="err">이 답변은 음성 인식에 실패해 등급 계산에서 뺐습니다. 아래에서 다시 인식하거나 직접 입력할 수 있습니다.</p>` : `<div><h3>받아 적은 답변</h3><p class="tx" lang="en">${x.text ? marked(x.text.replace(/[’‘]/g, "'"), r.errors) : '(말소리가 인식되지 않았습니다)'}</p></div>`}
      <div class="row noprint"><button class="ed">글 고치고 다시 채점</button>${x.pcm && x.pcm.length ? '<button class="rw">다시 인식하기</button>' : ''}<button class="tr">이 유형 한 문제 더</button>${Scripts.has(Q.idOf(x.q.topic)) ? '<button class="sc">훈련 스크립트</button>' : ''}</div><div class="edit" hidden></div>
      ${r?.errors.length ? `<div><h3>고칠 표현</h3><ul class="fixes">${r.errors.map(e => `<li lang="ko"><s lang="en">${esc(e.text)}</s> → <b lang="en">${esc(e.fix)}</b><br><span class="muted small">${esc(e.why)}</span></li>`).join('')}</ul></div>` : ''}
      ${f ? `${f.good.length || r.flags.length ? `<div class="two"><div><h3>잘한 점</h3><ul>${f.good.map(t => `<li>${esc(t)}</li>`).join('') || '<li>끝까지 답변을 시도했습니다.</li>'}</ul></div><div><h3>더 좋아지려면</h3><ul>${r.flags.concat(f.fix).map(t => `<li>${esc(t)}</li>`).join('') || '<li>같은 수준을 다른 주제에서도 유지해 보세요.</li>'}</ul></div></div>` : `<div><h3>더 좋아지려면</h3><ul>${f.fix.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`}
      <div class="note"><h3>이 유형의 답변 틀</h3><ol>${f.template.map(t => `<li>${esc(t)}</li>`).join('')}</ol></div>` : ''}</div></details>`;
  }
  function report(ses, open) {
    const g = ses.g, live = ses.items.filter(x => x.r), failed = ses.items.length - live.length;
    if (!g) {
      show(`<div class="in"><section class="sec"><h1>음성을 인식하지 못했습니다</h1><p class="err">${esc(ses.items[0]?.error || '완료된 답변이 없습니다.')}</p><div class="row"><button id="hm">첫 화면으로</button></div></section>${ses.items.length ? `<section class="sec"><h2>문항별 답변</h2><div>${ses.items.map(card).join('')}</div></section>` : ''}</div>`);
    } else {
      const ns = S.nextSteps(g, live), te = S.topErrors(live);
      show(`<section class="field result"><div class="in"><div class="txt"><p>예상 등급</p><h1 class="grade">${g.level}</h1><p style="font-size:18px;margin-top:10px">${LEVEL_DESC[g.level]}</p><p class="small" style="margin-top:8px">${g.range[0] === g.range[1] ? '등급 경계에서 떨어져 있습니다.' : `가능한 범위는 ${g.range[0]}에서 ${g.range[1]} 사이입니다.`} ${live.length < 10 ? `${live.length}문항만으로 계산해 오차가 큽니다.` : ''} ${failed ? `인식에 실패한 ${failed}문항은 뺐습니다.` : ''}</p></div>${stairs(g)}</div></section>
      <div class="in"><section class="sec two"><div><h2>영역별 점수</h2><div class="cats" style="margin-top:18px">${Object.entries(g.cats).map(([k, v]) => `<div class="cat"><span>${S.CAT_KO[k]}</span><div class="tr"><i style="width:${v}%"></i></div><b>${v}</b></div>`).join('')}</div><p class="muted small" style="margin-top:14px">발음은 직접 채점하지 않습니다. 받아 적은 글이 자주 틀린다면 발음을 점검해 보세요.</p></div>
      <div><h2>${ns.next ? `${ns.next}까지 필요한 것` : '유지하려면'}</h2><ol style="margin-top:18px">${ns.steps.map(t => `<li>${esc(t)}</li>`).join('')}</ol></div></section>
      ${te.length ? `<section class="sec"><h2>자주 나온 문법 오류</h2><ul class="fixes">${te.map(e => `<li><b>${e.cat}</b> ${e.n}번. 예: <s lang="en">${esc(e.ex.text)}</s> → <b lang="en">${esc(e.ex.fix)}</b></li>`).join('')}</ul></section>` : ''}
      ${weakest(ses).length ? `<section class="sec noprint"><h2>내 설문으로 만든 훈련 스크립트</h2><p class="muted">약했던 문항부터 듣고, 따라 말하고, 안 보고 말해 보세요. 예상 등급보다 한 단계 높은 답변으로 준비했습니다.</p><div class="row">${weakest(ses).map((x, i) => `<button class="${i ? '' : 'go'}" data-w="${i}">${esc(x.q.topic)} · ${Q.TYPE_KO[x.q.type]}</button>`).join('')}</div></section>` : ''}
      <section class="sec"><h2>문항별 피드백</h2><div>${ses.items.map(card).join('')}</div></section>
      <section class="sec noprint"><h2>무료 챗봇에게 한 번 더 채점받기</h2><p class="muted">규칙으로 잡기 어려운 어색한 표현과 모범 답변은 챗봇이 더 잘 봅니다. 채점 요청문을 복사해 <a href="https://chatgpt.com" target="_blank" rel="noopener">ChatGPT</a>, <a href="https://claude.ai" target="_blank" rel="noopener">Claude</a>, <a href="https://gemini.google.com" target="_blank" rel="noopener">Gemini</a> 중 하나에 붙여 넣으세요. 답변 내용이 그 서비스로 전달됩니다.</p><div class="row"><button id="cp">채점 요청문 복사</button><span id="cpm" class="muted" role="status"></span></div><div id="cpt"></div></section>
      <section class="sec row noprint"><button class="go" id="hm">새 시험 보기</button><button id="pr">PDF로 저장</button></section></div>`);
      $('#cp').onclick = async () => { const t = S.aiPrompt(g, live); try { await navigator.clipboard.writeText(t); $('#cpm').textContent = '복사했습니다.'; } catch { $('#cpt').innerHTML = `<textarea readonly style="margin-top:12px">${esc(t)}</textarea>`; $('#cpt textarea').select(); $('#cpm').textContent = '아래 글을 직접 복사해 주세요.'; } };
      $$('[data-w]').forEach(b => b.onclick = () => { const x = weakest(ses)[b.dataset.w]; train({ id: Q.idOf(x.q.topic), type: x.q.type, lv: Scripts.levelFor(g?.lv) }); });
      $('#pr').onclick = () => { $$('details').forEach(d => d.open = true); print(); };
    }
    $('#hm').onclick = home;
    const redo = i => { save(ses); report(ses, i); };
    $$('.ans').forEach(d => {
      const i = +d.dataset.i, x = ses.items[i], f = s => d.querySelector(s), au = f('audio'), tl = f('.tl');
      if (i === open) { d.open = true; d.scrollIntoView(); }
      if (tl && au) tl.onclick = e => { const b = tl.getBoundingClientRect(); au.currentTime = (e.clientX - b.left) / b.width * x.audio.duration; au.play(); };
      f('.ed').onclick = () => { const e = f('.edit'); e.hidden = !e.hidden; if (!e.hidden) { e.innerHTML = `<label>내가 실제로 한 말과 다르게 인식된 부분만 고치세요.<textarea lang="en" spellcheck="false">${esc(x.text)}</textarea></label><div class="row"><button class="go">다시 채점</button></div>`; e.querySelector('button').onclick = () => { x.text = e.querySelector('textarea').value.trim(); x.status = 'done'; redo(i); }; } };
      if (f('.rw')) f('.rw').onclick = async e => { const b = e.target, size = ses.engine === 'browser' ? 'base' : ses.engine; b.disabled = true; b.textContent = '인식하는 중';
        try { await ASR.load(size, p => { b.textContent = `모델 ${Math.round(p.loaded / p.total * 100)}%`; }); b.textContent = '인식하는 중'; x.text = await ASR.whisper(x.pcm, x.audio, size); x.status = 'done'; if (b.isConnected) redo(i); } catch (er) { console.error(er); b.disabled = false; b.textContent = '실패했습니다. 다시 시도'; } };
      if (f('.sc')) f('.sc').onclick = () => train({ id: Q.idOf(x.q.topic), type: x.q.type, lv: g ? Scripts.levelFor(g.lv) : 2 });
      f('.tr').onclick = () => { drill = null; cfg.mode = 'single'; cfg.type = x.q.type; saveCfg(); setup(); };
    });
  }

  /* ---------- 훈련 스크립트 ---------- */
  let drill = null, drillFrom = null, ready2 = false; // drill: 스크립트로 연습할 문제, ready2: 이번 접속에서 장비 점검을 마쳤는지
  const LV = ['', '기본', '중급', '고급'], LV_FOR = ['', 'IL~IM1 목표', 'IM2~IM3 목표', 'IH~AL 목표'];
  const weakest = ses => ses.items.filter(x => x.r && Scripts.has(Q.idOf(x.q.topic))).sort((a, b) => a.r.overall - b.r.overall).slice(0, 3);
  function train(pick = {}) {
    A.hush(); A.closeMic(); session = null; leave = null;
    const last = store.get('opic.history', [])[0]; if (last) { last.g = score(last); }
    const mine = Q.topicsFrom(sv).filter(Scripts.has), rest = Q.TOPICS.map(t => t.id).filter(x => !mine.includes(x)), ko = x => x === 'intro' ? '자기소개' : Q.TOPICS.concat(Q.ROLEPLAYS).find(t => t.id === x).ko;
    const rec = last ? weakest(last) : [], st = { id: pick.id || (rec[0] ? Q.idOf(rec[0].q.topic) : mine[0] || 'intro'), type: pick.type || rec[0]?.q.type, lv: pick.lv || Scripts.levelFor(last?.g?.lv), hide: 0 };
    let run = 0;
    const group = (t, a) => a.length ? `<optgroup label="${t}">${a.map(x => `<option value="${x}">${ko(x)}</option>`).join('')}</optgroup>` : '';
    show(`<div class="in narrow"><section class="sec"><h1>훈련 스크립트</h1><p class="muted">${mine.length ? '배경 설문에서 고른 내용으로 만든 연습용 답변입니다.' : '아직 배경 설문을 하지 않아 기본 내용으로 보여 드립니다. 미니 테스트나 실전 모의고사를 시작하면 설문을 할 수 있습니다.'} 실제 시험에서는 외운 답변이 감점되니, 색칠된 부분부터 내 이야기로 바꾸고 흐름만 익히세요.</p></section>
      ${rec.length ? `<section class="sec"><h2>지난 시험에서 약했던 문항부터</h2><div class="row">${rec.map((x, i) => `<button data-r="${i}">${esc(x.q.topic)} · ${Q.TYPE_KO[x.q.type]} <span class="muted">${Math.round(x.r.overall * 100)}점</span></button>`).join('')}</div></section>` : ''}
      <section class="sec tr-pick"><div class="row"><label>주제 <select id="tp"><option value="intro">자기소개</option>${group('내 설문 주제', mine)}${group('롤플레이', Q.ROLEPLAYS.map(t => t.id))}${group('다른 주제와 돌발', rest)}</select></label><label>유형 <select id="ty"></select></label></div>
      <fieldset class="opts" style="margin-top:14px">${[1, 2, 3].map(n => `<label><input type="radio" name="slv" value="${n}" ${st.lv === n ? 'checked' : ''}><b>${LV[n]}</b><span>${LV_FOR[n]}</span></label>`).join('')}</fieldset></section>
      <section class="sec"><p class="q" id="tq" lang="en"></p><p class="muted small" id="tn"></p>
      <div class="row noprint"><button class="go" id="listen">전체 듣기</button><button id="shadow">한 문장씩 따라 말하기</button><button id="hide">단어 가리기</button></div>
      <p id="ts" class="muted" role="status"></p><ol class="lines" id="lines" lang="en"></ol>
      <div class="row noprint"><button class="go" id="test">안 보고 말하고 채점받기</button><button id="ed">내 이야기로 고치기</button><button id="gpt">챗봇으로 더 다듬기</button></div><div id="box"></div></section></div>`);
    const saved = () => store.get('opic.scripts', {}), key = () => `${st.id}/${st.type}/${st.lv}`, done = () => store.get('opic.drills', {})[`${st.id}/${st.type}`] || 0;
    let text, lines;
    const stop = () => { run++; A.hush(); $('#listen').textContent = '전체 듣기'; $('#shadow').textContent = '한 문장씩 따라 말하기'; $$('#lines li').forEach(l => l.classList.remove('on')); $('#ts').textContent = ''; };
    // 가리기: 1 절반 가리기, 2 첫 단어만 남기기
    const word = (w, i) => { const bare = w.replace(/[[\]]/g, ''); return st.hide === 2 ? i > 0 : st.hide === 1 ? i % 2 === 1 && bare.length > 2 : false; };
    function draw() {
      const ts = Scripts.types(st.id); if (!ts.includes(st.type)) st.type = ts[0];
      $('#tp').value = st.id; $('#ty').innerHTML = ts.map(t => `<option value="${t}">${Q.TYPE_KO[t]}</option>`).join(''); $('#ty').value = st.type;
      const own = saved()[key()]; text = own || Scripts.build(st.id, st.type, st.lv, sv).join(' '); lines = Scripts.split(text);
      $('#tq').textContent = Q.question(st.id, st.type).text;
      $('#tn').textContent = `${S.words(Scripts.plain(text)).length}단어 · 채점 연습 ${done()}번${own ? ' · 내가 고친 스크립트' : ''}`;
      $('#lines').innerHTML = lines.map((l, i) => { let on = false; return `<li><button data-l="${i}" aria-label="${i + 1}번 문장 듣기">${l.split(' ').map((w, k) => { if (w.includes('[')) on = true; const c = on, t = esc(w.replace(/[[\]]/g, '')); if (w.includes(']')) on = false; return word(w, k) ? `<span class="blank">${t}</span>` : c ? `<span class="mine">${t}</span>` : t; }).join(' ')}</button></li>`; }).join('');
      $$('[data-l]').forEach(b => b.onclick = async () => { stop(); const my = run, li = b.parentNode; li.classList.add('on'); li.classList.add('peek'); await A.speak(Scripts.plain(lines[b.dataset.l]), .9); if (my === run) li.classList.remove('on'); });
      $('#hide').textContent = ['단어 가리기', '더 많이 가리기', '모두 보이기'][st.hide]; $('#box').innerHTML = '';
    }
    const reset = () => { stop(); draw(); };
    async function read(repeat) {
      const btn = repeat ? $('#shadow') : $('#listen'); if (btn.textContent === '멈추기') return stop();
      stop(); const my = run; btn.textContent = '멈추기';
      for (let i = 0; i < lines.length; i++) {
        const li = $$('#lines li')[i], t = Scripts.plain(lines[i]); li.classList.add('on'); li.scrollIntoView({ block: 'nearest' }); $('#ts').textContent = repeat ? '들어 보세요' : '';
        const ok = await A.speak(t, .9); if (my !== run || !btn.isConnected) return;
        if (!ok) { stop(); $('#ts').textContent = '이 기기에는 영어 음성이 없어 읽어 드릴 수 없습니다. 글을 보며 소리 내어 읽어 보세요.'; return; }
        if (repeat) { $('#ts').textContent = '따라 말하세요'; await new Promise(r => setTimeout(r, 1200 + t.split(' ').length * 480)); if (my !== run || !btn.isConnected) return; }
        li.classList.remove('on');
      }
      stop(); $('#ts').textContent = repeat ? '잘했습니다. 이제 단어를 가리고 다시 해 보세요.' : '';
    }
    $('#tp').onchange = e => { st.id = e.target.value; reset(); }; $('#ty').onchange = e => { st.type = e.target.value; reset(); };
    $$('input[name=slv]').forEach(r => r.onchange = () => { st.lv = +r.value; reset(); });
    $$('[data-r]').forEach(b => b.onclick = () => { const x = rec[b.dataset.r]; st.id = Q.idOf(x.q.topic); st.type = x.q.type; reset(); $('#tq').scrollIntoView({ block: 'center' }); });
    $('#listen').onclick = () => read(false); $('#shadow').onclick = () => read(true); $('#hide').onclick = () => { st.hide = (st.hide + 1) % 3; reset(); };
    $('#ed').onclick = () => { stop(); $('#box').innerHTML = `<label>색칠된 부분은 [ ]로 표시했습니다. 내 이야기로 바꿔 쓰세요.<textarea id="mytext" lang="en">${esc(text)}</textarea></label><div class="row"><button class="go" id="sv">저장</button><button id="rs">원래대로</button></div>`;
      const put = v => { const a = saved(); if (v) a[key()] = v; else delete a[key()]; store.set('opic.scripts', a); draw(); };
      $('#sv').onclick = () => put($('#mytext').value.trim()); $('#rs').onclick = () => put(''); };
    $('#gpt').onclick = async () => { stop(); const t = `I am preparing for the OPIc speaking test. Target level: ${['', 'IM1', 'IM3', 'AL'][st.lv]}.\nQuestion: ${Q.question(st.id, st.type).text}\nMy draft:\n${Scripts.plain(text)}\n\nFirst ask me, in Korean, 3 short questions about my real experience. After I answer, rewrite the draft in natural spoken English using my answers, keep it under ${[0, 70, 120, 170][st.lv]} words, and explain 3 useful expressions in Korean.`;
      $('#box').innerHTML = `<p id="gm" class="muted">아래 요청문을 ChatGPT, Claude, Gemini 중 하나에 붙여 넣으세요.</p><textarea readonly id="gt">${esc(t)}</textarea>`; try { await navigator.clipboard.writeText(t); $('#gm').textContent = '요청문을 복사했습니다. ChatGPT, Claude, Gemini 중 하나에 붙여 넣으세요.'; } catch { $('#gt').select(); } };
    $('#test').onclick = () => { stop(); drill = Q.question(st.id, st.type); drillFrom = { id: st.id, type: st.type, lv: st.lv }; const d = store.get('opic.drills', {}), k = `${st.id}/${st.type}`; d[k] = (d[k] || 0) + 1; store.set('opic.drills', d); cfg.mode = 'single'; ready2 ? begin() : setup(); };
    draw();
  }

  /* ---------- 기록 ---------- */
  function history() {
    const h = store.get('opic.history', []), M = { mini: '미니', full: '실전', single: '유형별' };
    show(`<div class="in narrow"><section class="sec"><h1>지난 기록</h1><p class="muted">이 브라우저에만 저장됩니다. 녹음은 저장하지 않습니다.</p></section>${h.length ? `<table><thead><tr><th>날짜</th><th>시험</th><th>예상 등급</th><th>총점</th><th></th></tr></thead><tbody>${h.map((x, i) => `<tr><td>${new Date(x.id).toLocaleDateString('ko-KR')}</td><td>${M[x.mode]}${x.mode === 'single' ? ' · ' + Q.TYPE_KO[x.items[0].q.type] : ''}</td><td><b>${x.g.level}</b></td><td>${x.g.overall}</td><td><button class="link" data-h="${i}">보기</button></td></tr>`).join('')}</tbody></table>` : '<p>아직 본 시험이 없습니다.</p>'}
      <section class="sec row"><button class="go" id="hm">첫 화면으로</button>${h.length ? '<button id="cl">기록 모두 지우기</button>' : ''}</section></div>`);
    $('#hm').onclick = home;
    if (h.length) { let sure = false; $('#cl').onclick = e => { if (!sure) { sure = true; e.target.textContent = '정말 지우려면 한 번 더 누르세요'; return; } store.set('opic.history', []); history(); }; }
    $$('[data-h]').forEach(b => b.onclick = () => { const ses = h[b.dataset.h]; ses.g = score(ses); session = ses; report(ses); });
  }
  const guard = fn => e => { e.preventDefault(); if (leave || busy) { const b = e.currentTarget; if (b.dataset.sure !== '1') { const t = b.textContent; b.dataset.sure = '1'; b.textContent = '시험을 버리려면 한 번 더 누르세요'; setTimeout(() => { b.dataset.sure = ''; b.textContent = t; }, 3000); return; } } const s = session; session = null; leave = null; busy = false; A.hush(); A.closeMic(); app.onchange = null; fn(s); };
  document.getElementById('homeLink').onclick = guard(home);
  document.getElementById('trainBtn').onclick = guard(() => { drill = null; train(); });
  document.getElementById('historyBtn').onclick = guard(history);
  addEventListener('beforeunload', e => { if (leave || busy) e.preventDefault(); });
  // 첫 화면에도 오늘 방문자 수를 보여 줍니다.
  const visits = () => { const v = document.querySelector('#visits b'), h = $('#today'); if (v && h) h.innerHTML = `오늘 <b>${esc(v.textContent)}명</b>이 방문했습니다`; };
  document.addEventListener('visits', visits);
  home();
}
