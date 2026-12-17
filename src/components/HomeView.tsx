import { bank, filterQuestions } from '../store'
import type { ActiveSession, BatchSize, TypeFilter } from '../types'
import {
  ArrowRightIcon,
  BookAlertIcon,
  CheckIcon,
  MoonIcon,
  ShuffleIcon,
  StarIcon,
  SunIcon,
} from './Icons'

interface HomeViewProps {
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  selectedChapters: number[]
  onToggleChapter: (num: number) => void
  onSelectAllChapters: () => void
  onClearChapters: () => void
  typeFilter: TypeFilter
  onChangeTypeFilter: (f: TypeFilter) => void
  batchSize: BatchSize
  onChangeBatchSize: (b: BatchSize) => void
  onStartChapters: () => void
  wrongIds: string[]
  starredIds: string[]
  onStartWrong: () => void
  onStartStarred: () => void
  onClearWrong: () => void
  savedSession: ActiveSession | null
  onResumeSession: () => void
  onDiscardSession: () => void
}

const TYPE_OPTIONS: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: '全部题型' },
  { value: 'choice', label: '仅选择题' },
  { value: 'short', label: '仅综合应用题' },
]

const BATCH_OPTIONS: { value: BatchSize; label: string }[] = [
  { value: 10, label: '10 题' },
  { value: 20, label: '20 题' },
  { value: 50, label: '50 题' },
  { value: 'all', label: '全部' },
]

export function HomeView({
  theme,
  onToggleTheme,
  selectedChapters,
  onToggleChapter,
  onSelectAllChapters,
  onClearChapters,
  typeFilter,
  onChangeTypeFilter,
  batchSize,
  onChangeBatchSize,
  onStartChapters,
  wrongIds,
  starredIds,
  onStartWrong,
  onStartStarred,
  onClearWrong,
  savedSession,
  onResumeSession,
  onDiscardSession,
}: HomeViewProps) {
  const available = filterQuestions(selectedChapters, typeFilter)
  const availableCount = available.length
  const rawCount = bank.chapters
    .filter((c) => selectedChapters.includes(c.number))
    .reduce(
      (sum, c) =>
        sum +
        (typeFilter === 'choice'
          ? c.choiceCount
          : typeFilter === 'short'
            ? c.shortCount
            : c.choiceCount + c.shortCount),
      0,
    )
  const dedupedCount = rawCount - availableCount
  const actualCount =
    batchSize === 'all' ? availableCount : Math.min(batchSize, availableCount)
  const isAllSelected = selectedChapters.length === bank.chapters.length

  const resumeAnswered = savedSession
    ? Object.values(savedSession.records).filter((r) => r.submitted).length
    : 0

  return (
    <div className="page-shell home-shell">
      <header className="top-header">
        <div className="brand">
          <span className="brand-badge">2026</span>
          <div>
            <h1 className="brand-title">计算机网络 · 复习卡片</h1>
            <p className="brand-sub">
              7 章精校题库 · 选择 {bank.meta.totalChoice} 题 · 应用 {bank.meta.totalShort} 题
            </p>
          </div>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          title={theme === 'light' ? '切换深色护眼模式' : '切换暖色纸感模式'}
          aria-label="切换明暗主题"
        >
          {theme === 'light' ? <MoonIcon /> : <SunIcon />}
        </button>
      </header>

      <main className="home-main">
        {/* Resume Banner */}
        {savedSession && (
          <section className="resume-banner" aria-label="继续上次复习">
            <div className="resume-info">
              <span className="resume-tag">未完成的复习</span>
              <p className="resume-title">{savedSession.title}</p>
              <p className="resume-meta">
                进度：第 {savedSession.currentIndex + 1} / {savedSession.questionIds.length} 题（已完成 {resumeAnswered} 题）
              </p>
            </div>
            <div className="resume-actions">
              <button type="button" className="btn btn-primary btn-sm" onClick={onResumeSession}>
                继续复习
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={onDiscardSession}>
                放弃
              </button>
            </div>
          </section>
        )}

        {/* Quick Review Sets: Wrong Book & Starred */}
        <section className="quick-sets" aria-label="快捷复习集合">
          <div className="quick-card">
            <button
              type="button"
              className="quick-card-main"
              disabled={wrongIds.length === 0}
              onClick={onStartWrong}
            >
              <span className="quick-icon quick-icon-wrong">
                <BookAlertIcon size={18} />
              </span>
              <span className="quick-text">
                <span className="quick-name">错题本</span>
                <span className="quick-count">
                  {wrongIds.length > 0 ? `${wrongIds.length} 道待攻克` : '暂无错题'}
                </span>
              </span>
              {wrongIds.length > 0 && <ArrowRightIcon size={16} className="quick-arrow" />}
            </button>
            {wrongIds.length > 0 && (
              <button
                type="button"
                className="quick-clear"
                onClick={onClearWrong}
                title="清空错题本"
              >
                清空
              </button>
            )}
          </div>

          <div className="quick-card">
            <button
              type="button"
              className="quick-card-main"
              disabled={starredIds.length === 0}
              onClick={onStartStarred}
            >
              <span className="quick-icon quick-icon-star">
                <StarIcon size={18} filled={starredIds.length > 0} />
              </span>
              <span className="quick-text">
                <span className="quick-name">收藏夹</span>
                <span className="quick-count">
                  {starredIds.length > 0 ? `${starredIds.length} 道已标星` : '暂无收藏'}
                </span>
              </span>
              {starredIds.length > 0 && <ArrowRightIcon size={16} className="quick-arrow" />}
            </button>
          </div>
        </section>

        {/* Chapter Selection */}
        <section className="paper-panel">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">选择复习范围</h2>
              <p className="panel-hint">可自由勾选单章、多章，或全选进入总复习</p>
            </div>
            <div className="panel-head-actions">
              <button
                type="button"
                className={`pill-action ${isAllSelected ? 'active' : ''}`}
                onClick={isAllSelected ? onClearChapters : onSelectAllChapters}
              >
                {isAllSelected ? '取消全选' : '全选（总复习）'}
              </button>
            </div>
          </div>

          <div className="chapter-grid">
            {bank.chapters.map((ch) => {
              const checked = selectedChapters.includes(ch.number)
              return (
                <button
                  key={ch.number}
                  type="button"
                  className={`chapter-tile ${checked ? 'selected' : ''}`}
                  onClick={() => onToggleChapter(ch.number)}
                  aria-pressed={checked}
                >
                  <span className="chapter-check" aria-hidden="true">
                    {checked && <CheckIcon size={13} />}
                  </span>
                  <div className="chapter-info">
                    <div className="chapter-row">
                      <span className="chapter-num">{ch.label}</span>
                      <span className="chapter-name">{ch.title}</span>
                    </div>
                    <div className="chapter-counts">
                      选择 {ch.choiceCount} · 应用 {ch.shortCount}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </section>

        {/* Type & Count Filters */}
        <section className="paper-panel filter-panel">
          <div className="filter-group">
            <label className="filter-label">题型筛选</label>
            <div className="segmented" role="group" aria-label="题型筛选">
              {TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`seg-btn ${typeFilter === opt.value ? 'active' : ''}`}
                  onClick={() => onChangeTypeFilter(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <div className="filter-label-row">
              <label className="filter-label">本轮随机题量</label>
              <span className="filter-avail">
                当前范围共 {availableCount} 题
                {dedupedCount > 0 ? `（已自动去重 ${dedupedCount} 道跨章重复题）` : '（单轮不重复）'}
              </span>
            </div>
            <div className="segmented" role="group" aria-label="单次题量">
              {BATCH_OPTIONS.map((opt) => (
                <button
                  key={String(opt.value)}
                  type="button"
                  className={`seg-btn ${batchSize === opt.value ? 'active' : ''}`}
                  onClick={() => onChangeBatchSize(opt.value)}
                >
                  {opt.value === 'all' ? `全部 (${availableCount})` : opt.label}
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Sticky Start CTA */}
      <div className="home-cta-bar">
        <div className="home-cta-inner">
          <button
            type="button"
            className="btn btn-primary btn-lg btn-block"
            disabled={actualCount === 0}
            onClick={onStartChapters}
          >
            <ShuffleIcon size={18} />
            <span>
              {actualCount > 0
                ? `开始随机复习（${actualCount} 题）`
                : '请先选择至少一个章节'}
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
