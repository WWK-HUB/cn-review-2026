import { useEffect } from 'react'
import { questionById } from '../store'
import type { ActiveSession, ChoiceQuestion, ShortQuestion } from '../types'
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  EyeIcon,
  MoonIcon,
  StarIcon,
  SunIcon,
  XIcon,
} from './Icons'
import { RichBlocks, RichText, renderInline } from './RichContent'

interface QuizViewProps {
  session: ActiveSession
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  starredSet: Set<string>
  onToggleStar: (id: string) => void
  onSelectOption: (question: ChoiceQuestion, key: string) => void
  onSubmitChoice: (question: ChoiceQuestion) => void
  onRevealShort: (question: ShortQuestion) => void
  onPrev: () => void
  onNext: () => void
  onFinish: () => void
  onBackHome: () => void
  onUndoRemoveWrong: (id: string) => void
  onZoomImage: (src: string, caption: string) => void
}

const CHAPTER_CN = ['', '第一章', '第二章', '第三章', '第四章', '第五章', '第六章', '第七章']

export function QuizView({
  session,
  theme,
  onToggleTheme,
  starredSet,
  onToggleStar,
  onSelectOption,
  onSubmitChoice,
  onRevealShort,
  onPrev,
  onNext,
  onFinish,
  onBackHome,
  onUndoRemoveWrong,
  onZoomImage,
}: QuizViewProps) {
  const total = session.questionIds.length
  const idx = session.currentIndex
  const qid = session.questionIds[idx]
  const question = questionById.get(qid)
  const record = session.records[qid] ?? { selected: [], submitted: false }
  const isStarred = starredSet.has(qid)
  const isLast = idx === total - 1

  // Scroll card top smoothly when switching questions
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [idx])

  // Keyboard shortcuts for desktop users
  useEffect(() => {
    if (!question) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return

      const k = e.key.toLowerCase()
      if (question.type !== 'short' && !record.submitted) {
        const map: Record<string, string> = {
          a: 'A',
          b: 'B',
          c: 'C',
          d: 'D',
          '1': 'A',
          '2': 'B',
          '3': 'C',
          '4': 'D',
        }
        if (map[k]) {
          e.preventDefault()
          onSelectOption(question, map[k])
          return
        }
      }

      if (k === 'enter' || k === ' ') {
        if (tag === 'BUTTON') return
        e.preventDefault()
        if (!record.submitted) {
          if (question.type === 'short') {
            onRevealShort(question)
          } else if ((record.selected?.length ?? 0) > 0) {
            onSubmitChoice(question)
          }
        } else {
          if (isLast) onFinish()
          else onNext()
        }
        return
      }

      if (e.key === 'ArrowLeft' && idx > 0) {
        e.preventDefault()
        onPrev()
      } else if (e.key === 'ArrowRight' && record.submitted) {
        e.preventDefault()
        if (isLast) onFinish()
        else onNext()
      } else if (k === 's') {
        e.preventDefault()
        onToggleStar(qid)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    question,
    record,
    idx,
    isLast,
    qid,
    onSelectOption,
    onSubmitChoice,
    onRevealShort,
    onPrev,
    onNext,
    onFinish,
    onToggleStar,
  ])

  if (!question) return null

  const progressPct = ((idx + 1) / total) * 100
  const selected = record.selected ?? []

  const typeLabel =
    question.type === 'single'
      ? '单选题'
      : question.type === 'multi'
        ? '多选题'
        : '综合应用题'

  return (
    <div className="page-shell quiz-shell">
      {/* Sticky Minimal Top Bar */}
      <header className="quiz-topbar">
        <div className="quiz-topbar-inner">
          <button type="button" className="back-btn" onClick={onBackHome}>
            <ArrowLeftIcon size={17} />
            <span>首页</span>
          </button>

          <div className="quiz-progress-label" aria-live="polite">
            <strong>{idx + 1}</strong>
            <span> / {total}</span>
          </div>

          <div className="quiz-topbar-right">
            <button
              type="button"
              className={`icon-btn star-btn ${isStarred ? 'starred' : ''}`}
              onClick={() => onToggleStar(qid)}
              aria-label={isStarred ? '取消收藏' : '收藏本题'}
              title={isStarred ? '取消收藏 (S)' : '收藏本题 (S)'}
            >
              <StarIcon size={18} filled={isStarred} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={onToggleTheme}
              aria-label="切换明暗主题"
            >
              {theme === 'light' ? <MoonIcon size={17} /> : <SunIcon size={17} />}
            </button>
          </div>
        </div>
        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </header>

      {/* Main Flashcard */}
      <main className="quiz-main">
        <article key={qid} className="quiz-card card-enter">
          {/* Card Metadata */}
          <div className="card-meta">
            <span className="meta-pill meta-chapter">
              {CHAPTER_CN[question.chapter]} · {question.chapterTitle}
            </span>
            <span className={`meta-pill meta-type meta-type-${question.type}`}>
              {typeLabel}
            </span>
            <span className="meta-num">#{question.origNum}</span>
          </div>

          {/* Question Stem */}
          {question.type !== 'short' ? (
            <>
              <div className="question-stem">
                <RichText text={question.stem} />
              </div>

              {question.type === 'multi' && !record.submitted && (
                <p className="multi-hint">本题为多选题，请勾选所有正确选项后提交</p>
              )}

              {/* Options */}
              <div className="options-list" role={question.type === 'multi' ? 'group' : 'radiogroup'}>
                {question.options.map((opt) => {
                  const isPicked = selected.includes(opt.key)
                  const isAns = question.answer.includes(opt.key)

                  let stateClass = ''
                  if (record.submitted) {
                    if (isAns) stateClass = 'opt-correct'
                    else if (isPicked && !isAns) stateClass = 'opt-wrong'
                    else stateClass = 'opt-dim'
                  } else if (isPicked) {
                    stateClass = 'opt-selected'
                  }

                  return (
                    <button
                      key={opt.key}
                      type="button"
                      className={`option-btn ${stateClass}`}
                      disabled={record.submitted}
                      onClick={() => onSelectOption(question, opt.key)}
                      aria-pressed={isPicked}
                    >
                      <span className="option-badge">
                        {record.submitted && isAns ? (
                          <CheckIcon size={14} />
                        ) : record.submitted && isPicked && !isAns ? (
                          <XIcon size={14} />
                        ) : (
                          opt.key
                        )}
                      </span>
                      <span className="option-text">{renderInline(opt.text)}</span>
                    </button>
                  )
                })}
              </div>

              {/* Result Banner & Explanation after Submit */}
              {record.submitted && (
                <div className="reveal-area reveal-enter">
                  <div className={`result-banner ${record.isCorrect ? 'is-correct' : 'is-wrong'}`}>
                    <div className="result-main">
                      <span className="result-icon">
                        {record.isCorrect ? <CheckIcon size={16} /> : <XIcon size={16} />}
                      </span>
                      <span className="result-title">
                        {record.isCorrect ? '回答正确' : '回答有误'}
                      </span>
                      <span className="result-ans">
                        正确答案：<strong>{question.answer.join('')}</strong>
                      </span>
                    </div>
                    {!record.isCorrect && (
                      <span className="result-note">已自动加入错题本</span>
                    )}
                    {record.isCorrect && record.removedFromWrong && (
                      <span className="result-note">
                        已移出错题本{' '}
                        <button
                          type="button"
                          className="inline-link"
                          onClick={() => onUndoRemoveWrong(qid)}
                        >
                          撤销
                        </button>
                      </span>
                    )}
                  </div>

                  <section className="explanation-box">
                    <h3 className="section-tag tag-explain">解析</h3>
                    <RichText text={question.explanation} />
                  </section>
                </div>
              )}
            </>
          ) : (
            /* Short / Comprehensive Flashcard Mode */
            <>
              <div className="question-stem short-stem">
                <RichBlocks blocks={question.stemBlocks} onZoomImage={onZoomImage} />
              </div>

              {!record.submitted ? (
                <div className="flashcard-prompt">
                  <p>在心里梳理作答要点或草稿推导，准备好后点击下方按钮揭晓参考答案与解析。</p>
                </div>
              ) : (
                <div className="reveal-area reveal-enter">
                  <section className="answer-box">
                    <h3 className="section-tag tag-answer">参考答案</h3>
                    <RichBlocks blocks={question.answerBlocks} onZoomImage={onZoomImage} />
                  </section>

                  {question.explanationBlocks.length > 0 && (
                    <section className="explanation-box">
                      <h3 className="section-tag tag-explain">解析与考点</h3>
                      <RichBlocks
                        blocks={question.explanationBlocks}
                        onZoomImage={onZoomImage}
                      />
                    </section>
                  )}
                </div>
              )}
            </>
          )}
        </article>

        <p className="kbd-hints" aria-hidden="true">
          快捷键：<code>A–D</code> / <code>1–4</code> 选选项 · <code>Enter</code> / <code>Space</code> 提交或下一题 · <code>S</code> 收藏
        </p>
      </main>

      {/* Mobile-First Sticky Bottom Action Bar */}
      <footer className="quiz-action-bar">
        <div className="quiz-action-inner">
          <button
            type="button"
            className="btn btn-secondary nav-prev-btn"
            disabled={idx === 0}
            onClick={onPrev}
          >
            <ArrowLeftIcon size={16} />
            <span>上一题</span>
          </button>

          {!record.submitted ? (
            question.type === 'short' ? (
              <button
                type="button"
                className="btn btn-primary action-main-btn"
                onClick={() => onRevealShort(question)}
              >
                <EyeIcon size={17} />
                <span>显示答案与解析</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary action-main-btn"
                disabled={selected.length === 0}
                onClick={() => onSubmitChoice(question)}
              >
                <CheckIcon size={17} />
                <span>
                  {selected.length > 0
                    ? `提交答案（已选 ${[...selected].sort().join('')}）`
                    : '请先选择答案'}
                </span>
              </button>
            )
          ) : (
            <button
              type="button"
              className="btn btn-primary action-main-btn"
              onClick={isLast ? onFinish : onNext}
            >
              <span>{isLast ? '查看本轮总结' : '下一题'}</span>
              <ArrowRightIcon size={17} />
            </button>
          )}
        </div>
      </footer>
    </div>
  )
}
