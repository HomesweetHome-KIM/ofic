/* 문제 은행. 실제 기출이 아니라 OPIc 출제 유형에 맞춰 새로 쓴 연습 문제입니다.
   주제를 추가하려면 TOPICS에 같은 모양의 객체를 하나 더 넣으면 됩니다.
   kw: 답변이 주제에 맞는지 확인할 때 쓰는 단어(소문자, 앞부분만 일치해도 인정) */
(function (root) {
  const TOPICS = [
    { id: 'home', ko: '집 · 거주지', kw: ['home', 'house', 'apartment', 'room', 'kitchen', 'bed', 'live', 'living', 'furniture', 'window', 'neighbor', 'dorm', 'studio', 'floor', 'sofa', 'table'],
      describe: "I'd like to know about the place where you live. What does your home look like, and which room do you like the most? Describe it in as much detail as you can.",
      routine: "What do you normally do at home on weekdays, and how is that different on weekends? Walk me through your usual routine.",
      past: "Think of something memorable or unexpected that happened at your home. When was it, what happened, and how did it end? Tell me the whole story.",
      compare: "Compare the home you live in now with the one you lived in when you were a child. What are the similarities and differences?",
      issue: "What housing problems do people in your country worry about these days? What causes them, and what do you think should be done?" },
    { id: 'movie', ko: '영화 보기', kw: ['movie', 'film', 'theater', 'cinema', 'actor', 'actress', 'watch', 'netflix', 'scene', 'story', 'director', 'popcorn', 'ticket', 'character'],
      describe: "You said that you enjoy watching movies. What kinds of movies do you like, and why do you like them?",
      routine: "Tell me about a typical day when you go to the movies. What do you do before, during, and after the movie?",
      past: "Tell me about the most memorable movie you have ever seen. When did you see it, what was it about, and why do you still remember it?",
      compare: "How have movies, or the way people watch them, changed since you were younger? Compare the past and the present.",
      issue: "Many people now watch movies at home through streaming services. How has this affected theaters and audiences in your country? What is your opinion?" },
    { id: 'music', ko: '음악 감상', kw: ['music', 'song', 'listen', 'singer', 'band', 'concert', 'genre', 'pop', 'ballad', 'lyrics', 'melody', 'headphone', 'earphone', 'playlist', 'sing'],
      describe: "You indicated that you like listening to music. What kind of music do you enjoy, and who are some of your favorite singers or musicians?",
      routine: "When and where do you usually listen to music? What devices or apps do you use?",
      past: "Describe a special time when you listened to live music. Where were you, who were you with, and what made it so memorable?",
      compare: "How has your taste in music changed over the years? Compare the music you used to listen to with the music you listen to now.",
      issue: "How has technology changed the way people find and share music? Discuss the good and bad sides of these changes." },
    { id: 'cafe', ko: '카페 (돌발)', surprise: true, kw: ['cafe', 'coffee', 'shop', 'drink', 'latte', 'americano', 'tea', 'dessert', 'cake', 'barista', 'menu', 'seat', 'order', 'starbucks'],
      describe: "Tell me about a coffee shop you often visit. Where is it, what does it look like, and why do you like it?",
      routine: "What do you usually do when you go to a coffee shop? Tell me everything from the moment you arrive until you leave.",
      past: "Tell me about something interesting or unusual that happened to you at a coffee shop. What happened, and how did you react?",
      compare: "How are coffee shops today different from the ones you remember from the past? Talk about both the places and the people.",
      issue: "Some people stay in coffee shops for many hours to study or work. Why has this become an issue, and how do you think it should be handled?" },
    { id: 'park', ko: '공원 가기', kw: ['park', 'walk', 'tree', 'river', 'bench', 'exercise', 'jog', 'run', 'bike', 'nature', 'air', 'flower', 'dog', 'path', 'weather'],
      describe: "You said that you like going to parks. Describe the park you visit most often. What can people see and do there?",
      routine: "What do you usually do when you go to the park? Who do you go with, and how long do you stay?",
      past: "Tell me about a memorable experience you had at a park. Start from the beginning and tell me exactly what happened.",
      compare: "Compare two parks that you know well. How are they alike, and how are they different?",
      issue: "What problems do public parks in your area have these days? What can people or the government do about them?" },
    { id: 'travel', ko: '국내 · 해외 여행', kw: ['travel', 'trip', 'visit', 'hotel', 'flight', 'airport', 'beach', 'country', 'city', 'island', 'jeju', 'busan', 'japan', 'tour', 'pack', 'vacation', 'mountain', 'train'],
      describe: "You indicated that you like to travel. Describe one of your favorite places to visit. What does it look like, and why do you like going there?",
      routine: "What do you do to get ready for a trip? Tell me about all the things you prepare, step by step.",
      past: "Unexpected things often happen while traveling. Tell me about a surprising or difficult experience you had on a trip. What happened, and how did you deal with it?",
      compare: "How has traveling changed compared to when you were young? Talk about how people plan, move around, and spend their time.",
      issue: "Popular destinations sometimes get too many tourists. How does this affect the people who live there, and what would be a fair solution?" },
    { id: 'gym', ko: '헬스', kw: ['gym', 'exercise', 'workout', 'work out', 'run', 'weight', 'muscle', 'health', 'yoga', 'swim', 'soccer', 'sport', 'trainer', 'stretch', 'body', 'treadmill'],
      describe: "You said that you exercise. What kind of exercise do you do, and where do you do it? Describe the place in detail.",
      routine: "Describe your typical workout from start to finish. What do you do first, and what do you do after that?",
      past: "Have you ever been hurt or had a memorable experience while exercising? Tell me what happened, from beginning to end.",
      compare: "Compare how you exercised in the past with how you exercise now. What has changed, and why?",
      issue: "Why do some people find it hard to exercise regularly? What could help them lead healthier lives?" },
    { id: 'shopping', ko: '쇼핑 (돌발)', surprise: true, kw: ['shop', 'buy', 'bought', 'clothes', 'store', 'mall', 'market', 'online', 'price', 'sale', 'discount', 'brand', 'delivery', 'money', 'shoes'],
      describe: "Tell me about a store or shopping area where you like to shop. What does it sell, and what does it look like?",
      routine: "How do you usually shop? Explain the steps you take from deciding what you need to paying for it.",
      past: "Tell me about a time you had a problem with something you bought. What was wrong with it, and how did you solve the problem?",
      compare: "Compare shopping in stores with shopping online. What are the differences, and which do you prefer?",
      issue: "Online shopping has grown quickly. What effects has this had on small local stores and on the environment? Explain your opinion." },
    { id: 'food', ko: '음식 · 외식 (돌발)', surprise: true, kw: ['food', 'eat', 'ate', 'restaurant', 'cook', 'dish', 'meal', 'taste', 'delicious', 'spicy', 'rice', 'kimchi', 'meat', 'menu', 'dinner', 'lunch'],
      describe: "Tell me about a restaurant you like in your area. What does it look like, and what kind of food does it serve?",
      routine: "What do you usually eat on a normal day? Tell me about your meals from morning to night.",
      past: "Tell me about a meal you will never forget. Where was it, who were you with, and what made it special or terrible?",
      compare: "How has the way people eat in your country changed over the last ten years? Compare the past and the present.",
      issue: "People talk a lot about healthy eating these days. What concerns do people have about the food they eat, and what do you think about them?" },
    { id: 'phone', ko: '휴대폰 · 기술 (돌발)', surprise: true, kw: ['phone', 'smartphone', 'app', 'call', 'message', 'internet', 'computer', 'technology', 'camera', 'battery', 'screen', 'kakao', 'youtube', 'device'],
      describe: "Let's talk about technology. What device do you use the most, and what does it look like? Tell me about its features.",
      routine: "What do you usually do with your phone during the day? Give me plenty of details.",
      past: "Tell me about a time when your phone or computer did not work properly. What was the problem, and what did you do about it?",
      compare: "Compare the first phone you had with the one you use now. How are they different?",
      issue: "Some people say that young people depend too much on their phones. Do you agree? Explain the problem and give examples." },
    { id: 'recycle', ko: '재활용 (돌발)', surprise: true, kw: ['recycl', 'trash', 'garbage', 'plastic', 'paper', 'bottle', 'can', 'bin', 'waste', 'environment', 'separate', 'glass'],
      describe: "I'd like to ask you about recycling in your country. What kinds of things do people recycle, and how is it organized?",
      routine: "How do you personally recycle at home? Tell me step by step what you do with your trash.",
      past: "Tell me about a memorable experience or a problem you had while recycling or throwing something away. What happened?",
      compare: "How is recycling today different from when you were a child? Describe what has changed.",
      issue: "What environmental problem caused by waste do people in your country talk about the most? What should be done about it?" },
    { id: 'transport', ko: '대중교통 (돌발)', surprise: true, kw: ['bus', 'subway', 'taxi', 'train', 'car', 'drive', 'station', 'transport', 'traffic', 'ride', 'commute', 'bike', 'seat', 'line'],
      describe: "How do people get around in your city? Describe the types of transportation that are available.",
      routine: "How do you usually get to work or school? Describe your trip from the time you leave home.",
      past: "Tell me about a time you had trouble while using public transportation. What happened, and how did you handle it?",
      compare: "How has public transportation in your city changed since you were young? Compare it then and now.",
      issue: "What is the biggest transportation problem in your city? Why does it happen, and how could it be solved?" },
    { id: 'holiday', ko: '명절 · 휴일 (돌발)', surprise: true, kw: ['holiday', 'family', 'chuseok', 'new year', 'seollal', 'celebrate', 'food', 'relative', 'grand', 'gift', 'traditional', 'christmas', 'rest'],
      describe: "What are the major holidays in your country? Pick one and describe what people do and eat.",
      routine: "What do you and your family normally do during the holidays? Tell me about it in order.",
      past: "Tell me about a holiday from your childhood that you remember well. What happened on that day, and why was it special?",
      compare: "How do people celebrate holidays now compared to the past? Explain what has changed.",
      issue: "Some people feel stressed during family holidays. Why do you think that is, and how could holidays be made better for everyone?" }
  ];

  TOPICS.push(
    { id: 'work', ko: '직장 생활', kw: ['work', 'job', 'office', 'company', 'boss', 'coworker', 'colleague', 'meeting', 'project', 'team', 'customer', 'business', 'student', 'teach', 'commute'],
      describe: "You mentioned that you work. Tell me about your workplace. Where is it, and what does it look like?",
      routine: "What is a typical day at work like for you? Tell me what you do from the time you arrive until you leave.",
      past: "Tell me about a project or a day at work that you remember well. What happened, and how did it turn out?",
      compare: "How is your work now different from when you first started? Talk about your duties and the people around you.",
      issue: "What do workers in your country worry about the most these days? Why is it a concern, and what could companies do about it?" },
    { id: 'school', ko: '학교 · 수업', kw: ['school', 'class', 'student', 'professor', 'teacher', 'campus', 'study', 'major', 'university', 'college', 'exam', 'library', 'homework', 'assignment', 'course', 'learn'],
      describe: "Tell me about the school or the place where you take classes. What does the campus or the building look like?",
      routine: "What do you normally do on a day when you have classes? Describe your day in order.",
      past: "Tell me about a class or a teacher you will never forget. What happened, and why was it so memorable?",
      compare: "Compare studying today with studying when you were younger. What is different about the classes and the students?",
      issue: "What is one problem that students in your country face these days? What causes it, and how could schools help?" },
    { id: 'staycation', ko: '집에서 보내는 휴가', kw: ['home', 'vacation', 'holiday', 'rest', 'relax', 'sleep', 'family', 'friend', 'cook', 'movie', 'watch', 'clean', 'house', 'visit'],
      describe: "You indicated that you like spending your vacation at home. Who do you like to spend that time with, and what do you enjoy about it?",
      routine: "What do you usually do when you spend a vacation at home? Tell me about a typical day from morning to night.",
      past: "Tell me about the last vacation you spent at home. What did you do each day, and was there anything special about it?",
      compare: "Compare a vacation at home with a vacation away from home. What are the differences, and which one suits you better?",
      issue: "More people are choosing to rest at home instead of traveling. Why do you think this is happening, and what effects does it have?" },
    { id: 'biztrip', ko: '출장', kw: ['business', 'trip', 'work', 'meeting', 'hotel', 'flight', 'train', 'client', 'company', 'city', 'airport', 'coworker', 'colleague', 'presentation'],
      describe: "You indicated that you go on business trips. Describe a city you have visited for work. What was it like?",
      routine: "What do you do to get ready for a business trip, and what do you do after you arrive? Explain step by step.",
      past: "Tell me about a business trip that did not go as planned. What went wrong, and how did you deal with it?",
      compare: "Compare a business trip with a trip for fun. How are they alike, and how are they different?",
      issue: "Video meetings have replaced many business trips. What are the good and bad sides of this change? Give examples." }
  );

  /* 설문에서 고를 수 있는 활동. [id, 표시 이름, -ing 표현, 주제 단어]. 다섯 가지 질문은 아래 틀로 만듭니다. */
  const ACTS = {
    out: [
      ['club', '클럽 가기', 'going to clubs', 'club dance music friend drink dj party night'],
      ['show', '공연 보기', 'watching live performances', 'musical play theater show stage actor performance ticket seat'],
      ['concert', '콘서트 보기', 'going to concerts', 'concert singer band stage ticket song music fan crowd'],
      ['museum', '박물관 가기', 'visiting museums', 'museum exhibition art painting history gallery artist ticket'],
      ['camping', '캠핑하기', 'going camping', 'camp tent fire mountain nature night car barbecue river'],
      ['beach', '해변 가기', 'going to the beach', 'beach sea ocean sand wave swim sun water summer'],
      ['sportwatch', '스포츠 관람', 'watching sports', 'sport game team player stadium baseball soccer win score fan cheer']],
    hobby: [
      ['homefix', '집 꾸미기 · 수리', 'doing home improvement projects', 'home room paint wall furniture house fix decorate floor light'],
      ['readkids', '아이에게 책 읽어 주기', 'reading books to children', 'book read child children story kid picture daughter son'],
      ['instrument', '악기 연주', 'playing a musical instrument', 'piano guitar play instrument practice music song violin drum'],
      ['singing', '노래하기', 'singing', 'sing song voice karaoke music microphone choir'],
      ['dancing', '춤추기', 'dancing', 'dance music move class practice choreography body'],
      ['writing', '글쓰기', 'writing', 'write diary letter poem story blog essay note pen'],
      ['drawing', '그림 그리기', 'drawing and painting', 'draw paint picture color pencil brush art paper tablet'],
      ['cooking', '요리하기', 'cooking', 'cook food recipe kitchen dish ingredient taste meat vegetable'],
      ['pets', '반려동물 기르기', 'taking care of a pet', 'dog cat pet walk feed animal puppy food cute']],
    sport: [
      ['basketball', '농구', 'playing basketball', 'basketball court team shoot ball game'], ['baseball', '야구 · 소프트볼', 'playing baseball', 'baseball bat ball team glove game field'],
      ['soccer', '축구', 'playing soccer', 'soccer football goal team ball field game kick'], ['amfootball', '미식축구', 'playing American football', 'football team ball field game'],
      ['hockey', '하키', 'playing hockey', 'hockey ice stick team game'], ['cricket', '크리켓', 'playing cricket', 'cricket bat ball team game'],
      ['golf', '골프', 'playing golf', 'golf club course ball swing hole'], ['volleyball', '배구', 'playing volleyball', 'volleyball net ball team court game'],
      ['tennis', '테니스', 'playing tennis', 'tennis racket court ball serve game'], ['badminton', '배드민턴', 'playing badminton', 'badminton racket court shuttlecock net game'],
      ['pingpong', '탁구', 'playing table tennis', 'table tennis ping paddle ball serve game'], ['swimming', '수영', 'swimming', 'swim pool water stroke goggles lane'],
      ['cycling', '자전거', 'riding a bicycle', 'bike bicycle ride river road helmet path'], ['skiing', '스키 · 스노보드', 'skiing or snowboarding', 'ski snow board snowboard resort slope winter lift'],
      ['skating', '아이스 스케이트', 'ice skating', 'skate ice rink winter fall'], ['jogging', '조깅', 'jogging', 'jog run park shoes river track morning'],
      ['walking', '걷기', 'walking', 'walk park street shoes river step path'], ['yoga', '요가', 'doing yoga', 'yoga mat stretch pose body breath class'],
      ['hiking', '하이킹 · 트레킹', 'hiking', 'hike mountain climb trail top view tree'], ['fishing', '낚시', 'fishing', 'fish river sea boat catch rod lake']]
  };
  const MAKE = {
    out: g => ({ describe: `You indicated in the survey that you enjoy ${g}. Tell me about the place you go to most often for this. What does it look like, and why do you like it?`,
      routine: `What do you usually do before, during, and after ${g}? Tell me about it in order.`,
      past: `Tell me about the most memorable experience you have had while ${g}. When was it, who were you with, and what happened?`,
      compare: `How has your experience of ${g} changed over the years? Compare the past with the present.`,
      issue: `Why do you think ${g} is popular with some people but not with others? Talk about cost, time, and any problems people have with it.` }),
    hobby: g => ({ describe: `You said that you are interested in ${g}. Describe where you usually do it and the things you need for it.`,
      routine: `Walk me through what you normally do when you spend time ${g}. What comes first, and what comes next?`,
      past: `How did you first become interested in ${g}? Tell me about that time, and about an experience you still remember.`,
      compare: `Compare what ${g} was like for you at the beginning with what it is like now. What is different?`,
      issue: `Some people say they are too busy for hobbies like ${g}. Why is that, and why might hobbies matter to a society?` }),
    sport: g => ({ describe: `You indicated that you enjoy ${g}. Where do you usually do it? Describe the place and the people you go with.`,
      routine: `What do you normally do on a day when you go ${g}? Start with how you get ready.`.replace(/go (playing|doing|riding)/, 'spend time $1'),
      past: `Tell me about a time when something unexpected or exciting happened while you were ${g}. Give me all the details.`,
      compare: `Compare your skills and habits when you first started ${g} with the way you do it now.`,
      issue: `What makes it difficult for people in your country to enjoy ${g}? Explain the reasons and suggest what could be improved.` })
  };
  for (const g in ACTS) for (const [id, ko, ing, kw] of ACTS[g]) TOPICS.push({ id, ko, kw: kw.split(' '), ...MAKE[g](ing) });

  const opts = g => ACTS[g].map(a => [a[1], a[0]]);
  /* 배경 설문. 항목은 [표시 이름, 출제 주제 id] */
  const SURVEY = {
    job: ['하는 일이 무엇인가요?', [['회사원 · 사업', 'work'], ['재택근무 · 재택 사업', 'work'], ['교사 · 교육 종사자', 'work'], ['일한 경험 없음', null]]],
    student: ['지금 학생인가요?', [['네', 'school'], ['아니요', null]]],
    course: ['최근에 들은 수업은 어떤 것인가요?', [['학위 과정 수업', 'school'], ['직무 능력을 위한 평생 교육', 'school'], ['어학 수업', 'school'], ['수업을 들은 지 5년이 넘음', null]]],
    living: ['누구와, 어디에서 살고 있나요?', [['혼자 주택이나 아파트에서', 'home'], ['친구나 룸메이트와 함께', 'home'], ['가족과 함께', 'home'], ['학교 기숙사에서', 'home'], ['군대 생활관에서', null]]],
    groups: [
      { q: '여가 시간에 주로 무엇을 하나요?', min: 2, items: [['영화 보기', 'movie'], ...opts('out').slice(0, 4), ['공원 가기', 'park'], ...opts('out').slice(4), opts('hobby')[0]] },
      { q: '취미나 관심사는 무엇인가요?', min: 1, items: [opts('hobby')[1], ['음악 감상', 'music'], ...opts('hobby').slice(2)] },
      { q: '어떤 운동을 즐기나요?', min: 1, items: [...opts('sport'), ['헬스', 'gym'], ['운동을 하지 않음', null]] },
      { q: '어떤 휴가나 출장을 다녀왔나요?', min: 1, items: [['국내 출장', 'biztrip'], ['해외 출장', 'biztrip'], ['집에서 보내는 휴가', 'staycation'], ['국내 여행', 'travel'], ['해외 여행', 'travel']] }],
    total: 12
  };
  /* 설문 답 → 주제 id. picks는 "묶음번호-항목번호" 목록 */
  function topicsFrom(s) {
    const ids = ['job', 'student', 'course', 'living'].map(k => SURVEY[k][1][s[k]]?.[1]);
    for (const p of s.picks || []) { const [g, i] = p.split('-'); ids.push(SURVEY.groups[g]?.items[i]?.[1]); }
    return [...new Set(ids.filter(Boolean))];
  }

  const ROLEPLAYS = [
    { id: 'rp-gym', ko: '헬스장 등록', kw: ['gym', 'member', 'hour', 'price', 'cost', 'fee', 'trainer', 'class', 'open', 'locker', 'month', 'hurt', 'cancel', 'refund'],
      ask: "I'm going to give you a situation to act out. You want to join a new gym in your neighborhood. Call the gym and ask three or four questions to get the information you need.",
      solve: "There is a problem I need you to resolve. You joined the gym, but you hurt your leg and cannot exercise for two months. Call the gym, explain your situation, and suggest two or three ways to solve the problem.",
      past: "That's the end of the situation. Have you ever had to cancel or change something you had already paid for? Tell me what happened and how you dealt with it." },
    { id: 'rp-hotel', ko: '호텔 예약', kw: ['hotel', 'room', 'reserv', 'book', 'night', 'price', 'breakfast', 'check', 'view', 'parking', 'available', 'bed', 'refund'],
      ask: "Here is a situation for you to act out. You are planning a weekend trip and need a hotel. Call a hotel and ask three or four questions about staying there.",
      solve: "I'm sorry, but there is a problem. You arrive at the hotel and find that your room is not the one you reserved. Explain the problem to the front desk and offer two or three alternatives.",
      past: "That's the end of the situation. Have you ever had a problem with a reservation or while staying somewhere? Describe everything that happened." },
    { id: 'rp-phone', ko: '휴대폰 구매', kw: ['phone', 'price', 'color', 'battery', 'model', 'camera', 'discount', 'warranty', 'screen', 'exchange', 'refund', 'broken', 'repair', 'store'],
      ask: "I'd like you to act out a situation. You want to buy a new phone. Go to a store and ask the clerk three or four questions about the phones they sell.",
      solve: "There is a problem you need to resolve. You bought the phone, but when you got home you found that it did not work. Call the store, explain what is wrong, and suggest two or three solutions.",
      past: "That's the end of the situation. Tell me about a time something you bought or owned broke. What was the problem, and how did you fix it?" },
    { id: 'rp-party', ko: '친구 파티', kw: ['party', 'friend', 'time', 'come', 'bring', 'food', 'start', 'invite', 'sorry', 'late', 'gift', 'people', 'place', 'sick'],
      ask: "Let's act out a situation. A friend has invited you to a party this weekend. Call your friend and ask three or four questions to find out more about the party.",
      solve: "Unfortunately, something has happened. On the day of the party, you become sick and cannot go. Call your friend, explain the situation, and suggest two or three alternatives.",
      past: "That's the end of the situation. Have you ever had to cancel plans with someone at the last minute? Tell me why, and what happened afterward." },
    { id: 'rp-ticket', ko: '공연 티켓', kw: ['ticket', 'concert', 'show', 'seat', 'price', 'time', 'start', 'discount', 'available', 'refund', 'movie', 'cancel', 'friend'],
      ask: "I'm going to give you a situation. You and a friend want to see a concert. Call the ticket office and ask three or four questions about the concert and the tickets.",
      solve: "I'm sorry, there is a problem. After you bought the tickets, your friend suddenly has to work that day. Call the ticket office, explain the situation, and suggest two or three ways to solve it.",
      past: "That's the end of the situation. Have you ever bought tickets but could not go to the event? Or had other trouble with tickets? Tell me the story in detail." }
  ];

  const INTRO = { type: 'intro', topic: '자기소개', kw: ['name', "i'm", 'i am', 'student', 'work', 'live', 'family', 'hobby', 'like', 'major'],
    text: "Let's start the interview now. Tell me a little bit about yourself." };

  const TYPE_KO = { intro: '자기소개', describe: '묘사하기', routine: '습관 · 일상', past: '과거 경험', compare: '비교하기', issue: '이슈 · 의견', ask: '롤플레이: 질문하기', solve: '롤플레이: 문제 해결' };
  const ADVANCED = ['past', 'compare', 'issue', 'solve'];

  const shuffle = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const q = (t, type) => ({ type, topic: t.ko, kw: t.kw, text: t[type] });

  /* mode: full(실전) | mini(5문항) | single(유형 1문항), level: 난이도 1~6, chosen: 서베이에서 고른 주제 id */
  function buildTest({ mode, level, chosen = [], type, rnd = Math.random }) {
    const mine = shuffle(TOPICS.filter(t => chosen.includes(t.id)), rnd);
    const rest = shuffle(TOPICS.filter(t => !t.surprise && !chosen.includes(t.id)), rnd);
    const surprise = shuffle(TOPICS.filter(t => t.surprise && !chosen.includes(t.id)), rnd);
    const picks = mine.concat(rest);
    const rp = shuffle(ROLEPLAYS, rnd)[0];
    if (mode === 'single') return [type === 'intro' ? { ...INTRO } : q(type === 'ask' || type === 'solve' ? rp : shuffle(mine.length ? mine : TOPICS, rnd)[0], type)];
    if (mode === 'mini') return [q(picks[0], 'describe'), q(picks[0], 'past'), q(rp, 'ask'), q(rp, 'solve'), q(surprise[0], 'compare')];
    const [a, b] = picks, s = surprise[0];
    if (level <= 2) return [{ ...INTRO }, q(a, 'describe'), q(a, 'routine'), q(a, 'past'), q(s, 'describe'), q(s, 'routine'), q(s, 'past'),
      q(b, 'describe'), q(b, 'routine'), q(b, 'past'), q(rp, 'ask'), q(rp, 'solve')];
    const last = level >= 5 ? surprise[1] : b;
    return [{ ...INTRO }, q(a, 'describe'), q(a, 'routine'), q(a, 'past'), q(s, 'describe'), q(s, level >= 5 ? 'compare' : 'routine'), q(s, 'past'),
      q(b, 'describe'), q(b, 'routine'), q(b, 'past'), q(rp, 'ask'), q(rp, 'solve'), q(rp, 'past'), q(last, 'compare'), q(last, 'issue')];
  }

  /* 7번 문항 뒤 난이도 재조정. dir: -1 쉽게, 0 비슷하게, 1 어렵게 */
  function adjust(test, from, dir, rnd = Math.random) {
    const out = test.slice(), used = new Set(test.map(x => x.topic));
    if (dir > 0) for (let i = from; i < out.length; i++) if (out[i].type === 'routine') { const t = TOPICS.find(t => t.ko === out[i].topic); if (!out.some(x => x.text === t.compare)) out[i] = q(t, 'compare'); }
    if (dir < 0 && out.length === 15) { const t = shuffle(TOPICS.filter(t => !t.surprise && !used.has(t.ko)), rnd)[0]; out[13] = q(t, 'describe'); out[14] = q(t, 'routine'); }
    return out;
  }

  /* 훈련용: 주제 id와 유형으로 문제 하나, 문제의 주제 이름으로 id 찾기 */
  const question = (id, type) => id === 'intro' ? { ...INTRO } : q(TOPICS.concat(ROLEPLAYS).find(t => t.id === id), type);
  const idOf = topic => topic === INTRO.topic ? 'intro' : TOPICS.concat(ROLEPLAYS).find(t => t.ko === topic)?.id;

  const api = { question, idOf, TOPICS, SURVEY, topicsFrom, ROLEPLAYS, TYPE_KO, ADVANCED, buildTest, adjust };
  if (typeof module !== 'undefined') module.exports = api; else root.Questions = api;
})(typeof self !== 'undefined' ? self : this);
