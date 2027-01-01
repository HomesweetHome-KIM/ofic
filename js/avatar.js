/* 진행자 Boo. 한국외대 마스코트 '부(Boo)'를 참고해 벡터로 다시 그렸습니다.
   캐릭터의 권리는 학교에 있으므로 공개 배포 전에 사용 허락을 확인하세요.
   .talk 클래스가 붙으면 부리가 움직이고, 평소에는 가끔 눈을 깜빡입니다. */
(function (root) {
  const NAME = 'Boo';
  const navy = '#002e53', sky = '#b9ddea', line = '#8fb4de';
  // 좌우가 같은 부분은 왼쪽만 그리고 뒤집어 씁니다.
  const back = `<path d="M318 8C352 42 392 78 428 92" fill="none" stroke="#93b5bf" stroke-width="17" stroke-linecap="round"/>
<path d="M332 1430V1515Q332 1549 362 1549 393 1549 393 1515V1430Z" fill="${sky}" stroke="${line}" stroke-width="3"/>
<path d="M332 1529C300 1529 294 1560 312 1580 320 1596 320 1606 318 1618 300 1640 264 1650 264 1680 264 1704 282 1716 296 1721H404C424 1716 444 1704 444 1676 440 1646 410 1630 404 1612 404 1598 404 1588 410 1578 434 1562 426 1529 393 1529 390 1556 336 1556 332 1529Z" fill="#ececec" stroke="#b9a04c" stroke-width="3"/>
<path d="M352 1630C300 1630 274 1658 274 1690 276 1706 286 1716 296 1721H404C420 1714 431 1706 431 1688 430 1656 402 1630 352 1630Z" fill="#f3932d"/>
<path d="M38 1300C50 1326 62 1344 82 1348 86 1372 110 1380 131 1372 140 1392 192 1390 200 1370L206 1300Z" fill="${sky}" stroke="${line}" stroke-width="3"/><path d="M80 1312C78 1326 80 1338 83 1348M130 1312V1372" fill="none" stroke="${line}" stroke-width="3"/>`;
  const front = `<path d="M113 618C72 790 24 1040 3 1180 -2 1222 8 1242 34 1246 80 1252 140 1252 172 1250L172 660Z" fill="#fff" stroke="#9ad3d6" stroke-width="3"/>
<path d="M18 1242C60 1254 120 1254 170 1250L190 1302C140 1314 80 1310 40 1294Z" fill="${navy}"/><path d="M24 1262C70 1276 130 1276 178 1270M34 1286C80 1298 134 1298 186 1290" fill="none" stroke="#fff" stroke-width="10"/>
<path d="M438 545H290C220 530 176 490 148 432 128 486 114 556 112 618 122 642 134 662 144 678V900C142 990 116 1040 118 1112 120 1150 138 1176 160 1190L172 1250 186 1281H438Z" fill="${navy}"/>
<path d="M172 334C160 338 158 356 157 378L148 440C160 490 226 536 300 545H370C352 500 334 470 300 442 260 410 220 392 190 374 174 362 176 348 172 334Z" fill="${navy}"/>
<path d="M156 372C156 392 162 400 178 410 236 444 276 478 290 545H322C306 478 262 432 200 400 172 384 166 378 158 366ZM148 424L146 446C186 472 222 494 234 530L259 536C248 494 206 462 166 440Z" fill="#fff"/>
<path d="M176 832L191 848 140 992 143 918ZM178 851L146 930 145 962 183 853Z" fill="#fff" fill-rule="evenodd"/>
<path d="M160 1189H438" stroke="#3d6484" stroke-width="2"/><path d="M161 1217H303M168 1251H303" stroke="#fff" stroke-width="13"/>`;
  const eye = x => `<g class="av-eye"><ellipse cx="${x}" cy="262" rx="52" ry="35" fill="#fff"/><ellipse cx="${x}" cy="262" rx="27" ry="18" fill="#565858"/></g><path class="av-lid" d="M${x - 46} 262Q${x} 290 ${x + 46} 262" fill="none" stroke="#565858" stroke-width="10" stroke-linecap="round"/>`;
  const both = g => g + `<g transform="matrix(-1 0 0 1 1000 0)">${g}</g>`;
  /* full: 전신, 아니면 상반신 */
  function svg(full) {
    return `<svg class="avatar" viewBox="${full ? '-60 -40 1120 1800' : '-30 -50 1060 1060'}" role="img" aria-label="진행자 ${NAME}">
${both(back)}
<path d="M500 83C340 83 216 180 172 346L160 1180C180 1340 300 1481 500 1481 700 1481 820 1340 840 1180L828 346C784 180 660 83 500 83Z" fill="${sky}" stroke="${line}" stroke-width="3"/>
<path d="M500 729C330 729 222 900 222 1180 222 1330 300 1436 370 1462 410 1476 460 1479 500 1479 540 1479 590 1476 630 1462 700 1436 778 1330 778 1180 778 900 670 729 500 729Z" fill="#def0fc"/><path d="M501 841V898M501 981V1038M501 1102V1155M501 1204V1256" stroke="${sky}" stroke-width="6"/>
${both(front)}
<g fill="#fff"><circle cx="608" cy="630" r="14.500"/><circle cx="608" cy="814" r="14.500"/><circle cx="608" cy="1019" r="14.500"/><circle cx="608" cy="1207" r="14.500"/><circle cx="608" cy="1251" r="14.500"/><path d="M682 664H727V682H717V706H743V682H733V664H777V682H767V745H777V763H733V745H743V721H717V745H727V763H682V745H692V682H682Z"/></g>
${eye(387)}${eye(612)}
<path class="av-mouth" d="M474 342H526L500 384Z" fill="#c96a12"/><path d="M499 296L533 348H467Z" fill="#f39722"/>
</svg>`;
  }
  const api = { svg, NAME };
  if (typeof module !== 'undefined') module.exports = api; else root.Avatar = api;
})(typeof self !== 'undefined' ? self : this);
