/* 마이크, 녹음, 침묵 분석, 문제 읽어 주기 */
(function (root) {
  let stream, ctx, analyser;
  const RATE = 16000;

  async function openMic() {
    if (stream && stream.getAudioTracks().some(t => t.readyState === 'live')) { await ctx.resume(); return stream; }
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    await ctx.resume();
    analyser = ctx.createAnalyser(); analyser.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(analyser);
    return stream;
  }
  function closeMic() { stream?.getTracks().forEach(t => t.stop()); stream = null; analyser = null; }
  function level() { // 0~1
    if (!analyser) return 0;
    const b = new Float32Array(analyser.fftSize); analyser.getFloatTimeDomainData(b);
    let s = 0; for (const x of b) s += x * x;
    return Math.max(0, Math.min(1, (20 * Math.log10(Math.sqrt(s / b.length) + 1e-6) + 60) / 50));
  }

  function record() {
    const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(stream, type ? { mimeType: type } : {}), parts = [];
    rec.ondataavailable = e => e.data.size && parts.push(e.data);
    rec.start(1000);
    const stop = () => new Promise(res => {
      const done = () => res(new Blob(parts, { type: rec.mimeType || type || 'audio/webm' }));
      if (rec.state === 'inactive') return done();
      rec.onstop = done; rec.stop();
    });
    return { stop };
  }

  /* 녹음 파일 → 16kHz 모노 */
  async function toPCM(blob) {
    if (!blob.size) return new Float32Array(0);
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(buf.duration * RATE)), RATE);
    const src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start();
    return (await off.startRendering()).getChannelData(0);
  }

  /* 소리 크기로 말한 구간과 침묵을 나눕니다. 0.25초 이상이면 쉼, 1초 이상이면 긴 침묵입니다. */
  function analyze(pcm) {
    const F = RATE * .02, n = Math.floor(pcm.length / F), db = new Float32Array(n);
    for (let i = 0; i < n; i++) { let s = 0; for (let j = i * F; j < (i + 1) * F; j++) s += pcm[j] * pcm[j]; db[i] = 10 * Math.log10(s / F + 1e-10); }
    const sorted = Float32Array.from(db).sort(), at = p => sorted[Math.min(n - 1, Math.floor(n * p))];
    const floor = Math.max(-70, at(.1) || -70), peak = at(.95), dur = pcm.length / RATE;
    const none = { duration: dur, span: 0, speech: 0, pauseRatio: 1, longPauses: 0, segs: [] };
    if (!n || peak < -48) return none;
    const th = Math.max(-52, Math.min(peak - 12, floor + .4 * (peak - floor)));
    let segs = [];
    for (let i = 0; i < n; i++) if (db[i] > th) { const t = i * .02, l = segs[segs.length - 1]; if (l && t - l[1] < .25) l[1] = t + .02; else segs.push([t, t + .02]); }
    segs = segs.filter(s => s[1] - s[0] >= .1);
    if (!segs.length) return none;
    const span = segs[segs.length - 1][1] - segs[0][0], speech = segs.reduce((a, s) => a + s[1] - s[0], 0);
    let long = 0; for (let i = 1; i < segs.length; i++) if (segs[i][0] - segs[i - 1][1] >= 1) long++;
    return { duration: dur, span, speech, pauseRatio: 1 - speech / span, longPauses: long, segs: segs.map(s => s.map(x => +x.toFixed(2))) };
  }

  /* 문제 읽기. 음성이 없거나 멈추면 false를 돌려주고, 그때는 화면에 문제를 보여 줍니다. */
  let token = 0;
  const voices = () => (window.speechSynthesis?.getVoices() || []).filter(v => /^en/i.test(v.lang));
  function pickVoice() {
    const v = voices(), us = v.filter(x => /en[-_]US/i.test(x.lang));
    // 진행자 목소리가 매번 같도록 정해 둔 미국 영어 음성을 먼저 찾습니다.
    const male = /\b(Andrew|Brian|Guy|Christopher|Eric|Roger|Steffan|David|Mark|Alex|Aaron|Evan|Nathan|Tom|Reed)\b/;
    return us.find(x => /natural|online|premium|enhanced/i.test(x.name) && male.test(x.name)) || us.find(x => male.test(x.name)) || v.find(x => /\b(Daniel|Ryan|George)\b|UK English Male/.test(x.name)) || us[0] || v[0];
  }
  let volume = 1;
  const setVolume = v => { volume = v; };
  async function speak(text, rate = .95) {
    const my = ++token, syn = window.speechSynthesis;
    if (!syn) return false;
    syn.cancel();
    if (!voices().length) await new Promise(r => { const t = setTimeout(r, 1200); syn.addEventListener?.('voiceschanged', () => { clearTimeout(t); r(); }, { once: true }); });
    const voice = pickVoice(); if (!voice || my !== token) return my !== token;
    for (const s of text.match(/[^.?!]+[.?!]*/g)) { // 긴 문장은 크롬에서 끊기므로 나눠 읽습니다.
      if (my !== token) return true;
      const ok = await new Promise(r => {
        const u = new SpeechSynthesisUtterance(s.trim()); u.voice = voice; u.lang = voice.lang; u.rate = rate; u.volume = volume;
        const t = setTimeout(() => r(false), 5000 + s.split(' ').length * 900);
        u.onend = () => { clearTimeout(t); r(true); }; u.onerror = () => { clearTimeout(t); r(my !== token); };
        syn.speak(u);
      });
      if (!ok) { syn.cancel(); return false; }
    }
    return true;
  }
  const hush = () => { token++; window.speechSynthesis?.cancel(); };

  const api = { openMic, closeMic, level, record, toPCM, analyze, speak, hush, setVolume, RATE };
  if (typeof module !== 'undefined') module.exports = api; else root.Audio2 = api;
})(typeof self !== 'undefined' ? self : this);
