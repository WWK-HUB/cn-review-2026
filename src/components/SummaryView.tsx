import { questionById } from '../store'
import type { ActiveSession } from '../types'
import { ArrowLeftIcon, BookAlertIcon, CheckIcon, ShuffleIcon } from './Icons'

interface SummaryViewProps {
  session: ActiveSession
  onRetryRoundWrong: (wrongIds: string[]) => void
  onRestartSameScope: () => void
  onBackHome: () => void
}

export function SummaryView({
  session,
  onRetryRoundWrong,
  onRestartSameScope,
  onBackHome,
}: SummaryViewProps) {
  let choiceTotal = 0
  let choiceCorrect = 0
  let shortTotal = 0
  const roundWrongIds: string[] = []

  for (const id of session.questionIds) {
    const q = questionById.get(id)
    const rec = session.records[id]
    if (!q) continue
    if (q.type === 'short') {
      shortTotal += 1
    } else {
      choiceTotal += 1
      if (rec?.isCorrect) {
        choiceCorrect += 1
      } else if (rec?.submitted) {
        roundWrongIds.push(id)
      }
    }
  }

  const accuracy = choiceTotal > 0 ? Math.round((choiceCorrect / choiceTotal) * 100) : null

  return (
    <div className="page-shell summary-shell">
      <main className="summary-card card-enter">
        <div className="summary-badge">
          <CheckIcon size={24} />
        </div>
        <h1 className="summary-title">本轮复习完成</h1>
        <p className="summary-subtitle">{session.title}</p>

        <div className="summary-stats">
          <div className="stat-box">
            <span className="stat-value">{session.questionIds.length}</span>
            <span className="stat-label">本轮题数</span>
          </div>
          {choiceTotal > 0 && (
            <div className="stat-box">
              <span className="stat-value stat-accent">{accuracy}%</span>
              <span className="stat-label">
                选择正确 ({choiceCorrect}/{choiceTotal})
              </span>
            </div>
          )}
          {shortTotal > 0 && (
            <div className="stat-box">
              <span className="stat-value">{shortTotal}</span>
              <span className="stat-label">综合应用题</span>
            </div>
          )}
        </div>

        <div className="summary-actions">
          {roundWrongIds.length > 0 && (
            <button
              type="button"
              className="btn btn-primary btn-lg btn-block"
              onClick={() => onRetryRoundWrong(roundWrongIds)}
            >
              <BookAlertIcon size={18} />
              <span>立即重刷本轮错题（{roundWrongIds.length} 题）</span>
            </button>
          )}

          <button
            type="button"
            className={`btn ${roundWrongIds.length > 0 ? 'btn-secondary' : 'btn-primary'} btn-lg btn-block`}
            onClick={onRestartSameScope}
          >
            <ShuffleIcon size={17} />
            <span>同范围再来一轮（重新随机）</span>
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-lg btn-block"
            onClick={onBackHome}
          >
            <ArrowLeftIcon size={16} />
            <span>返回首页重新选择</span>
          </button>
        </div>
      </main>
    </div>
  )
}
