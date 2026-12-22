'use client';
import { useState, useEffect, useRef, type ReactNode } from 'react';
import {
  BookOpen,
  Presentation,
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  CircleHelp,
  PencilLine,
  ChevronDown,
  X,
  Check,
  Users,
  Link2,
  RotateCcw,
  Layers,
  CheckCircle2,
  Plus,
  ExternalLink,
  ChevronRight,
  Lightbulb,
  Copy,
} from 'lucide-react';
import {
  ids,
  parseId,
  titles,
  highlights,
  makeLesson,
  artIndex,
  groupText,
  getDraft,
  correction,
  check,
  countBy,
  rate,
  type Id,
  type Answer,
  type Group,
  type Lesson,
} from '@/lib/lessons';
import { sitePath } from '@/lib/site';
import Classroom from './classroom';
import { Illustration, Model } from './brand';

const urlFor = (id: Id) => sitePath(`/case/${id}/`);
type Dialog = 'cases' | 'help' | 'teacher' | 'sources' | Answer | null;
function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const el = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = el.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={el}
      className="sheet"
      onCancel={close}
      onClick={(e) => {
        if (e.target === el.current) close();
      }}
      aria-label={title}
    >
      <div className="sheetContent">
        <div className="sheetHead">
          <h2>{title}</h2>
          <button className="icon" aria-label="닫기" onClick={close}>
            <X size={22} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function Question({ lesson: l }: { lesson: Lesson }) {
  const focus = highlights[l.id];
  const [before, after] = l.question.split(focus);
  return (
    <h1>
      {before}
      <span className="ink">
        {focus}
        <svg viewBox="0 0 280 14" preserveAspectRatio="none" aria-hidden>
          <path
            d="M3 11 Q113 -1 274 7 Q147 5 59 12"
            stroke="currentColor"
            fill="none"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {after}
    </h1>
  );
}
function Slot({
  value,
  options,
  onPick,
  label,
  invalid = false,
}: {
  value: number;
  options: string[];
  onPick: (i: number) => void;
  label: string;
  invalid?: boolean;
}) {
  if (options.length === 1) return <span>{options[0]}</span>;
  return (
    <label className={'slot' + (invalid ? ' wrong' : '')}>
      <span aria-hidden>{options[value] ?? '고르기'}</span>
      <ChevronDown size={17} strokeWidth={2.5} />
      <select aria-label={label} onChange={(e) => onPick(Number(e.target.value))} value={value}>
        {value === -1 && (
          <option value={-1} disabled>
            표현을 고르세요
          </option>
        )}
        {options.map((s, i) => (
          <option key={s} value={i}>
            {s}
          </option>
        ))}
      </select>
    </label>
  );
}
function Proof({ l }: { l: Lesson }) {
  if (l.id === 'animals')
    return (
      <div className="citations">
        {l.citations.map(({ model, url }) => (
          <a key={url} href={url} rel="noreferrer" target="_blank">
            {model} · 기사 {new URL(url).searchParams.get('idxno')} <ArrowUpRight size={13} />
          </a>
        ))}
      </div>
    );
  if (l.id === 'art' || l.id === 'historical')
    return (
      <div className="compareRates">
        {(l.id === 'art' ? ['백남준', '이우환'] : ['세종대왕', '이순신']).map((name) => (
          <span key={name}>
            <b>{name}</b> {l.stats.counts[name]}/6 첫 언급 · {rate(l.data, name)} 4주 전체 언급
          </span>
        ))}
      </div>
    );
  return <p>{l.note}</p>;
}

export default function Lab({ initialId }: { initialId: Id }) {
  const [which, setWhich] = useState<{ id: Id; group: Group; ready: boolean }>({
    id: initialId,
    group: 'A',
    ready: false,
  });
  useEffect(() => {
    const search = new URLSearchParams(location.search);
    setWhich({
      ready: true,
      id: parseId(search.get('case')) || initialId,
      group: search.get('group') === 'B' ? 'B' : 'A',
    });
  }, [initialId]);
  useEffect(() => {
    if (which.ready) document.documentElement.removeAttribute('data-pending-sample');
  }, [which]);
  return <Experience key={which.id + which.group} id={which.id} group={which.group} />;
}

function Experience({ id, group }: { id: Id; group: Group }) {
  const l = makeLesson(id);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [step, setStep] = useState(0);
  const [scope, setScope] = useState(0);
  const [verb, setVerb] = useState(0);
  const form = correction(l, group);
  const [values, setValues] = useState(form.parts.map(() => 0));
  const [evidence, setEvidence] = useState(-1);
  const [attempt, setAttempt] = useState(false);
  const [notice, setNotice] = useState('');
  const [fallback, setFallback] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [disclosure, setDisclosure] = useState(false);
  const [note, setNote] = useState('');
  const panel = useRef<HTMLElement>(null);
  const groupIdx = group === 'A' ? 0 : 1,
    shown = l.groups[groupIdx],
    rest = l.groups[1 - groupIdx];
  const group2 = group === 'A' ? 'B' : 'A';
  const choices = groupText(l, group);
  const initial = getDraft(l, group, scope, verb);
  const preserved = verb === 0 && (scope === 0 || id === 'museum');
  const next = ids[(ids.indexOf(id) + 1) % ids.length];
  const result = check(l, group, values, evidence);
  const final = [form.start, ...form.parts.map((opts, i) => opts[values[i]])].join(' ') + '.';
  const friendURL = () => location.origin + urlFor(id) + '?group=' + group2;
  function changeStep(n: number) {
    setStep(n);
    setNotice('');
    setFallback('');
    setAttempt(false);
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'instant' });
      panel.current?.focus({ preventScroll: true });
    });
  }
  function restart() {
    setScope(0);
    setVerb(0);
    setValues(form.parts.map(() => 0));
    setEvidence(-1);
    setExpanded(false);
    setDisclosure(false);
    setNote('');
    changeStep(0);
  }
  function advance() {
    if (step === 0) {
      const start = form.parts.map((choices): number => (choices.length === 1 ? 0 : -1));
      setValues(start);
      setEvidence(-1);
    }
    if (step === 2 && result.wrong !== -1) {
      setAttempt(true);
      return;
    }
    changeStep(step + 1);
  }
  async function copy(friend: boolean) {
    const value = friend
      ? friendURL()
      : final +
        '\n' +
        l.week +
        ' · 출처 GenRank.com ' +
        l.url +
        '\n' +
        location.origin +
        urlFor(id);
    try {
      await navigator.clipboard.writeText(value);
      setFallback('');
      setNotice(
        friend
          ? group2 + '모둠 링크를 복사했어요. 친구에게 보내 보세요.'
          : '고친 문장과 출처를 복사했어요.',
      );
    } catch {
      setNotice('아래 내용을 선택해 복사해 주세요.');
      setFallback(value);
    }
  }
  function card(a: Answer, i: number, compact = false) {
    const articleIds =
      id === 'animals'
        ? l.citations
            .filter((item) => item.model === a.model)
            .map((item) => new URL(item.url).searchParams.get('idxno'))
        : [];
    const sourceInfo =
      id === 'animals'
        ? '뉴스펭귄 ' +
          (articleIds.length ? (compact ? articleIds.join(' · ') : '인용') : '인용 없음')
        : '';
    return (
      <button
        key={a.model}
        onClick={() => setDialog(a)}
        className={'evidenceCard' + (compact ? ' smallCard' : '')}
        aria-label={[a.model, a.first, sourceInfo, '답변 정보'].filter(Boolean).join(' · ')}
      >
        <span className="cardBar">
          <Model name={a.model} />
          <span className="inspect">
            <ArrowUpRight size={17} />
          </span>
        </span>
        <Illustration index={artIndex(id, a, i)} historical={id === 'historical'} />
        <span className={'answerName' + (a.first.length > 9 ? ' long' : '')}>{a.first}</span>
        {sourceInfo && <span className="sourceTag">{sourceInfo}</span>}
      </button>
    );
  }
  const close = () => setDialog(null);
  const footer = (
    <div className="sourceRow">
      <a href={l.url} target="_blank" rel="noreferrer">
        출처 <b>GenRank.com</b> <ArrowUpRight size={14} />
      </a>
      <i />
      {l.week} 측정{' '}
      <button onClick={() => setDialog('sources')}>
        자료 설명 <CircleHelp size={14} />
      </button>
    </div>
  );
  return (
    <>
      <header className="bar">
        <div className="topbar">
          <a href={sitePath('/')} className="brand">
            <img src={sitePath('/pencil.svg')} width={36} height={36} alt="" />한 줄만 고쳐 봐
          </a>
          <nav aria-label="도구">
            <button onClick={() => setDialog('cases')}>
              <BookOpen />
              사례 모음
            </button>
            <button className="help" aria-label="이용 방법" onClick={() => setDialog('help')}>
              <CircleHelp />
              <span>이용 방법</span>
            </button>
            <button className="classBtn" onClick={() => setDialog('teacher')}>
              <Presentation />
              수업 모드
            </button>
          </nav>
        </div>
      </header>
      <main
        data-group={group}
        data-case={id}
        ref={panel}
        className={'shell stage' + step}
        tabIndex={-1}
      >
        <ol className="steps" aria-label="체험 진행 단계">
          {['첫 판단', '전체 공개', '한 줄 교정'].map((s, i) => (
            <li
              key={s}
              aria-current={step === i ? 'step' : undefined}
              className={i < step ? 'past' : i === step ? 'now' : ''}
            >
              <span>{i < step ? <Check size={15} strokeWidth={3} /> : i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
        {step === 0 && (
          <>
            <div className="intro">
              <Question lesson={l} />
              <p>
                AI 6곳 중 <strong>세 곳의 답변</strong>을 먼저 골랐어요.{' '}
                {id === 'animals'
                  ? '뉴스펭귄을 인용했는지 살펴보세요.'
                  : `각 답변에서 처음 나온 ${l.subject}${id === 'art' ? '를' : '을'} 살펴보세요.`}
              </p>
            </div>
            <div className="cards">{shown.map((a, i) => card(a, i))}</div>
            <div className="writingPad">
              <div className="padBody">
                <div className="padTitle">
                  <PencilLine size={20} />
                  <h2>첫 문장을 완성해 보세요</h2>
                </div>
                <div className="sentence">
                  <Slot value={scope} options={choices[0]} label="답변 범위" onPick={setScope} />
                  <span>{choices[1][0]}</span>
                  <Slot options={choices[2]} value={verb} label="판단 표현" onPick={setVerb} />
                  <span className="period">.</span>
                </div>
              </div>
              <button className="primary" onClick={advance}>
                나머지 3장 보기 <ArrowRight size={21} />
              </button>
            </div>
            <div className="bottomline">
              {footer}
              <div className="moreLinks">
                <button className="ghost phoneHelp" onClick={() => setDialog('help')}>
                  <CircleHelp size={16} />
                  이용 방법
                </button>
                <button className="ghost" onClick={() => setDialog('cases')}>
                  <Layers size={16} />
                  다른 사례 풀기
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </>
        )}
        {step === 1 && (
          <>
            <div className="intro">
              <h1>여섯 장을 모두 펼쳐 보니</h1>
              <p>{l.fact}</p>
            </div>
            <div className="split">
              {[shown, rest].map((arr, n) => (
                <div className={'set set' + n} key={n}>
                  <div className="setname">
                    <span>{n === 0 ? group : group2} 모둠</span>
                    {n === 0 ? '내가 본 세 장' : '새로 공개된 세 장'}
                  </div>
                  <div className="three">{arr.map((a, i) => card(a, i, true))}</div>
                </div>
              ))}
            </div>
            <div className="discovery">
              <div>
                <Lightbulb size={20} />
                <b>
                  {id === 'historical'
                    ? l.stats.totalSplits + '가지 중 단 ' + l.stats.unanimousSplits + '가지'
                    : l.finding}
                </b>
              </div>
              <p>
                {id === 'historical'
                  ? '한쪽은 세종대왕만, 다른 쪽은 이순신만 받도록 세 장씩 골랐어요. 나머지 아홉 조합에서는 양쪽 모두 2 대 1로 나뉘어요.'
                  : l.insight}
              </p>
              {id === 'historical' ? (
                <button
                  className="textBtn"
                  aria-expanded={expanded}
                  onClick={() => setExpanded(!expanded)}
                >
                  {expanded ? '조합 닫기' : '10가지 조합 보기'}
                  <ChevronDown size={15} />
                </button>
              ) : (
                <Proof l={l} />
              )}
              {id === 'historical' && expanded && <Combinations answers={[...shown, ...rest]} />}
            </div>
            <div className="writingPad">
              <div className="padBody">
                <div className="padTitle">
                  <PencilLine size={18} />
                  내가 처음 쓴 문장
                </div>
                <p className="lineText">{initial}</p>
              </div>
              <button className="primary" onClick={advance}>
                한 줄 고치기 <ArrowRight size={20} />
              </button>
            </div>
            <div className="bottomline">
              <button className="ghost" onClick={() => changeStep(0)}>
                <ArrowLeft size={16} />
                이전으로
              </button>
              {footer}
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <div className="intro">
              <h1>증거에 맞게 한 줄을 고쳐 보세요</h1>
              <p>
                {preserved
                  ? '첫 문장은 근거가 있어요. 이제 빈칸을 채우고 근거를 고르세요.'
                  : '빈칸을 채워 문장을 고치고, 그 문장을 뒷받침하는 근거를 고르세요.'}
              </p>
            </div>
            <div className="notebook">
              <div className="sheetLine">
                <small>첫 문장</small>
                <p>{initial}</p>
              </div>
              <div className="proof">
                <strong>
                  <BookOpen size={18} />
                  다시 보는 자료
                </strong>
                <p>{l.insight}</p>
                <Proof l={l} />
              </div>
              <div className="padTitle">
                <PencilLine size={20} />
                전체 자료로 고친 문장
              </div>
              <div className="sentence">
                {form.start}
                {form.parts.map((options, i) => (
                  <Slot
                    key={i}
                    options={options}
                    label={'교정 구절 ' + (i + 1)}
                    value={values[i]}
                    invalid={attempt && result.wrong === i}
                    onPick={(v) => {
                      setValues((old) => old.map((x, j) => (i === j ? v : x)));
                      setAttempt(false);
                    }}
                  />
                ))}
                <span className="period">.</span>
              </div>
              <h3>어떤 근거를 사용했나요?</h3>
              <div className="reasons">
                {l.evidence.map((item, i) => (
                  <button
                    key={item}
                    aria-pressed={evidence === i}
                    onClick={() => {
                      setEvidence(i);
                      setAttempt(false);
                    }}
                  >
                    <span>{evidence === i && <Check size={13} strokeWidth={3} />}</span>
                    {item}
                  </button>
                ))}
              </div>
              {attempt && (
                <p className="error" role="alert">
                  {result.hint}
                </p>
              )}
              <div className="cta">
                <button className="ghost" onClick={() => changeStep(1)}>
                  <ArrowLeft size={16} />
                  자료 다시 보기
                </button>
                <button className="primary" onClick={advance}>
                  교정 확인하기 <Check size={20} />
                </button>
              </div>
            </div>
            {footer}
          </>
        )}
        {step === 3 && (
          <>
            <div className="intro">
              <h1>한 줄 교정 완료!</h1>
              <p>
                {preserved
                  ? '처음 관찰한 사실은 그대로 두고, 여섯 장에서 확인한 내용을 덧붙였어요.'
                  : '어떤 증거가 문장을 바꾸었는지 비교해 보세요.'}
              </p>
            </div>
            <div className="notebook done">
              <div className="sheetLine">
                <small>처음 쓴 문장</small>
                <p>{preserved ? initial : <Diff a={initial} b={final} />}</p>
              </div>
              <div className="sheetLine corrected">
                <small>
                  <CheckCircle2 size={18} />{' '}
                  {preserved ? '여섯 장에서 확인한 사실' : '근거를 반영한 문장'}
                </small>
                <p>
                  <Diff a={final} b={initial} add />
                </p>
              </div>
              <p className="reason">{l.reason}</p>
              <button className="textBtn" onClick={() => setDisclosure(!disclosure)}>
                <Plus size={16} />내 말로 다시 쓰기
              </button>
              {disclosure && (
                <div className="note">
                  <textarea
                    value={note}
                    placeholder="다르게 표현해 본다면…"
                    aria-label="자유롭게 다시 쓰기"
                    onChange={(e) => setNote(e.target.value)}
                    maxLength={450}
                  />
                  <p>자유 문장은 자동 채점하거나 공유하지 않아요. 화면을 떠나면 사라져요.</p>
                </div>
              )}
              <div className="share">
                <button onClick={() => copy(true)}>
                  <Users size={18} />
                  친구에게 {group2}모둠 3장 보내기 <Link2 size={16} />
                </button>
                <button onClick={() => copy(false)}>
                  <Copy size={17} />
                  교정 결과 복사
                </button>
              </div>
              {notice && (
                <p className="notice" role="status">
                  {notice}
                </p>
              )}
              {fallback && (
                <textarea
                  readOnly
                  aria-label="직접 복사할 내용"
                  onFocus={(e) => e.target.select()}
                  value={fallback}
                />
              )}
              <div className="cta">
                <button className="ghost" onClick={restart}>
                  <RotateCcw size={16} />
                  다시 풀기
                </button>
                <a className="primary" href={urlFor(next)}>
                  다음 사례 <ArrowRight size={20} />
                </a>
              </div>
            </div>
            {footer}
          </>
        )}
      </main>
      {dialog === 'cases' && (
        <Modal title="사례 모음" close={close}>
          <div className="library">
            {ids.map((k, i) => {
              const c = makeLesson(k);
              return (
                <a key={k} href={urlFor(k)}>
                  <Illustration historical={k === 'historical'} index={[0, 0, 3, 6][i]} />
                  <div>
                    <small>
                      0{i + 1} · {titles[k]} {id === k ? ' · 현재 사례' : ''}
                    </small>
                    <b>{c.question}</b>
                  </div>
                  <ChevronRight size={19} />
                </a>
              );
            })}
          </div>
        </Modal>
      )}
      {dialog === 'help' && (
        <Modal title="한 줄만 고쳐 봐" close={close}>
          <div className="manual">
            <p>같은 질문에 답한 AI 여섯 곳. 답변 중 절반만 보고 어디까지 말할 수 있을까요?</p>
            <h3>01　세 장으로 첫 판단</h3>
            <p>밑줄을 눌러 표현을 골라 보세요. 세 장은 수업을 위해 의도적으로 고른 자료예요.</p>
            <h3>02　나머지 세 장 공개</h3>
            <p>
              새 증거가 처음 판단을 바꾸는지 살펴보세요. 카드를 누르면 각 서비스의 응답 정보를
              확인할 수 있어요.
            </p>
            <h3>03　한 줄 교정</h3>
            <p>근거까지 맞으면 고친 문장을 복사하거나 친구에게 반대편 자료를 보낼 수 있어요.</p>
            <button className="primary" onClick={() => setDialog('teacher')}>
              <Presentation size={19} />
              10분 수업 모드 열기
            </button>
          </div>
        </Modal>
      )}
      {dialog === 'teacher' && <Classroom lesson={l} onClose={close} />}
      {dialog === 'sources' && (
        <Modal title="이 자료는 어떻게 만들었나요?" close={close}>
          <div className="manual">
            <p>
              GenRank.com이 {l.week} 한국에서 수집한 여섯 AI의 답변을 두 모둠으로 나눈 학습
              자료입니다. 삽화는 이해를 돕기 위한 그림입니다.
            </p>
            <h3>첫 언급과 전체 언급</h3>
            <p>
              첫 언급은 각 응답에서 처음 나온 대상이에요. 4주간 전체 언급은 같은 여섯 서비스의 답변
              중 이름이 한 번이라도 나온 횟수입니다. 품질 평가나 인기 투표 결과로 해석할 수 없어요.
            </p>
            {id === 'museum' && <p>{l.note}</p>}
            <h3>데이터 출처</h3>
            <p>GenRank API v2 · 방법론 {l.data.method} · 검토한 주차를 고정해 표시합니다.</p>
            <a className="textBtn" href={l.url} rel="noreferrer" target="_blank">
              GenRank 질문 원문 <ExternalLink size={15} />
            </a>
          </div>
        </Modal>
      )}
      {dialog && typeof dialog === 'object' && (
        <Modal title={dialog.model + '의 답변 정보'} close={close}>
          <div className="manual">
            <p>{l.question}</p>
            <h3>처음 언급한 {l.subject}</h3>
            <p>{dialog.first}</p>
            {!!dialog.other.length && (
              <>
                <h3>함께 나온 이름</h3>
                <p>{dialog.other.join(' · ')}</p>
              </>
            )}
            {!!dialog.urls.length && (
              <>
                <h3>답변에서 인용한 출처</h3>
                <div className="citations">
                  {dialog.urls.map((url, i) => (
                    <a key={url} target="_blank" rel="noreferrer" href={url}>
                      {i + 1}. {new URL(url).hostname.replace(/^www\./, '')}
                      {new URL(url).hostname === 'www.newspenguin.com' &&
                        ' · 기사 ' + new URL(url).searchParams.get('idxno')}{' '}
                      <ArrowUpRight size={13} />
                    </a>
                  ))}
                </div>
              </>
            )}
            <a className="textBtn" href={l.url} rel="noreferrer" target="_blank">
              GenRank.com에서 원문 보기 <ExternalLink size={14} />
            </a>
          </div>
        </Modal>
      )}
    </>
  );
}

function Diff({ a, b, add }: { a: string; b: string; add?: boolean }) {
  const words = b.split(' ');
  return (
    <>
      {a.split(' ').map((word, i) => (
        <span key={i}>
          {i > 0 ? ' ' : ''}
          {words.includes(word) ? word : add ? <ins>{word}</ins> : <del>{word}</del>}
        </span>
      ))}
    </>
  );
}
function Combinations({ answers }: { answers: Answer[] }) {
  const pairs = [];
  for (let i = 1; i < 5; i++)
    for (let j = i + 1; j < 6; j++) {
      const a = [answers[0], answers[i], answers[j]],
        b = answers.filter((item) => !a.includes(item));
      pairs.push([a, b]);
    }
  return (
    <div className="combos">
      <p>두 모둠을 맞바꾼 경우는 한 번만 세었어요. 숫자는 첫 언급 횟수예요.</p>
      {pairs.map((pair, i) => (
        <details key={i}>
          <summary>
            {i === 0 ? '이 수업의 조합' : '조합 ' + (i + 1)}　
            {pair
              .map((g) =>
                countBy(g)
                  .map(([name, n]) => name + ' ' + n)
                  .join(' · '),
              )
              .join(' / ')}
          </summary>
          <p>{pair.map((g) => g.map((a) => a.model).join(', ')).join(' / ')}</p>
        </details>
      ))}
    </div>
  );
}
