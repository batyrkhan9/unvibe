import { useRef, useEffect } from 'react'

function computeDiff(originalLines, fixedLines) {
  const maxLen = Math.max(originalLines.length, fixedLines.length)
  const originalDiff = []
  const fixedDiff = []

  for (let i = 0; i < maxLen; i++) {
    const orig = originalLines[i]
    const fixed = fixedLines[i]

    if (orig === undefined) {
      originalDiff.push({ text: '', type: 'empty' })
      fixedDiff.push({ text: fixed, type: 'added' })
    } else if (fixed === undefined) {
      originalDiff.push({ text: orig, type: 'removed' })
      fixedDiff.push({ text: '', type: 'empty' })
    } else if (orig !== fixed) {
      originalDiff.push({ text: orig, type: 'removed' })
      fixedDiff.push({ text: fixed, type: 'added' })
    } else {
      originalDiff.push({ text: orig, type: 'unchanged' })
      fixedDiff.push({ text: fixed, type: 'unchanged' })
    }
  }

  return { originalDiff, fixedDiff }
}

function CodePanel({ title, lines, type }) {
  const scrollRef = useRef(null)

  return (
    <div className="flex-1 overflow-hidden flex flex-col" style={{ minWidth: 0 }}>
      {/* Panel header */}
      <div
        className="px-4 py-2 flex items-center gap-2"
        style={{
          background: '#161b22',
          borderBottom: `2px solid ${type === 'before' ? '#ff3b3b' : '#00ff41'}`,
          fontFamily: 'JetBrains Mono, monospace',
        }}
      >
        <span
          className="text-xs font-bold tracking-widest"
          style={{ color: type === 'before' ? '#ff3b3b' : '#00ff41' }}
        >
          {title}
        </span>
        <span className="text-xs ml-auto" style={{ color: '#8b949e' }}>
          {lines.length} lines
        </span>
      </div>

      {/* Code lines */}
      <div
        ref={scrollRef}
        className="overflow-auto flex-1"
        style={{ background: '#0d1117', maxHeight: '500px' }}
        data-scroll-sync={type}
      >
        <table style={{ borderCollapse: 'collapse', width: '100%', fontFamily: 'JetBrains Mono, monospace', fontSize: '0.8rem' }}>
          <tbody>
            {lines.map((line, i) => {
              const bgColor =
                line.type === 'removed' ? '#3d0000' :
                line.type === 'added' ? '#003d00' :
                line.type === 'empty' ? '#0d1117' :
                'transparent'

              const textColor =
                line.type === 'removed' ? '#ff8080' :
                line.type === 'added' ? '#80ff80' :
                '#e6edf3'

              return (
                <tr key={i} style={{ background: bgColor }}>
                  <td
                    style={{
                      color: '#4a5568',
                      padding: '1px 12px',
                      textAlign: 'right',
                      userSelect: 'none',
                      borderRight: '1px solid #30363d',
                      minWidth: '40px',
                      fontSize: '0.7rem'
                    }}
                  >
                    {line.type !== 'empty' ? i + 1 : ''}
                  </td>
                  <td
                    style={{
                      color: textColor,
                      padding: '1px 12px',
                      whiteSpace: 'pre',
                      width: '100%'
                    }}
                  >
                    {line.type === 'removed' && <span style={{ color: '#ff3b3b', marginRight: '8px' }}>-</span>}
                    {line.type === 'added' && <span style={{ color: '#00ff41', marginRight: '8px' }}>+</span>}
                    {line.type === 'unchanged' && <span style={{ color: 'transparent', marginRight: '8px' }}>·</span>}
                    {line.text}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function DiffViewer({ originalCode, fixedCode }) {
  const originalLines = (originalCode || '').split('\n')
  const fixedLines = (fixedCode || '').split('\n')
  const { originalDiff, fixedDiff } = computeDiff(originalLines, fixedLines)

  // Sync scroll
  const leftRef = useRef(null)
  const rightRef = useRef(null)

  useEffect(() => {
    const left = leftRef.current?.querySelector('[data-scroll-sync="before"] div, [data-scroll-sync="before"]')
    const right = rightRef.current?.querySelector('[data-scroll-sync="after"] div, [data-scroll-sync="after"]')

    if (!left || !right) return

    const syncLeft = () => { right.scrollTop = left.scrollTop }
    const syncRight = () => { left.scrollTop = right.scrollTop }

    left.addEventListener('scroll', syncLeft)
    right.addEventListener('scroll', syncRight)

    return () => {
      left.removeEventListener('scroll', syncLeft)
      right.removeEventListener('scroll', syncRight)
    }
  }, [])

  const changedCount = originalDiff.filter(l => l.type !== 'unchanged').length

  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <h3 className="text-sm font-bold tracking-widest" style={{ color: '#e6edf3', fontFamily: 'JetBrains Mono, monospace' }}>
          CODE DIFF
        </h3>
        <span className="text-xs px-2 py-0.5 rounded" style={{ background: '#1a2a1a', color: '#00ff41', border: '1px solid #00ff4140' }}>
          {changedCount} lines changed
        </span>
      </div>

      <div
        className="flex gap-0 rounded-lg overflow-hidden"
        style={{ border: '1px solid #30363d' }}
      >
        <div ref={leftRef} className="flex-1" style={{ minWidth: 0 }}>
          <CodePanel title="BEFORE" lines={originalDiff} type="before" />
        </div>
        <div style={{ width: '1px', background: '#30363d', flexShrink: 0 }} />
        <div ref={rightRef} className="flex-1" style={{ minWidth: 0 }}>
          <CodePanel title="AFTER" lines={fixedDiff} type="after" />
        </div>
      </div>
    </div>
  )
}
