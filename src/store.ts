import rawData from './data/questions.json'
import type { ActiveSession, BatchSize, Question, QuestionBank, TypeFilter } from './types'

export const bank = rawData as unknown as QuestionBank

export const allQuestions: Question[] = bank.chapters.flatMap((ch) => ch.questions)

export const questionById: Map<string, Question> = new Map(
  allQuestions.map((q) => [q.id, q]),
)

/**
 * Fisher-Yates shuffle returning a new array.
 */
export function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/**
 * Filter questions by selected chapters and question type,
 * deduplicating cross-chapter identical questions via `dedupeKey`
 * so a single review session never repeats the same question.
 */
export function filterQuestions(
  selectedChapters: number[],
  typeFilter: TypeFilter,
): Question[] {
  const chSet = new Set(selectedChapters)
  const seenKeys = new Set<string>()
  const result: Question[] = []

  for (const q of allQuestions) {
    if (!chSet.has(q.chapter)) continue
    if (typeFilter === 'choice' && q.type === 'short') continue
    if (typeFilter === 'short' && q.type !== 'short') continue

    const key = q.dedupeKey ?? q.id
    if (seenKeys.has(key)) continue
    seenKeys.add(key)
    result.push(q)
  }

  return result
}

export function buildShuffledIds(questions: Question[], batchSize: BatchSize): string[] {
  // Shuffle first, then also ensure dedupeKey uniqueness (already unique if via filterQuestions)
  const shuffled = shuffleArray(questions)
  const seenKeys = new Set<string>()
  const picked: string[] = []
  for (const q of shuffled) {
    const key = q.dedupeKey ?? q.id
    if (seenKeys.has(key)) continue
    seenKeys.add(key)
    picked.push(q.id)
    if (batchSize !== 'all' && picked.length >= batchSize) break
  }
  return picked
}

export function isChoiceCorrect(selected: string[], answer: string[]): boolean {
  if (selected.length !== answer.length) return false
  const a = [...selected].sort()
  const b = [...answer].sort()
  return a.every((v, i) => v === b[i])
}

// LocalStorage persistence helpers
const STORAGE_KEYS = {
  theme: 'cn_review_theme_v1',
  wrong: 'cn_review_wrong_v1',
  starred: 'cn_review_starred_v1',
  session: 'cn_review_session_v1',
  setup: 'cn_review_setup_v1',
} as const

export function loadIdList(key: 'wrong' | 'starred'): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS[key])
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((id): id is string => typeof id === 'string' && questionById.has(id))
  } catch {
    return []
  }
}

export function saveIdList(key: 'wrong' | 'starred', ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS[key], JSON.stringify(ids))
  } catch {
    // ignore quota errors
  }
}

export function loadSession(): ActiveSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.session)
    if (!raw) return null
    const s = JSON.parse(raw) as ActiveSession
    if (!s || !Array.isArray(s.questionIds) || s.questionIds.length === 0) return null
    const validIds = s.questionIds.filter((id) => questionById.has(id))
    if (validIds.length === 0) return null
    return {
      ...s,
      questionIds: validIds,
      currentIndex: Math.min(Math.max(0, s.currentIndex || 0), validIds.length - 1),
      records: s.records && typeof s.records === 'object' ? s.records : {},
    }
  } catch {
    return null
  }
}

export function saveSession(session: ActiveSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(STORAGE_KEYS.session)
    } else {
      localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session))
    }
  } catch {
    // ignore
  }
}

export interface SavedSetup {
  chapters: number[]
  typeFilter: TypeFilter
  batchSize: BatchSize
}

export function loadSetup(): SavedSetup {
  const defaultSetup: SavedSetup = {
    chapters: bank.chapters.map((c) => c.number),
    typeFilter: 'all',
    batchSize: 20,
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.setup)
    if (!raw) return defaultSetup
    const parsed = JSON.parse(raw) as Partial<SavedSetup>
    const validChs = Array.isArray(parsed.chapters)
      ? parsed.chapters.filter((n) => bank.chapters.some((c) => c.number === n))
      : defaultSetup.chapters
    return {
      chapters: validChs.length > 0 ? validChs : defaultSetup.chapters,
      typeFilter:
        parsed.typeFilter === 'choice' || parsed.typeFilter === 'short' ? parsed.typeFilter : 'all',
      batchSize:
        parsed.batchSize === 10 ||
        parsed.batchSize === 20 ||
        parsed.batchSize === 50 ||
        parsed.batchSize === 'all'
          ? parsed.batchSize
          : 20,
    }
  } catch {
    return defaultSetup
  }
}

export function saveSetup(setup: SavedSetup): void {
  try {
    localStorage.setItem(STORAGE_KEYS.setup, JSON.stringify(setup))
  } catch {
    // ignore
  }
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.theme)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    // ignore
  }
  return 'light'
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(STORAGE_KEYS.theme, theme)
  } catch {
    // ignore
  }
}
