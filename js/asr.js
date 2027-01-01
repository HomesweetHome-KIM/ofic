/* 음성 인식 두 가지. 모두 API 키가 필요 없습니다.
   whisper: 브라우저 안에서 도는 Whisper 모델. 처음 한 번만 내려받고 음성은 기기 밖으로 나가지 않습니다.
   browser: 크롬 등에 들어 있는 인식기. 바로 시작하지만 음성이 브라우저 회사 서버로 전송됩니다. */
(function (root) {
  const LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.4.0/dist/transformers.min.js';
  const MODELS = { base: 'Xenova/whisper-base.en', tiny: 'Xenova/whisper-tiny.en' };

  function workerMain() {
    let pipe;
    self.onmessage = async ({ data }) => {
      try {
        if (data.type === 'load') {
          const { pipeline } = await import(data.lib);
          const files = {};
          pipe = await pipeline('automatic-speech-recognition', data.model, { device: 'wasm', dtype: 'q8',
            progress_callback: p => { if (p.status === 'progress' && p.total) { files[p.file] = [p.loaded, p.total]; const v = Object.values(files); self.postMessage({ type: 'progress', loaded: v.reduce((a, x) => a + x[0], 0), total: v.reduce((a, x) => a + x[1], 0) }); } } });
          self.postMessage({ type: 'ready' });
        } else {
          const out = await pipe(data.pcm, { return_timestamps: true, chunk_length_s: 30, stride_length_s: 5, ...(data.multi ? { language: 'en', task: 'transcribe' } : {}) });
          self.postMessage({ type: 'result', id: data.id, chunks: out.chunks || [], text: out.text });
        }
      } catch (e) { self.postMessage({ type: 'error', id: data.id, message: String(e?.message || e) }); }
    };
  }

  let worker, loading, loadedModel, seq = 0;
  const waiting = new Map();
  function load(size, onProgress) {
    const model = MODELS[size] || MODELS.base;
    if (loading && loadedModel === model) return loading;
    worker?.terminate(); loadedModel = model;
    for (const w of waiting.values()) w.no(new Error('모델이 바뀌었습니다.')); waiting.clear();
    const url = URL.createObjectURL(new Blob([`(${workerMain})()`], { type: 'text/javascript' }));
    const wk = worker = new Worker(url, { type: 'module' });
    loading = new Promise((ok, no) => {
      const fail = e => { if (worker === wk) { loading = null; worker = null; } wk.terminate(); no(e); for (const w of waiting.values()) w.no(e); waiting.clear(); };
      wk.onerror = e => fail(new Error(e.message || 'worker error'));
      wk.onmessage = ({ data }) => {
        if (data.type === 'progress') onProgress?.(data);
        else if (data.type === 'ready') ok();
        else if (data.type === 'error' && !data.id) fail(new Error(data.message));
        else { const w = waiting.get(data.id); waiting.delete(data.id); data.type === 'error' ? w?.no(new Error(data.message)) : w?.ok(data); }
      };
      wk.postMessage({ type: 'load', lib: LIB, model });
    });
    return loading;
  }

  /* 침묵에서 지어낸 문장과 같은 문장이 반복되는 현상을 걸러냅니다. */
  function clean(chunks, segs, fallback) {
    if (!chunks.length) return (fallback || '').trim();
    const voiced = (a, b) => segs.reduce((s, [x, y]) => s + Math.max(0, Math.min(b, y) - Math.max(a, x)), 0);
    const out = [];
    for (const c of chunks) {
      const t = c.text.replace(/\[[^\]]*\]|\([^)]*\)|♪/g, '').trim(); if (!t) continue;
      const [a, b] = c.timestamp;
      if (a != null && b != null && b > a && voiced(a - .3, b + .3) < .15 * (b - a)) continue;
      if (out.length >= 2 && out[out.length - 1] === t && out[out.length - 2] === t) continue;
      out.push(t);
    }
    return out.join(' ').replace(/\s+/g, ' ').trim();
  }
  async function whisper(pcm, audio, size) {
    if (audio.speech < .4) return '';
    await load(size);
    const id = ++seq;
    const r = await new Promise((ok, no) => { waiting.set(id, { ok, no }); worker.postMessage({ id, pcm, multi: !/\.en$/.test(loadedModel) }); });
    return clean(r.chunks, audio.segs, r.text);
  }

  const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const OPEN = /^(i|i'm|we|he|she|it|they|there|my|so|but|and|then|the|when|because|first|after|also|in|this|that|hi|hello|what|how|could|can|is|do)\b/i;
  /* 말하는 동안 켜 두는 인식기. 침묵으로 꺼지면 다시 켭니다. */
  function live(onText) {
    const finals = []; let on = true, interim = '', rec, error = '', resolve, timer;
    const join = () => finals.reduce((s, f) => s + (s ? (OPEN.test(f) ? '. ' : ' ') : '') + (OPEN.test(f) || !s ? f[0].toUpperCase() + f.slice(1) : f), '');
    const end = () => { clearTimeout(timer); if (interim.trim()) finals.push(interim.trim()); interim = ''; resolve?.({ text: join() + (finals.length ? '.' : ''), error }); resolve = null; };
    const start = () => {
      rec = new SR(); rec.lang = 'en-US'; rec.continuous = true; rec.interimResults = true;
      rec.onresult = e => { interim = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript.trim(); if (!t) continue; if (e.results[i].isFinal) finals.push(t); else interim += ' ' + t; } onText?.(join() + interim); };
      rec.onerror = e => { if (!/no-speech|aborted/.test(e.error)) { error = e.error; if (/not-allowed|service|network|language/.test(e.error)) on = false; } };
      rec.onend = () => { if (on) { if (interim.trim()) finals.push(interim.trim()); interim = ''; setTimeout(() => on && start(), 120); } else end(); };
      try { rec.start(); } catch (e) { error = String(e); on = false; }
    };
    start();
    return { stop: () => new Promise(r => { resolve = r; on = false; timer = setTimeout(end, 2500); try { rec.stop(); } catch { end(); } }) };
  }

  const api = { load, whisper, clean, live, hasBrowser: !!SR, MODELS };
  if (typeof module !== 'undefined') module.exports = api; else root.ASR = api;
})(typeof self !== 'undefined' ? self : this);
