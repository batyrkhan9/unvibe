import { useState, useEffect, useRef } from 'react'

export default function ScanAnimation({ result, onComplete }) {
  const [lines, setLines] = useState([])
  const [phase, setPhase] = useState('initial') // 'initial' | 'waiting' | 'results' | 'done'
  const bottomRef = useRef(null)
  const resultProcessed = useRef(false)

  const initialLines = [
    { text: '> Initializing Unvibe engine...', delay: 0 },
    { text: '> Scanning for hardcoded secrets...', delay: 400 },
    { text: '> Scanning for security vulnerabilities...', delay: 800 },
    { text: '> Scanning for code quality issues...', delay: 1200 },
    { text: '> Checking error handling coverage...', delay: 1600 },
  ]

  useEffect(() => {
    let timers = []

    initialLines.forEach(({ text, delay }) => {
      timers.push(setTimeout(() => {
        setLines(prev => [...prev, { text, type: 'normal' }])
      }, delay))
    })

    timers.push(setTimeout(() => {
      setPhase('waiting')
    }, 2000))

    return () => timers.forEach(clearTimeout)
  }, [])

  useEffect(() => {
    if (result && phase === 'waiting' && !resultProcessed.current) {
      resultProcessed.current = true
      setPhase('results')

      if (result.error) {
        setTimeout(() => {
          setLines(prev => [...prev,
            { text: `> ERROR: ${result.error}`, type: 'error' }
          ])
          setTimeout(onComplete, 1000)
        }, 500)
        return
      }

      const { findings, fixSummary, beforeScore, afterScore } = result

      const secrets = findings.filter(f => f.id === 'hardcoded-api-key' || f.id === 'hardcoded-db-string').length
      const security = findings.filter(f => f.category === 'security').length
      const quality = findings.filter(f => f.category === 'quality').length
      const noTryCatch = findings.filter(f => f.id === 'no-try-catch').length

      const resultLines = [
        { text: `> Scanning for hardcoded secrets...        [FOUND: ${secrets}]`, type: secrets > 0 ? 'critical' : 'normal', replace: 1 },
        { text: `> Scanning for security vulnerabilities... [FOUND: ${security}]`, type: security > 0 ? 'critical' : 'normal', replace: 2 },
        { text: `> Scanning for code quality issues...      [FOUND: ${quality}]`, type: quality > 0 ? 'warning' : 'normal', replace: 3 },
        { text: `> Checking error handling coverage...      [FOUND: ${noTryCatch}]`, type: noTryCatch > 0 ? 'warning' : 'normal', replace: 4 },
        { text: `> Production readiness score: ${beforeScore}/100`, type: beforeScore < 50 ? 'critical' : 'warning', delay: 200 },
        { text: '>', type: 'normal', delay: 400 },
        { text: '> Deploying AI fix agent...', type: 'normal', delay: 600 },
        { text: '> Extracting secrets to .env...            [DONE]', type: 'success', delay: 1000 },
        { text: '> Injecting security middleware...         [DONE]', type: 'success', delay: 1400 },
        { text: '> Adding error handlers...                 [DONE]', type: 'success', delay: 1800 },
        { text: '> Removing debug statements...             [DONE]', type: 'success', delay: 2200 },
        { text: '> Validating fixes...', type: 'normal', delay: 2600 },
        { text: `> New production readiness score: ${afterScore}/100`, type: 'success', delay: 3000 },
        { text: '>', type: 'normal', delay: 3200 },
        { text: '> ✓ Unvibed successfully.', type: 'success', delay: 3400 },
      ]

      // Update the "scanning" lines with actual counts
      setLines(prev => {
        const newLines = [...prev]
        // Replace lines 1-4 (0-indexed) with the actual count lines
        newLines[1] = { text: resultLines[0].text, type: resultLines[0].type }
        newLines[2] = { text: resultLines[1].text, type: resultLines[1].type }
        newLines[3] = { text: resultLines[2].text, type: resultLines[2].type }
        newLines[4] = { text: resultLines[3].text, type: resultLines[3].type }
        return newLines
      })

      // Add remaining lines with delays
      resultLines.slice(4).forEach(({ text, type, delay }) => {
        setTimeout(() => {
          setLines(prev => [...prev, { text, type }])
        }, delay)
      })

      setTimeout(onComplete, 3400 + 1500)
    }
  }, [result, phase])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [lines])

  const getColor = (type) => {
    switch (type) {
      case 'critical': return '#ff3b3b'
      case 'warning': return '#ff9500'
      case 'success': return '#00ff41'
      case 'error': return '#ff3b3b'
      default: return '#00ff41'
    }
  }

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-8"
      style={{ background: '#0a0a0a' }}
    >
      <div
        className="w-full max-w-3xl rounded-lg overflow-hidden"
        style={{ border: '1px solid #30363d' }}
      >
        {/* Terminal header */}
        <div
          className="flex items-center gap-2 px-4 py-3"
          style={{ background: '#161b22', borderBottom: '1px solid #30363d' }}
        >
          <div className="w-3 h-3 rounded-full" style={{ background: '#ff5f57' }} />
          <div className="w-3 h-3 rounded-full" style={{ background: '#ffbd2e' }} />
          <div className="w-3 h-3 rounded-full" style={{ background: '#28ca41' }} />
          <span className="ml-3 text-xs" style={{ color: '#8b949e', fontFamily: 'JetBrains Mono, monospace' }}>
            unvibe — terminal
          </span>
        </div>

        {/* Terminal body */}
        <div
          className="p-6"
          style={{
            background: '#0d1117',
            minHeight: '400px',
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: '0.875rem',
          }}
        >
          {lines.map((line, i) => (
            <div
              key={i}
              className="slide-in mb-1"
              style={{ color: getColor(line.type), lineHeight: '1.6' }}
            >
              {line.text}
            </div>
          ))}
          {phase !== 'done' && (
            <span className="cursor-blink" style={{ color: '#00ff41' }}>█</span>
          )}
          <div ref={bottomRef} />
        </div>
      </div>
    </div>
  )
}
