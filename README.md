# 오픽 말하기 모의고사

브라우저에서 바로 보는 무료 OPIc 연습 시험입니다. 설계는 [PLAN.md](PLAN.md)에 있습니다.

사이트 주소: https://homesweethome-kim.github.io/ofic/

## 무료로 인터넷에 올리기 (GitHub Pages)

처음 한 번만 저장소의 Settings → Pages에서 Source는 "Deploy from a branch", Branch는 `main`, 폴더는 `/ (root)`로 고르고 저장합니다. 1~2분 뒤 위 주소에서 열리고, 그다음부터는 `main`에 올린 내용이 자동으로 반영됩니다.

마이크는 https 주소에서만 동작합니다. GitHub Pages는 자동으로 https입니다.

## 내 컴퓨터에서 실행

```bash
python3 -m http.server 8000
```

그다음 http://localhost:8000 을 엽니다.

## 테스트

```bash
node --test tests/*.test.js
```

## 권장 환경

최신 크롬 또는 엣지가 설치된 컴퓨터. 휴대폰에서는 "가볍게" 인식을 권합니다.
