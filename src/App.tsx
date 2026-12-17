import { useCallback, useEffect, useMemo, useState } from 'react'
import { HomeView } from './components/HomeView'
import { XIcon } from './components/Icons'
import { QuizView } from './components/QuizView'
import { SummaryView } from './components/SummaryView'
import {
  bank,
  buildShuffledIds,
  filterQuestions,
  isChoiceCorrect,
  loadIdList,
  loadSession,
  loadSetup,
  loadTheme,
  questionById,
  saveIdList,
  saveSession,
  saveSetup,
  saveTheme,
  shuffleArray,
} from './store'
import type { ActiveSession, BatchSize, ChoiceQuestion, ShortQuestion, TypeFilter } from './types'

type Screen = 'home' | 'quiz' | 'summary'

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(loadTheme)
  const initialSetup = useMemo(() => loadSetup(), [])
  const [selectedChapters, setSelectedChapters] = useState<number[]>(initialSetup.chapters)
  const [typeFilter, setTypeFilter] = useState<TypeFilter>(initialSetup.typeFilter)
  const [batchSize, setBatchSize] = useState<BatchSize>(initialSetup.batchSize)

  const [wrongIds, setWrongIds] = useState<string[]>(() => loadIdList('wrong'))
  const [starredIds, setStarredIds] = useState<string[]>(() => loadIdList('starred'))
  const [session, setSession] = useState<ActiveSession | null>(() => loadSession())
  const [screen, setScreen] = useState<Screen>('home')
  const [zoomedImage, setZoomedImage] = useState<{ src: string; caption: string } | null>(null)

  const starredSet = useMemo(() => new Set(starredIds), [starredIds])

  // Sync theme to document root & meta theme-color
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    saveTheme(theme)
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#191613' : '#F5EFE4')
    }
  }, [theme])

  // Persist setup choices
  useEffect(() => {
    saveSetup({ chapters: selectedChapters, typeFilter, batchSize })
  }, [selectedChapters, typeFilter, batchSize])

  // Persist wrong book & starred list
  useEffect(() => {
    saveIdList('wrong', wrongIds)
  }, [wrongIds])

  useEffect(() => {
    saveIdList('starred', starredIds)
  }, [starredIds])

  // Persist active session
  useEffect(() => {
    saveSession(session)
  }, [session])

  // Close image lightbox on Escape
  useEffect(() => {
    if (!zoomedImage) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomedImage(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [zoomedImage])

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }, [])

  const handleToggleChapter = useCallback((num: number) => {
    setSelectedChapters((prev) =>
      prev.includes(num) ? prev.filter((n) => n !== num) : [...prev, num].sort((a, b) => a - b),
    )
  }, [])

  const handleSelectAllChapters = useCallback(() => {
    setSelectedChapters(bank.chapters.map((c) => c.number))
  }, [])

  const handleClearChapters = useCallback(() => {
    setSelectedChapters([])
  }, [])

  const startChapterSession = useCallback(
    (chapters: number[], filter: TypeFilter, size: BatchSize) => {
      const pool = filterQuestions(chapters, filter)
      const ids = buildShuffledIds(pool, size)
      if (ids.length === 0) return

      let scopeTitle = ''
      if (chapters.length === bank.chapters.length) {
        scopeTitle = '全部章节（总复习）'
      } else if (chapters.length === 1) {
        const ch = bank.chapters.find((c) => c.number === chapters[0])
        scopeTitle = ch ? `${ch.label} ${ch.title}` : `第 ${chapters[0]} 章`
      } else {
        scopeTitle = `已选 ${chapters.length} 个章节`
      }
      if (filter === 'choice') scopeTitle += ' · 仅选择题'
      else if (filter === 'short') scopeTitle += ' · 仅综合应用题'

      const next: ActiveSession = {
        source: 'chapters',
        title: scopeTitle,
        questionIds: ids,
        currentIndex: 0,
        records: {},
        createdAt: Date.now(),
        config: { chapters, typeFilter: filter, batchSize: size },
      }
      setSession(next)
      setScreen('quiz')
    },
    [],
  )

  const handleStartChapters = useCallback(() => {
    startChapterSession(selectedChapters, typeFilter, batchSize)
  }, [selectedChapters, typeFilter, batchSize, startChapterSession])

  const handleStartWrong = useCallback(() => {
    if (wrongIds.length === 0) return
    const next: ActiveSession = {
      source: 'wrong',
      title: `错题本专项复习（${wrongIds.length} 题）`,
      questionIds: shuffleArray(wrongIds),
      currentIndex: 0,
      records: {},
      createdAt: Date.now(),
    }
    setSession(next)
    setScreen('quiz')
  }, [wrongIds])

  const handleStartStarred = useCallback(() => {
    if (starredIds.length === 0) return
    const next: ActiveSession = {
      source: 'starred',
      title: `收藏夹复习（${starredIds.length} 题）`,
      questionIds: shuffleArray(starredIds),
      currentIndex: 0,
      records: {},
      createdAt: Date.now(),
    }
    setSession(next)
    setScreen('quiz')
  }, [starredIds])

  const handleClearWrong = useCallback(() => {
    if (window.confirm('确定清空错题本中的所有题目吗？')) {
      setWrongIds([])
    }
  }, [])

  const handleToggleStar = useCallback((id: string) => {
    setStarredIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev],
    )
  }, [])

  const handleSelectOption = useCallback((question: ChoiceQuestion, key: string) => {
    setSession((prev) => {
      if (!prev) return prev
      const cur = prev.records[question.id] ?? { selected: [], submitted: false }
      if (cur.submitted) return prev

      let nextSelected: string[]
      if (question.type === 'single') {
        nextSelected = [key]
      } else {
        const existing = cur.selected ?? []
        nextSelected = existing.includes(key)
          ? existing.filter((k) => k !== key)
          : [...existing, key]
      }

      return {
        ...prev,
        records: {
          ...prev.records,
          [question.id]: {
            ...cur,
            selected: nextSelected,
          },
        },
      }
    })
  }, [])

  const handleSubmitChoice = useCallback(
    (question: ChoiceQuestion) => {
      setSession((prev) => {
        if (!prev) return prev
        const cur = prev.records[question.id] ?? { selected: [], submitted: false }
        if (cur.submitted) return prev
        const picked = cur.selected ?? []
        if (picked.length === 0) return prev

        const correct = isChoiceCorrect(picked, question.answer)
        const wasInWrong = wrongIds.includes(question.id)
        const shouldRemove = correct && prev.source === 'wrong' && wasInWrong

        if (!correct) {
          setWrongIds((w) => (w.includes(question.id) ? w : [question.id, ...w]))
        } else if (shouldRemove) {
          setWrongIds((w) => w.filter((x) => x !== question.id))
        }

        return {
          ...prev,
          records: {
            ...prev.records,
            [question.id]: {
              ...cur,
              submitted: true,
              isCorrect: correct,
              removedFromWrong: shouldRemove,
            },
          },
        }
      })
    },
    [wrongIds],
  )

  const handleUndoRemoveWrong = useCallback((id: string) => {
    setWrongIds((w) => (w.includes(id) ? w : [id, ...w]))
    setSession((prev) => {
      if (!prev) return prev
      const cur = prev.records[id]
      if (!cur) return prev
      return {
        ...prev,
        records: {
          ...prev.records,
          [id]: { ...cur, removedFromWrong: false },
        },
      }
    })
  }, [])

  const handleRevealShort = useCallback((question: ShortQuestion) => {
    setSession((prev) => {
      if (!prev) return prev
      const cur = prev.records[question.id]
      if (cur?.submitted) return prev
      return {
        ...prev,
        records: {
          ...prev.records,
          [question.id]: { submitted: true },
        },
      }
    })
  }, [])

  const handlePrev = useCallback(() => {
    setSession((prev) => {
      if (!prev || prev.currentIndex <= 0) return prev
      return { ...prev, currentIndex: prev.currentIndex - 1 }
    })
  }, [])

  const handleNext = useCallback(() => {
    setSession((prev) => {
      if (!prev || prev.currentIndex >= prev.questionIds.length - 1) return prev
      return { ...prev, currentIndex: prev.currentIndex + 1 }
    })
  }, [])

  const handleFinish = useCallback(() => {
    setScreen('summary')
  }, [])

  const handleRetryRoundWrong = useCallback((ids: string[]) => {
    const valid = ids.filter((id) => questionById.has(id))
    if (valid.length === 0) return
    setSession({
      source: 'wrong',
      title: `重刷本轮错题（${valid.length} 题）`,
      questionIds: shuffleArray(valid),
      currentIndex: 0,
      records: {},
      createdAt: Date.now(),
    })
    setScreen('quiz')
  }, [])

  const handleRestartSameScope = useCallback(() => {
    if (!session) {
      setScreen('home')
      return
    }
    if (session.source === 'chapters' && session.config) {
      startChapterSession(
        session.config.chapters,
        session.config.typeFilter,
        session.config.batchSize,
      )
    } else if (session.source === 'wrong') {
      if (wrongIds.length > 0) handleStartWrong()
      else {
        setSession(null)
        setScreen('home')
      }
    } else if (session.source === 'starred') {
      if (starredIds.length > 0) handleStartStarred()
      else {
        setSession(null)
        setScreen('home')
      }
    }
  }, [session, startChapterSession, wrongIds.length, starredIds.length, handleStartWrong, handleStartStarred])

  const handleSummaryBackHome = useCallback(() => {
    setSession(null)
    setScreen('home')
  }, [])

  return (
    <>
      {screen === 'home' && (
        <HomeView
          theme={theme}
          onToggleTheme={handleToggleTheme}
          selectedChapters={selectedChapters}
          onToggleChapter={handleToggleChapter}
          onSelectAllChapters={handleSelectAllChapters}
          onClearChapters={handleClearChapters}
          typeFilter={typeFilter}
          onChangeTypeFilter={setTypeFilter}
          batchSize={batchSize}
          onChangeBatchSize={setBatchSize}
          onStartChapters={handleStartChapters}
          wrongIds={wrongIds}
          starredIds={starredIds}
          onStartWrong={handleStartWrong}
          onStartStarred={handleStartStarred}
          onClearWrong={handleClearWrong}
          savedSession={session}
          onResumeSession={() => setScreen('quiz')}
          onDiscardSession={() => setSession(null)}
        />
      )}

      {screen === 'quiz' && session && (
        <QuizView
          session={session}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          starredSet={starredSet}
          onToggleStar={handleToggleStar}
          onSelectOption={handleSelectOption}
          onSubmitChoice={handleSubmitChoice}
          onRevealShort={handleRevealShort}
          onPrev={handlePrev}
          onNext={handleNext}
          onFinish={handleFinish}
          onBackHome={() => setScreen('home')}
          onUndoRemoveWrong={handleUndoRemoveWrong}
          onZoomImage={(src, caption) => setZoomedImage({ src, caption })}
        />
      )}

      {screen === 'summary' && session && (
        <SummaryView
          session={session}
          onRetryRoundWrong={handleRetryRoundWrong}
          onRestartSameScope={handleRestartSameScope}
          onBackHome={handleSummaryBackHome}
        />
      )}

      {/* Diagram Zoom Lightbox */}
      {zoomedImage && (
        <div
          className="lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={zoomedImage.caption || '查看原图'}
          onClick={() => setZoomedImage(null)}
        >
          <button
            type="button"
            className="lightbox-close"
            onClick={() => setZoomedImage(null)}
            aria-label="关闭原图"
          >
            <XIcon size={20} />
          </button>
          <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
            <img src={zoomedImage.src} alt={zoomedImage.caption} />
            {zoomedImage.caption && <p className="lightbox-caption">{zoomedImage.caption}</p>}
          </div>
        </div>
      )}
    </>
  )
}
