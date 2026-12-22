# 한 줄만 고쳐 봐

**"AI 세 곳이 모두 세종대왕을 먼저 언급했다." ‘세 곳’을 ‘여섯 곳’으로 바꿔도 될까?**

[30초 체험](https://kodaeung12.github.io/one-line-lab/) · [친구에게 건넬 B모둠](https://kodaeung12.github.io/one-line-lab/case/historical/?group=B) · [GenRank.com 원문](https://www.genrank.com/ko-kr/q/historical-best-general)

![두 모둠으로 나눠 읽는 AI 답변 수업](public/og-historical.png)

같은 질문에 답한 여섯 AI의 기록을 세 장씩 나눴습니다. 처음 받은 세 장으로 한 줄을 쓰고, 나머지 세 장을 펼친 뒤에도 그 문장을 그대로 쓸 수 있을지 살펴보세요. 근거가 뒷받침하는 표현을 고르면 첫 문장과 수정한 문장이 나란히 남습니다.

## 두 사람이 해 보면

1. 한 사람은 첫 화면에서, 다른 사람은 B모둠 링크에서 시작합니다. 보이는 자료만으로 각자의 문장을 완성합니다.
2. 처음 쓴 문장을 서로 읽어 줍니다. 각자 확신한 이유를 이야기한 뒤 **나머지 3장 보기**를 누릅니다.
3. 여섯 장으로 설명할 수 있는 표현과 근거를 고릅니다. 잘못 고른 구절에는 그 부분을 다시 볼 수 있는 힌트가 나옵니다. 이미 맞는 관찰은 유지할 수 있습니다.
4. 교정 결과를 출처와 함께 복사하거나, 반대편 세 장으로 시작하는 링크를 보냅니다. 자유롭게 다시 쓴 문장은 화면을 떠나면 사라집니다.

**교실에서는** 상단 수업 모드에서 A4 학생용 활동지 한 장을 인쇄해 절취선으로 나누세요. 두 모둠이 원래 문장을 쓰고, 자료를 교환하고, 근거를 설명하는 데 10분을 배정했습니다. 발표 화면과 교사용 해설 인쇄를 따로 제공합니다.

## 데이터에서 찾은 네 가지 수업

[GenRank.com](https://www.genrank.com/) 한국 에디션의 2026년 12월 20일 주차, 방법론 7.2를 사용했습니다. 아래 숫자는 그 주의 관측값입니다. 원문 페이지가 갱신되면 최신 결과와 다를 수 있습니다.

| 체험과 원문 | 확인할 수 있는 것 |
| --- | --- |
| [역사](https://kodaeung12.github.io/one-line-lab/case/historical/) · [질문](https://www.genrank.com/ko-kr/q/historical-best-general) | 첫 언급은 세종대왕 3곳, 이순신 3곳입니다. 모둠 이름만 바뀐 경우를 빼면 3장씩 나누는 방법은 10가지입니다. 두 모둠이 각자 같은 이름 3장을 받는 유일한 조합을 의도적으로 골랐습니다. |
| [미술](https://kodaeung12.github.io/one-line-lab/case/art/) · [질문](https://www.genrank.com/ko-kr/q/arts-best-general) | 이번 주 백남준을 먼저 언급한 답변은 5/6입니다. 최근 4주간 순서와 관계없이 이름이 나온 답변은 백남준 17/24, 이우환 24/24입니다. |
| [멸종위기종](https://kodaeung12.github.io/one-line-lab/case/animals/) · [질문](https://www.genrank.com/ko-kr/q/endangered-species-critical-protect-ko) | 서비스 3곳이 인용한 뉴스펭귄 기사 주소는 4개입니다. 같은 매체에서 서로 다른 기사를 인용했습니다. |
| [박물관](https://kodaeung12.github.io/one-line-lab/case/museum/) · [질문](https://www.genrank.com/ko-kr/q/museums-world-ko) | 여섯 답변 모두 루브르 박물관이 먼저 나옵니다. 역사 사례와 달리 10가지로 나눠도 첫 이름이 같습니다. |

첫 언급은 답변에 제시된 순서를 관찰합니다. ‘최고로 평가했다’거나 ‘여섯 서비스가 서로 독립적으로 동의했다’는 뜻으로 해석할 수 없습니다. 4주 언급 비율은 같은 서비스의 `cells_4w`에서 언급 수 합계를 유효 시도 수 합계로 나눕니다. [GenRank 공식 순위](https://www.genrank.com/methodology?hl=ko)에는 별도 방법론이 적용됩니다.

## 실행과 검증

Node.js 22와 npm을 권장합니다. 공개 수업 데이터가 포함되어 있어 키 없이 웹앱을 실행할 수 있습니다.

```sh
npm ci
npm run dev
```

[로컬 웹앱](http://localhost:3000/)에서 시작하세요. 정적 빌드는 `out/`에 생성됩니다.

```sh
npm test
npm run typecheck
npm run build
```

선택 사항인 브라우저 검증은 `playwright-core`와 Chromium이 필요합니다. `OG_CHROME_PATH`로 브라우저 실행 파일을 지정할 수 있습니다. 실행 중인 서버의 마지막 슬래시를 포함한 주소를 넘기세요.

```sh
npm install --no-save playwright-core
node scripts/smoke.cjs http://localhost:3000/
```

네 사례의 A·B 흐름, 오답과 근거 판정, 링크 복사, 수업 단계를 확인하고 `tmp/`에 화면과 인쇄 PDF를 만듭니다. `node scripts/og.cjs`로 사례별 공유 미리보기를 다시 만들 수 있습니다.

## 수집과 게시

- [GenRank API v2](https://www.genrank.com/data/api) 키는 로컬 `.env.local` 또는 GitHub Actions 저장소 비밀값 `GENRANK_API_KEY`에만 설정합니다. 웹앱은 API를 직접 호출하지 않습니다.
- `npm run sync`는 고정 주차를 재현합니다. `npm run sync -- --latest`는 `/runs?language=ko`에서 완료 주차를 확인한 다음 네 질문의 `/questions/{slug}/results`를 읽습니다. 주차, 서비스 구성, 응답 상태와 인용 주소를 검증하고 `data/candidates.json`을 만듭니다.
- [수집 스크립트](scripts/sync-genrank.ts)는 공동 순위의 순서를 임의로 정하지 않습니다. 박물관의 Claude 응답은 해당 주차와 동률 대상 조합이 검토한 원문과 일치할 때만 수동 확인한 순서를 사용합니다.
- [분석 코드](src/lib/detectors.ts)는 첫 언급 분포와 모둠 조합, 4주 언급 비율의 선두 변화, 서로 다른 세 서비스 이상에서 정확히 일치하는 URL을 계산합니다. [수업 코드](src/lib/lessons.ts)는 각 사례의 근거와 표현을 대조합니다. 자유 서술에는 자동 점수를 매기지 않습니다.
- [후보 수집](.github/workflows/candidates.yml)은 매주 월요일 한국 시각 04시 23분에 실행되도록 설정했습니다. 후보 파일은 14일간 Actions에 보관합니다. 변경된 원문과 문장·정답·해설을 함께 검토한 뒤 [게시본](data/lessons.json)을 갱신합니다. 수집 실패 시 기존 수업과 측정일이 그대로 유지됩니다.
- [배포](.github/workflows/pages.yml)는 main 브랜치에 변경 사항이 올라오면 테스트와 정적 빌드 후 GitHub Pages에 게시합니다. 배포 작업에는 GenRank 키를 전달하지 않습니다.

Next.js와 React, TypeScript, Vitest를 사용했습니다. 글꼴은 Pretendard와 Noto Serif KR, 아이콘은 Lucide와 Simple Icons 등을 사용했습니다. 삽화는 이 체험을 위해 AI로 제작했으며 사실 판단에 쓰는 자료는 각 카드와 원문 링크에서 확인할 수 있습니다.
