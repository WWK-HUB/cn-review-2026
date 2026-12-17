export interface ChoiceOption {
  key: 'A' | 'B' | 'C' | 'D'
  text: string
}

export interface TextBlock {
  kind: 'text'
  content: string
}

export interface TableBlock {
  kind: 'table'
  rows: string[][]
}

export interface ImageBlock {
  kind: 'image'
  src: string
  caption: string
}

export interface WaveformBlock {
  kind: 'waveform'
  title: string
  bits: string
  levels: [number, number][]
}

export type RichBlock = TextBlock | TableBlock | ImageBlock | WaveformBlock

export interface ChoiceQuestion {
  id: string
  chapter: number
  chapterTitle: string
  type: 'single' | 'multi'
  origNum: string
  dedupeKey?: string
  stem: string
  options: ChoiceOption[]
  answer: string[]
  explanation: string
}

export interface ShortQuestion {
  id: string
  chapter: number
  chapterTitle: string
  type: 'short'
  origNum: string
  dedupeKey?: string
  stemBlocks: RichBlock[]
  answerBlocks: RichBlock[]
  explanationBlocks: RichBlock[]
}

export type Question = ChoiceQuestion | ShortQuestion

export interface ChapterData {
  number: number
  label: string
  title: string
  choiceCount: number
  shortCount: number
  questions: Question[]
}

export interface QuestionBank {
  meta: {
    title: string
    subtitle: string
    totalChapters: number
    totalQuestions: number
    totalChoice: number
    totalShort: number
  }
  chapters: ChapterData[]
}

export type TypeFilter = 'all' | 'choice' | 'short'
export type BatchSize = 10 | 20 | 50 | 'all'
export type SessionSource = 'chapters' | 'wrong' | 'starred'

export interface CardRecord {
  selected?: string[]
  submitted: boolean
  isCorrect?: boolean
  removedFromWrong?: boolean
}

export interface ActiveSession {
  source: SessionSource
  title: string
  questionIds: string[]
  currentIndex: number
  records: Record<string, CardRecord>
  createdAt: number
  config?: {
    chapters: number[]
    typeFilter: TypeFilter
    batchSize: BatchSize
  }
}
