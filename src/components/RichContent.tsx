import type { ReactNode } from 'react'
import type { RichBlock, WaveformBlock } from '../types'
import { ZoomInIcon } from './Icons'

/**
 * Render inline markdown subset: **bold** and `inline code`.
 */
export function renderInline(text: string): ReactNode[] {
  const tokens: ReactNode[] = []
  const regex = /(\*\*[^*]+?\*\*|`[^`]+?`)/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  let key = 0

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index))
    }
    const token = match[0]
    if (token.startsWith('**') && token.endsWith('**')) {
      const inner = token.slice(2, -2)
      tokens.push(
        <strong key={key++}>
          {inner.includes('`') ? renderInline(inner) : inner}
        </strong>,
      )
    } else if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(<code key={key++}>{token.slice(1, -1)}</code>)
    }
    lastIndex = regex.lastIndex
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex))
  }
  return tokens
}

export function RichText({ text, className = '' }: { text: string; className?: string }) {
  const paragraphs = text.split(/\n{2,}/).filter((p) => p.trim().length > 0)

  return (
    <div className={`rich-text ${className}`}>
      {paragraphs.map((para, idx) => {
        const trimmed = para.trim()
        if (trimmed.startsWith('#### ')) {
          return (
            <h4 key={idx} className="rich-subheading">
              {renderInline(trimmed.slice(5))}
            </h4>
          )
        }
        // Check multi-line bullet lists within a paragraph block
        const lines = trimmed.split('\n').map((l) => l.trim()).filter(Boolean)
        if (lines.length > 1 && lines.every((l) => /^[•·\-]\s*/.test(l))) {
          return (
            <ul key={idx} className="rich-list">
              {lines.map((l, li) => (
                <li key={li}>{renderInline(l.replace(/^[•·\-]\s*/, ''))}</li>
              ))}
            </ul>
          )
        }
        if (/^[•·]\s+/.test(trimmed)) {
          return (
            <p key={idx} className="rich-bullet-p">
              <span className="rich-bullet-dot" aria-hidden="true">•</span>
              <span>{renderInline(trimmed.replace(/^[•·]\s+/, ''))}</span>
            </p>
          )
        }
        return (
          <p key={idx} className="rich-p">
            {lines.map((line, li) => (
              <span key={li}>
                {li > 0 && <br />}
                {renderInline(line)}
              </span>
            ))}
          </p>
        )
      })}
    </div>
  )
}

function WaveformSvg({ block }: { block: WaveformBlock }) {
  const bitWidth = 64
  const padLeft = 36
  const padRight = 16
  const topY = 38
  const highY = 48
  const lowY = 92
  const totalW = padLeft + block.levels.length * bitWidth + padRight
  const totalH = 114

  const points: string[] = []
  let prevY: number | null = null

  block.levels.forEach(([first, second], i) => {
    const xStart = padLeft + i * bitWidth
    const xMid = xStart + bitWidth / 2
    const xEnd = xStart + bitWidth
    const y1 = first === 1 ? highY : lowY
    const y2 = second === 1 ? highY : lowY

    if (prevY !== null && prevY !== y1) {
      points.push(`L ${xStart} ${y1}`)
    } else if (prevY === null) {
      points.push(`M ${xStart} ${y1}`)
    }
    points.push(`L ${xMid} ${y1}`)
    points.push(`L ${xMid} ${y2}`)
    points.push(`L ${xEnd} ${y2}`)
    prevY = y2
  })

  return (
    <figure className="waveform-card">
      <figcaption className="waveform-title">{block.title}</figcaption>
      <div className="waveform-scroll">
        <svg
          viewBox={`0 0 ${totalW} ${totalH}`}
          className="waveform-svg"
          role="img"
          aria-label={block.title}
        >
          {/* Reference horizontal lines */}
          <line x1={padLeft} y1={highY} x2={totalW - padRight} y2={highY} className="wf-guide" />
          <line x1={padLeft} y1={lowY} x2={totalW - padRight} y2={lowY} className="wf-guide" />
          <text x={padLeft - 10} y={highY + 4} textAnchor="end" className="wf-axis">H</text>
          <text x={padLeft - 10} y={lowY + 4} textAnchor="end" className="wf-axis">L</text>

          {/* Bit boundaries & bit labels */}
          {block.levels.map((_, i) => {
            const x = padLeft + i * bitWidth
            const xMid = x + bitWidth / 2
            return (
              <g key={i}>
                <line x1={x} y1={topY - 8} x2={x} y2={lowY + 12} className="wf-boundary" />
                <line x1={xMid} y1={topY} x2={xMid} y2={lowY + 6} className="wf-midline" />
                <text x={xMid} y={20} textAnchor="middle" className="wf-bit">
                  {block.bits[i]}
                </text>
              </g>
            )
          })}
          <line
            x1={padLeft + block.levels.length * bitWidth}
            y1={topY - 8}
            x2={padLeft + block.levels.length * bitWidth}
            y2={lowY + 12}
            className="wf-boundary"
          />

          {/* Waveform signal path */}
          <path d={points.join(' ')} fill="none" className="wf-trace" />
        </svg>
      </div>
    </figure>
  )
}

export function RichBlocks({
  blocks,
  onZoomImage,
}: {
  blocks: RichBlock[]
  onZoomImage?: (src: string, caption: string) => void
}) {
  return (
    <div className="rich-blocks">
      {blocks.map((blk, i) => {
        if (blk.kind === 'text') {
          return <RichText key={i} text={blk.content} />
        }
        if (blk.kind === 'table') {
          const [header, ...body] = blk.rows
          return (
            <div key={i} className="table-wrap">
              <table className="paper-table">
                <thead>
                  <tr>
                    {header.map((cell, ci) => (
                      <th key={ci}>{renderInline(cell)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {body.map((row, ri) => (
                    <tr key={ri}>
                      {row.map((cell, ci) => (
                        <td key={ci}>{renderInline(cell)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
        if (blk.kind === 'image') {
          const resolvedSrc = `${import.meta.env.BASE_URL}${blk.src}`
          return (
            <figure key={i} className="diagram-figure">
              <button
                type="button"
                className="diagram-btn"
                onClick={() => onZoomImage?.(resolvedSrc, blk.caption)}
                aria-label={`放大查看：${blk.caption}`}
              >
                <img src={resolvedSrc} alt={blk.caption} loading="lazy" />
                <span className="diagram-zoom-hint">
                  <ZoomInIcon size={13} /> 点击放大
                </span>
              </button>
              {blk.caption && <figcaption className="diagram-caption">{blk.caption}</figcaption>}
            </figure>
          )
        }
        if (blk.kind === 'waveform') {
          return <WaveformSvg key={i} block={blk} />
        }
        return null
      })}
    </div>
  )
}
