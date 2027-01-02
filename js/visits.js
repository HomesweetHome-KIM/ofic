/* 오늘 방문자 수. 가입과 키가 필요 없는 Abacus 카운터를 씁니다.
   한 브라우저는 하루(한국 시간)에 한 번만 더하고, 그 뒤에는 읽기만 합니다.
   서비스가 응답하지 않으면 표시하지 않으며 시험에는 영향이 없습니다. */
(async () => {
  const API = 'https://abacus.jasoncameron.dev', NS = 'homesweethome-kim-ofic', el = document.getElementById('visits');
  if (!/\.github\.io$/.test(location.hostname)) return; // 개발 중 접속은 세지 않습니다
  const day = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), key = `day-${day}`;
  let seen = false; try { seen = localStorage.getItem('opic.visit') === day; } catch { /* 저장소를 못 쓰면 접속마다 셉니다 */ }
  const call = async (op, k) => { const r = await fetch(`${API}/${op}/${NS}/${k}`, { signal: AbortSignal.timeout(6000), referrerPolicy: 'no-referrer', credentials: 'omit' }); if (!r.ok) throw new Error(r.status); return (await r.json()).value; };
  try {
    const [today, total] = await Promise.all([call(seen ? 'get' : 'hit', key), call(seen ? 'get' : 'hit', 'total')]);
    if (!seen) try { localStorage.setItem('opic.visit', day); } catch { /* 위와 같음 */ }
    if (!Number.isFinite(today)) return;
    el.innerHTML = '오늘 방문자 <b></b>명<span></span>'; el.querySelector('b').textContent = today.toLocaleString('ko-KR');
    if (Number.isFinite(total)) el.querySelector('span').textContent = ` · 누적 방문 ${total.toLocaleString('ko-KR')}회`;
    el.hidden = false; document.dispatchEvent(new Event('visits'));
  } catch (e) { console.warn('방문자 수를 불러오지 못했습니다', e); }
})();
