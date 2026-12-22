'use client';

import { ArrowLeft, ArrowRight, BookOpen, Printer, Scissors, X } from 'lucide-react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { rate, type Lesson } from '../lib/lessons';
import styles from './classroom.module.css';

export type Teaching = Pick<
  Lesson,
  | 'id'
  | 'title'
  | 'question'
  | 'week'
  | 'url'
  | 'groups'
  | 'statement'
  | 'corrected'
  | 'reason'
  | 'insight'
  | 'note'
  | 'data'
  | 'citations'
>;

const steps = ['A 모둠', 'B 모둠', '전체 공개', '교사용 해설'];
const timings = [
  {
    time: '0~2분',
    title: '자료 나누기',
    action: '활동지를 잘라 A·B 모둠에 나누고 자기 쪽 자료만 읽게 합니다.',
  },
  {
    time: '2~4분',
    title: '처음 한 줄 쓰기',
    action: '내가 본 자료에서 확인한 사실을 한 줄로 쓰게 합니다.',
  },
  {
    time: '4~7분',
    title: '자료 바꿔 읽기',
    action: '상대 모둠 자료를 받아 여섯 답변에서 근거를 찾아 표시하게 합니다.',
  },
  {
    time: '7~10분',
    title: '다시 쓰고 근거 설명하기',
    action: '고치거나 유지한 말에 밑줄을 긋고 어떤 자료를 봤는지 짝에게 설명하게 합니다.',
  },
];

function evidenceGuide(lesson: Teaching) {
  if (lesson.id === 'art') {
    return {
      label: '이번 주 첫 언급',
      exchange: '여섯 답변의 첫 언급과 두 작가의 4주 전체 언급을 비교하세요.',
      check:
        '이번 주 여섯 답변의 첫 이름을 세고, 최근 4주 동안은 순서에 관계없이 각 이름이 나온 답변 수를 비교했는지 확인하세요.',
    };
  }
  if (lesson.id === 'animals') {
    const services = new Set(lesson.citations.map(({ model }) => model)).size;
    const articles = new Set(lesson.citations.map(({ url }) => url)).size;
    return {
      label: '이번 주 첫 언급과 뉴스펭귄 기사 번호',
      exchange: '인용한 서비스 수와 서로 다른 기사 번호 수를 각각 세어 보세요.',
      check: `뉴스펭귄을 인용한 서비스 ${services}곳과 서로 다른 기사 ${articles}건을 구분했는지 확인하세요. 전체 주소를 열어 기사 번호도 대조할 수 있습니다.`,
    };
  }
  if (lesson.id === 'museum') {
    return {
      label: '이번 주 첫 언급',
      exchange: '루브르 박물관을 먼저 언급한 곳이 몇 곳인지 세어 보세요.',
      check:
        '여섯 답변의 첫 언급이 모두 같은지 확인하세요. 조사한 범위와 관찰 사실을 정확히 쓴 문장은 유지해도 됩니다.',
    };
  }
  return {
    label: '이번 주 첫 언급',
    exchange: '두 모둠을 합쳐 각 인물이 몇 번씩 먼저 나왔는지 세어 보세요.',
    check:
      '내가 본 세 곳과 전체 여섯 곳을 구분하고, 가장 먼저 언급했다는 관찰을 선정했다는 판단으로 확대했는지 확인하세요.',
  };
}

function EvidenceCards({
  lesson,
  index,
  print = false,
}: {
  lesson: Teaching;
  index: number;
  print?: boolean;
}) {
  return (
    <dl className={print ? styles.printCards : styles.cards}>
      {lesson.groups[index].map(({ model, first }) => (
        <div className={print ? undefined : styles.card} key={model}>
          <dt>{model}</dt>
          <dd>{first}</dd>
          {lesson.id === 'animals' && <ArticleNumbers lesson={lesson} model={model} />}
        </div>
      ))}
    </dl>
  );
}

function ArticleNumbers({ lesson, model }: { lesson: Teaching; model: string }) {
  const articles = [
    ...new Set(
      lesson.citations.filter((citation) => citation.model === model).map(({ url }) => url),
    ),
  ];
  return (
    <dd className={styles.citationIds}>
      <span>뉴스펭귄</span>
      {articles.length ? (
        articles.map((url) => (
          <a key={url} href={url} target="_blank" rel="noreferrer">
            {new URL(url).searchParams.get('idxno') ?? '기사'}
          </a>
        ))
      ) : (
        <span>없음</span>
      )}
    </dd>
  );
}

function FourWeekEvidence({ lesson, index }: { lesson: Teaching; index?: number }) {
  if (lesson.id !== 'art') return null;
  const artists = [...new Set(lesson.groups.flat().map(({ first }) => first))];
  // Put one artist on each half of the handout so students combine the two figures after exchanging.
  const names = index === undefined ? artists : artists.slice(index, index + 1);
  return (
    <div className={styles.fourWeek}>
      <p className={styles.label}>
        {index === undefined ? '' : '교환 후 확인 · '}최근 4주 전체 언급
      </p>
      <p>
        {names.map((name) => (
          <strong key={name}>
            {name} {rate(lesson.data, name)}
          </strong>
        ))}
      </p>
      <p>이름이 나온 답변 수 / 전체 유효 답변 수</p>
    </div>
  );
}

function Evidence({ lesson, index }: { lesson: Teaching; index: number }) {
  return (
    <section className={styles.group} aria-label={steps[index]}>
      <h3>{steps[index]}</h3>
      <EvidenceCards lesson={lesson} index={index} />
    </section>
  );
}

function Schedule() {
  return (
    <ol className={styles.schedule}>
      {timings.map(({ time, title, action }) => (
        <li key={time}>
          <span>{time}</span>
          <div>
            <strong>{title}</strong>
            <p>{action}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Explanation({ lesson }: { lesson: Teaching }) {
  return (
    <div className={styles.explanation}>
      <div className={styles.answer}>
        <p className={styles.label}>확인할 문장</p>
        <p>{lesson.statement}</p>
        <p className={styles.label}>근거를 반영한 문장</p>
        <p>
          <strong>{lesson.corrected}</strong>
        </p>
      </div>
      <dl className={styles.notes}>
        <div>
          <dt>수정하거나 유지하는 이유</dt>
          <dd>{lesson.reason}</dd>
        </div>
        <div>
          <dt>함께 살펴볼 자료</dt>
          <dd>{lesson.insight}</dd>
        </div>
        <div>
          <dt>교사가 확인할 점</dt>
          <dd>{evidenceGuide(lesson).check}</dd>
        </div>
      </dl>
    </div>
  );
}

function Source({ lesson }: { lesson: Teaching }) {
  return (
    <p className={styles.source}>
      <a href={lesson.url} target="_blank" rel="noreferrer">
        출처 GenRank.com
      </a>{' '}
      · 한국 {lesson.week}
    </p>
  );
}

function PrintPages({
  lesson,
  pages,
}: {
  lesson: Teaching;
  pages: RefObject<HTMLDivElement | null>;
}) {
  const guide = evidenceGuide(lesson);
  return (
    <div className={styles.print} ref={pages}>
      <section className={styles.worksheet} aria-label="학생용 활동지">
        {lesson.groups.slice(0, 2).map((_, index) => (
          <section key={index} className={styles.handout}>
            {index === 1 && (
              <p className={styles.cut}>
                <Scissors size={14} aria-hidden="true" /> 자르는 선
              </p>
            )}
            <p className={styles.label}>한 줄만 고쳐 봐 · {steps[index]} 활동지</p>
            <h2>{lesson.question}</h2>
            <p>수업에서 먼저 읽을 세 답변입니다. 처음에는 자기 모둠 자료만 보세요.</p>
            <p className={styles.label}>{guide.label}</p>
            <EvidenceCards lesson={lesson} index={index} print />
            <div className={styles.writing}>
              <strong>처음</strong>　이 세 장으로 확인한 사실을 한 줄로 쓰세요.
            </div>
            <FourWeekEvidence lesson={lesson} index={index} />
            <div className={styles.writing}>
              <strong>교환 후</strong>　{guide.exchange} 아래 문장을 검토하고 고치거나 유지한 말을
              표시하세요.
              <p className={styles.printStatement}>“{lesson.statement}”</p>
            </div>
            <div className={styles.writing}>
              <strong>근거</strong>　어떤 자료를 보고 표현을 고치거나 유지했나요?
            </div>
            <Source lesson={lesson} />
          </section>
        ))}
      </section>
      <section className={styles.teacher} aria-label="교사용 해설">
        <p className={styles.label}>한 줄만 고쳐 봐 · 교사용 해설</p>
        <h2>{lesson.question}</h2>
        <h3>10분 수업 진행</h3>
        <Schedule />
        <h3>문장과 근거</h3>
        <Explanation lesson={lesson} />
        <p>{lesson.note}</p>
        <Source lesson={lesson} />
      </section>
    </div>
  );
}

export default function Classroom({ lesson, onClose }: { lesson: Teaching; onClose: () => void }) {
  const guide = evidenceGuide(lesson);
  const dialog = useRef<HTMLDialogElement>(null);
  const pages = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [mounted, setMounted] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const element = dialog.current;
    function resetPrintSelection() {
      pages.current?.removeAttribute('data-selection');
    }
    if (element && !element.open) element.showModal();
    setMounted(true);
    window.addEventListener('afterprint', resetPrintSelection);
    return () => {
      window.removeEventListener('afterprint', resetPrintSelection);
      if (element?.open) element.close();
    };
  }, []);

  function changeStep(next: number) {
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  }

  function printPages(selection: 'worksheet' | 'teacher') {
    if (!pages.current) return;
    pages.current.dataset.selection = selection;
    window.print();
  }

  return (
    <>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="classroom-title"
        onCancel={(event) => {
          event.preventDefault();
          onClose();
        }}
      >
        <div className={styles.screen}>
          <header className={styles.bar}>
            <div className={styles.mode}>
              <BookOpen size={19} aria-hidden="true" /> 수업 모드
            </div>
            <div className={styles.tools}>
              <button type="button" onClick={() => printPages('worksheet')}>
                <Printer size={16} aria-hidden="true" /> 학생용 활동지
              </button>
              <button type="button" onClick={() => printPages('teacher')}>
                <Printer size={16} aria-hidden="true" /> 교사용 해설 인쇄
              </button>
              <button type="button" aria-label="수업 모드 닫기" onClick={onClose}>
                <X size={21} aria-hidden="true" />
              </button>
            </div>
          </header>
          <div className={styles.body}>
            <p className={styles.label}>{lesson.title}</p>
            <h2 id="classroom-title" className={styles.title}>
              {lesson.question}
            </h2>
            <nav aria-label="수업 단계" className={styles.steps}>
              {steps.map((name, index) => (
                <button
                  key={name}
                  type="button"
                  aria-current={step === index ? 'step' : undefined}
                  onClick={() => changeStep(index)}
                >
                  {name}
                </button>
              ))}
            </nav>
            <div className={styles.stage}>
              <h3 className={styles.stageTitle} ref={heading} tabIndex={-1}>
                {
                  [
                    '내 자료로 한 줄 쓰기',
                    '내 자료로 한 줄 쓰기',
                    '두 모둠의 자료를 합쳐 보기',
                    '근거를 들어 고치거나 유지하기',
                  ][step]
                }
              </h3>
              {step < 2 && (
                <>
                  <p>
                    수업용으로 나눈 세 답변입니다. 이 자료에서 확인한 사실을 활동지에 한 줄 써
                    보세요.
                  </p>
                  <p className={styles.label}>{guide.label}</p>
                  <Evidence lesson={lesson} index={step} />
                </>
              )}
              {step === 2 && (
                <>
                  <p className={styles.label}>{guide.label}</p>
                  <div className={styles.groupGrid}>
                    {lesson.groups.slice(0, 2).map((_, index) => (
                      <Evidence key={index} lesson={lesson} index={index} />
                    ))}
                  </div>
                  <FourWeekEvidence lesson={lesson} />
                  <p className={styles.prompt}>
                    <strong>{lesson.statement}</strong>
                    <br />
                    {guide.exchange} 어떤 근거로 문장을 고치거나 유지할 수 있나요?
                  </p>
                </>
              )}
              {step === 3 && (
                <>
                  <Explanation lesson={lesson} />
                  <p>{lesson.note}</p>
                </>
              )}
            </div>
            <div className={styles.controls}>
              <button type="button" disabled={step === 0} onClick={() => changeStep(step - 1)}>
                <ArrowLeft size={18} aria-hidden="true" /> 이전 단계
              </button>
              {step < steps.length - 1 && (
                <button type="button" onClick={() => changeStep(step + 1)}>
                  {steps[step + 1]} 보기 <ArrowRight size={18} aria-hidden="true" />
                </button>
              )}
            </div>
            <details
              className={styles.guide}
              open={step === 3 ? true : undefined}
              key={step === 3 ? 'explanation' : 'presentation'}
            >
              <summary>10분 수업 진행</summary>
              <Schedule />
              <p className={styles.printTip}>인쇄 화면에서 프린터를 선택하거나 PDF로 저장하세요.</p>
            </details>
            <Source lesson={lesson} />
          </div>
        </div>
      </dialog>
      {mounted && createPortal(<PrintPages lesson={lesson} pages={pages} />, document.body)}
    </>
  );
}
