/* 한국어 화자가 말하기에서 자주 틀리는 패턴 검사기.
   놓치는 오류가 있더라도 맞는 문장을 틀렸다고 하지 않는 쪽으로 만들었습니다. */
(function (root) {
  const PAST = { go: 'went', eat: 'ate', see: 'saw', meet: 'met', buy: 'bought', make: 'made', take: 'took', come: 'came', have: 'had', get: 'got', feel: 'felt', think: 'thought', say: 'said', tell: 'told', drink: 'drank', sleep: 'slept', find: 'found', give: 'gave', spend: 'spent', lose: 'lost', break: 'broke', leave: 'left', run: 'ran', write: 'wrote', know: 'knew', hear: 'heard', drive: 'drove', begin: 'began', watch: 'watched', visit: 'visited', play: 'played', study: 'studied', want: 'wanted', work: 'worked', stay: 'stayed', walk: 'walked', call: 'called', travel: 'traveled', arrive: 'arrived', live: 'lived', enjoy: 'enjoyed', like: 'liked', start: 'started', try: 'tried', cook: 'cooked', listen: 'listened', use: 'used', need: 'needed' };
  const BASE = Object.fromEntries(Object.entries(PAST).map(([b, p]) => [p, b]));
  const or = a => a.join('|');
  const V = or(Object.keys(PAST)), P = or(Object.keys(BASE));
  const third = v => v === 'have' ? 'has' : v === "don't" ? "doesn't" : /(s|x|ch|sh|o)$/.test(v) ? v + 'es' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ies' : v + 's';
  const ing = v => /ie$/.test(v) ? v.slice(0, -2) + 'ying' : /[^aeiouy]e$/.test(v) || /ue$/.test(v) ? v.slice(0, -1) + 'ing' : /^(run|swim|get|shop|sit|put|cut|begin|stop|plan|jog)$/.test(v) ? v + v.slice(-1) + 'ing' : v + 'ing';
  const PL = { person: 'people', child: 'children', man: 'men', woman: 'women', hobby: 'hobbies', memory: 'memories', city: 'cities', country: 'countries' };
  const plural = n => PL[n] || n + 's';
  const NOUN = 'friend|hobby|movie|song|place|singer|restaurant|memory|thing|reason|book|city|country|person|child|room|problem|store|park|cafe|trip|year|month|week|day|hour|minute|actor|sport|student|brother|sister|picture|ticket';
  const END = "(?=\\s*(?:[.,!?;]|$|(?:is|are|was|were|in|at|on|who|that|and|but|so|because|when|with|for|to|ago|there|here|i|we|they)\\b))";
  const AUX = "(?<!\\b(?:did|does|do|can|could|will|would|should|may|might|must|let|make|made|help|helped|saw|see|watch|didn't|doesn't|don't|can't|won't|couldn't|hear|heard|suggest|recommend)\\s)";
  const ER = { cheap: 'cheaper', easy: 'easier', big: 'bigger', small: 'smaller', fast: 'faster', old: 'older', young: 'younger', happy: 'happier', long: 'longer', short: 'shorter', good: 'better', bad: 'worse', healthy: 'healthier', busy: 'busier', hot: 'hotter', cold: 'colder', cheaper: 'cheaper', clean: 'cleaner', tall: 'taller', strong: 'stronger' };
  const ED = { interesting: 'interested', boring: 'bored', exciting: 'excited', confusing: 'confused', surprising: 'surprised', tiring: 'tired', embarrassing: 'embarrassed', satisfying: 'satisfied' };
  const ACT = 'shopping|camping|swimming|skiing|fishing|hiking|jogging|climbing|surfing|sightseeing';

  // [패턴, 고친 표현, 설명, 분류]
  const R = [
    [`${AUX}\\b(he|she)\\s+(${V}|don't)\\b`, (m, s, v) => `${s} ${third(v)}`, '주어가 he/she이면 현재형 동사에 -s를 붙입니다. 과거 이야기라면 과거형으로 바꾸세요.', '수 일치'],
    [`${AUX}\\bmy\\s+(house|home|room|friend|mother|mom|father|dad|brother|sister|city|phone|apartment|boss|teacher|company|dog|cat)\\s+(have|don't|like|live|go|want|need|work|make|eat|say|look)\\b`, (m, s, v) => `my ${s} ${third(v)}`, '단수 주어에는 동사에 -s를 붙입니다.', '수 일치'],
    [`\\bit\\s+don't\\b`, () => "it doesn't", 'it 뒤에는 don\'t가 아니라 doesn\'t를 씁니다.', '수 일치'],
    [`(?<!\\bof\\s)\\b(we|they)\\s+(is|was)\\b`, (m, s, v) => `${s} ${v === 'is' ? 'are' : 'were'}`, 'we/they 뒤에는 are/were를 씁니다.', '수 일치'],
    [`\\byou\\s+was\\b`, () => 'you were', 'you 뒤에는 were를 씁니다.', '수 일치'],
    [`\\bi\\s+(is|are|were)\\b(?!\\s+(?:to|you)\\b)(?<!\\b(?:if|and|wish|friend|friends)\\s+i\\s+\\w+)`, (m, v) => `I ${v === 'were' ? 'was' : 'am'}`, 'I 뒤에는 am/was를 씁니다.', '수 일치'],
    [`(?<!\\bof\\s)\\bpeople\\s+(is|was|has)\\b`, (m, v) => `people ${{ is: 'are', was: 'were', has: 'have' }[v]}`, 'people은 복수입니다.', '수 일치'],
    [`\\bthere\\s+(is|was|'s)\\s+(many|several|two|three|four|five|a few)\\b`, (m, v, n) => `there ${v === 'was' ? 'were' : 'are'} ${n}`, '뒤에 복수 명사가 오면 there are/were를 씁니다.', '수 일치'],
    [`(?<!\\bout\\s)\\bthere\\s+(have|has)\\s+(?!been\\b|to\\b)(\\w+)`, (m, v, n) => `there ${/^(many|several|two|three|some)$/.test(n) ? 'are' : 'is'} ${n}`, '"~이 있다"는 there is/are입니다. have를 쓰지 않습니다.', '문장 구조'],
    [`\\bi(?:'m|\\s+am)\\s+(go|want|have|live|work|need|think|know|study|eat|enjoy|agree|play|watch)\\b`, (m, v) => `I ${v}`, 'be동사와 일반동사를 함께 쓰지 않습니다.', '문장 구조'],
    [`\\b(i|he|she|we|they)\\s+(?:was|were)\\s+(${V.replace('|like', '')})\\b`, (m, s, v) => `${s === 'i' ? 'I' : s} ${PAST[v]}`, '과거형은 was + 동사원형이 아니라 동사의 과거형으로 씁니다.', '시제'],
    [`\\b(didn't|did not|did\\s+(?:i|you|he|she|we|they))\\s+(${P})\\b`, (m, d, v) => `${d} ${BASE[v]}`, 'did/didn\'t 뒤에는 동사원형을 씁니다.', '시제'],
    [`\\b(yesterday|last\\s+(?:night|week|weekend|month|year|summer|winter|spring|fall)|\\w+\\s+(?:days?|weeks?|months?|years?)\\s+ago),?\\s+(i|we|he|she|they|my friend)\\s+(${V})\\b`, (m, t, s, v) => `${t} ${s === 'i' ? 'I' : s} ${PAST[v]}`, '과거 시점을 말했으면 동사도 과거형이어야 합니다.', '시제'],
    [`\\b(i|we|he|she|they)\\s+(${V.replace('|come', '')})\\s+(?!to\\b)((?:\\w+\\s+){0,5}?)(yesterday|last\\s+(?:night|week|weekend|month|year|summer|winter))\\b`, (m, s, v, mid, t) => `${s === 'i' ? 'I' : s} ${PAST[v]} ${mid}${t}`, '과거 시점을 말했으면 동사도 과거형이어야 합니다.', '시제'],
    [`(?<!\\b(?:am|'m|are|'re|is|was|were|get|got|getting)\\s)\\bused\\s+to\\s+(going|playing|watching|living|eating|doing|working|listening|studying)\\b`, (m, v) => 'used to ' + { living: 'live' , going: 'go', playing: 'play', watching: 'watch', eating: 'eat', doing: 'do', working: 'work', listening: 'listen', studying: 'study' }[v], '"예전에 ~하곤 했다"는 used to + 동사원형입니다.', '시제'],
    [`\\b(can|could|will|would|should|must|can't|couldn't|won't)\\s+(${P}|goes|has|does|makes|comes)\\b(?!\\s+of\\b)`, (m, a, v) => `${a} ${BASE[v] || { goes: 'go', has: 'have', does: 'do', makes: 'make', comes: 'come' }[v]}`, '조동사 뒤에는 동사원형을 씁니다.', '문장 구조'],
    [`\\b(can|should|must|could)\\s+to\\s+(${V})\\b`, (m, a, v) => `${a} ${v}`, '조동사 뒤에는 to를 붙이지 않습니다.', '문장 구조'],
    [`\\b(wants?|wanted)\\s+(go|eat|buy|play|watch|visit|travel|study|make|see|meet|live|know|learn|take|get)\\b`, (m, w, v) => `${w} to ${v}`, 'want 뒤에는 to + 동사원형을 씁니다.', '문장 구조'],
    [`\\b(enjoy|enjoyed|enjoys|finish|finished|avoid|avoided)\\s+to\\s+(\\w+)\\b`, (m, a, v) => `${a} ${ing(v)}`, '이 동사 뒤에는 to부정사가 아니라 -ing를 씁니다.', '문장 구조'],
    [`\\blook(?:ing)?\\s+forward\\s+to\\s+(see|meet|go|visit|hear|travel|watch|play|eat)\\b`, (m, v) => `looking forward to ${ing(v)}`, 'look forward to 뒤에는 -ing를 씁니다.', '문장 구조'],
    [`\\bi\\s+very\\s+(like|love|enjoy|want|enjoyed|liked)\\b`, (m, v) => `I really ${v}`, 'very는 동사를 꾸밀 수 없습니다. really를 쓰세요.', '어순 · 부사'],
    [`\\bmore\\s+(better|worse|bigger|smaller|easier|cheaper|faster|older|younger|happier|healthier|longer|shorter|busier|stronger)\\b`, (m, a) => a, '이미 비교급이므로 more를 붙이지 않습니다.', '비교급'],
    [`\\bmore\\s+(${or(Object.keys(ER))})(?=\\s*(?:than|[.,!?]|$))`, (m, a) => ER[a], '짧은 형용사는 more 대신 -er 비교급을 씁니다.', '비교급'],
    [`\\b(although|even though)\\b([^.?!]{3,70}?),?\\s+but\\b`, (m, a, x) => `${a}${x},`, 'although와 but은 한 문장에서 같이 쓰지 않습니다.', '문장 구조'],
    [`\\bbecause\\s+of\\s+(i|he|she|they|we|it\\s+(?:is|was))\\b`, (m, s) => `because ${s === 'i' ? 'I' : s}`, '뒤에 문장이 오면 because만 씁니다.', '문장 구조'],
    [`\\bi(?:'m|\\s+am|\\s+was|\\s+felt|\\s+feel)\\s+(?:(?:very|so|really)\\s+)?(${or(Object.keys(ED))})\\b(?!\\s+(?:person|man|woman|guy|\\w+\\s+(?:person|man|woman)))`, (m, a) => m.replace(a, ED[a]).replace(/^i/, 'I'), '사람이 느끼는 감정은 -ed 형태로 말합니다.', '어휘'],
    [`\\b(discuss|discussed|discussing)\\s+about\\b`, (m, v) => v, 'discuss 뒤에는 about을 쓰지 않습니다.', '전치사'],
    [`\\b(go|goes|went|going|come|came|get|got)\\s+to\\s+(home|there|here|abroad|downtown)\\b`, (m, v, p) => `${v} ${p}`, 'home, there, abroad 같은 부사 앞에는 to를 쓰지 않습니다.', '전치사'],
    [`\\b(go|goes|went|going)\\s+to\\s+(${ACT})\\b(?!\\s+(?:mall|malls|center|centers|district|area|street|pool|class|lesson|lessons|site|sites|place))`, (m, v, p) => `${v} ${p}`, '활동은 go + -ing로 말합니다.', '전치사'],
    [`\\b(listen|listens|listened|listening)\\s+(music|songs?|radio|podcasts?|the\\s+(?:music|song|radio))\\b`, (m, v, o) => `${v} to ${o}`, 'listen 뒤에는 to가 필요합니다.', '전치사'],
    [`\\b(wait|waited|waiting)\\s+(him|her|them|me|the\\s+(?:bus|train|food)|my\\s+(?:friend|friends|food|order))\\b`, (m, v, o) => `${v} for ${o}`, 'wait 뒤에는 for가 필요합니다.', '전치사'],
    [`\\bmarried\\s+with\\b(?!\\s+(?:\\w+\\s+)?(?:kids|children))`, () => 'married to', '"~와 결혼한"은 married to입니다.', '전치사'],
    [`\\bdifferent\\s+with\\b`, () => 'different from', '"~와 다른"은 different from입니다.', '전치사'],
    [`\\b(depend|depends|depended)\\s+(?:of|in|to)\\b`, (m, v) => `${v} on`, 'depend 뒤에는 on을 씁니다.', '전치사'],
    [`\\bexplain(ed)?\\s+(me|him|her|them|us)\\b`, (m, d, o) => `explain${d || ''} to ${o}`, 'explain 뒤에 사람이 오면 to가 필요합니다.', '전치사'],
    [`\\b(?:in|at|on)\\s+(last\\s+(?:night|week|weekend|month|year|summer|winter)|yesterday|next\\s+(?:week|month|year)|every\\s+day)\\b`, (m, t) => t, 'last/next/every가 붙은 시간 표현 앞에는 전치사를 쓰지 않습니다.', '전치사'],
    [`\\bsince\\s+((?:two|three|four|five|six|seven|eight|nine|ten|\\d+)\\s+(?:days|weeks|months|years))\\b(?!\\s+ago)`, (m, t) => `for ${t}`, '기간에는 since가 아니라 for를 씁니다.', '전치사'],
    [`\\bby\\s+walk\\b`, () => 'on foot', '"걸어서"는 on foot입니다.', '전치사'],
    [`\\bevery\\s+(days|weeks|weekends|months|years|mornings|nights|times)\\b`, (m, n) => `every ${n.slice(0, -1)}`, 'every 뒤에는 단수 명사를 씁니다.', '단수 · 복수'],
    [`\\bone\\s+of\\s+(my|the)\\s+((?:favorite|best|most\\s+\\w+)\\s+)?(${NOUN})${END}`, (m, d, a, n) => `one of ${d} ${a || ''}${plural(n)}`, 'one of 뒤에는 복수 명사를 씁니다.', '단수 · 복수'],
    [`\\b(two|three|four|five|six|seven|many|several|a\\s+lot\\s+of|lots\\s+of|a\\s+few)\\s+(${NOUN})${END}`, (m, d, n) => `${d} ${plural(n)}`, '둘 이상이면 복수형을 씁니다.', '단수 · 복수'],
    [`\\bmany\\s+(information|furniture|homework|money|traffic|advice|luggage|equipment|stress)\\b`, (m, n) => `a lot of ${n}`, '셀 수 없는 명사에는 many를 쓰지 않습니다.', '단수 · 복수'],
    [`\\bmuch\\s+(people|friends|things|places|movies|songs|books|stores|restaurants|cars|times)\\b`, (m, n) => `many ${n}`, '셀 수 있는 명사에는 many를 씁니다.', '단수 · 복수'],
    [`\\bthese\\s+day\\b`, () => 'these days', '"요즘"은 these days입니다.', '단수 · 복수'],
    [`\\balmost\\s+(people|koreans|students|friends|restaurants)\\b`, (m, n) => `most ${n}`, '"대부분의 ~"는 most입니다.', '어휘'],
    [`\\ba\\s+(hour|interesting|old|important|easy|expensive|amazing|exciting|elementary|office|apartment|umbrella|idea|island|action|actor|actress|airport|email|example|experience|american|english|app|apple|egg|ice|italian|event|album|artist)\\b`, (m, w) => `an ${w}`, '모음 소리로 시작하는 단어 앞에는 an을 씁니다.', '관사'],
    [`\\bwhen\\s+(i|he|she)\\s+was\\s+(child|kid|student|baby|high\\s+school\\s+student|university\\s+student|college\\s+student|elementary\\s+school\\s+student|middle\\s+school\\s+student)\\b`, (m, s, n) => `when ${s === 'i' ? 'I' : s} was ${/^e/.test(n) ? 'an' : 'a'} ${n}`, '단수 명사 앞에 관사 a/an이 필요합니다.', '관사'],
    [`\\bi'?m\\s+(student|office\\s+worker|engineer|teacher|nurse|designer|developer)\\b|\\bi\\s+am\\s+(student|office\\s+worker|engineer|teacher|nurse|designer|developer)\\b`, (m, a, b) => `I'm ${/^[aeiou]/.test(a || b) ? 'an' : 'a'} ${a || b}`, '직업 앞에 관사 a/an이 필요합니다.', '관사'],
    [`\\bi\\s+have\\s+ever\\s+(\\w+)`, (m, v) => `I have ${v}`, '평서문 경험은 ever 없이 말합니다.', '시제'],
    [`\\b(get|got|feel|felt|have)\\s+(?:a\\s+)?stress(?=\\s*(?:[.,!?]|$|when|because|from|so|and))`, (m, v) => `${v === 'have' ? 'feel' : v} stressed`, '"스트레스받다"는 get/feel stressed가 자연스럽습니다.', '어휘'],
    [`\\brelease\\s+(my\\s+)?stress\\b`, (m, a) => `relieve ${a || ''}stress`, '"스트레스를 풀다"는 relieve stress입니다.', '어휘'],
    [`\\bplay\\s+(swimming|yoga|skiing|hiking|exercise|taekwondo)\\b`, (m, n) => `${/ing$/.test(n) ? 'go' : 'do'} ${n}`, 'play는 구기 종목, 게임, 악기에 씁니다.', '어휘'],
    [`\\bi\\s+and\\s+my\\s+(friends?|family|brother|sister|mom|wife|husband)\\b`, (m, n) => `my ${n} and I`, '자신은 뒤에 둡니다.', '어순 · 부사']
  ].map(([p, fix, why, cat]) => ({ re: new RegExp(p, 'gi'), fix, why, cat }));

  function check(text) {
    const src = text.replace(/[’‘]/g, "'"), out = [];
    for (const r of R) {
      r.re.lastIndex = 0;
      for (let m; (m = r.re.exec(src));) {
        const args = m.map(x => x === undefined ? undefined : x.toLowerCase());
        let fix = r.fix(...args).replace(/\s+/g, ' ').trim();
        if (/^[A-Z]/.test(m[0])) fix = fix[0].toUpperCase() + fix.slice(1);
        out.push({ start: m.index, end: m.index + m[0].length, text: m[0], fix, why: r.why, cat: r.cat });
      }
    }
    out.sort((a, b) => a.start - b.start || b.end - a.end);
    return out.filter((e, i) => !out.slice(0, i).some(p => p.end > e.start));
  }
  const api = { check, PAST, BASE };
  if (typeof module !== 'undefined') module.exports = api; else root.Grammar = api;
})(typeof self !== 'undefined' ? self : this);
