import { useState, useEffect } from 'react'
import DiffViewer from './DiffViewer'

function ScoreRing({ score, color, label, size = 120 }) {
  const [displayed, setDisplayed] = useState(0)
  const radius = 45
  const circumference = 2 * Math.PI * radius
  const progress = (displayed / 100) * circumference
  const strokeDashoffset = circumference - progress

  useEffect(() => {
    let start = 0
    const duration = 1500
    const startTime = Date.now()

    const animate = () => {
      const elapsed = Date.now() - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      start = Math.round(eased * score)
      setDisplayed(start)

      if (progress < 1) {
        requestAnimationFrame(animate)
      }
    }

    requestAnimationFrame(animate)
  }, [score])

  return (
    <div className="flex flex-col items-center gap-3">
      <span className="text-xs font-bold tracking-widest" style={{ color: '#8b949e', fontFamily: 'JetBrains Mono, monospace' }}>
        {label}
      </span>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          {/* Background circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#30363d"
            strokeWidth="8"
          />
          {/* Progress circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            style={{ transition: 'stroke-dashoffset 0.05s ease', filter: `drop-shadow(0 0 6px ${color})` }}
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span
            className="font-bold"
            style={{ color, fontSize: '1.8rem', fontFamily: 'JetBrains Mono, monospace', lineHeight: 1 }}
          >
            {displayed}
          </span>
          <span style={{ color: '#4a5568', fontSize: '0.6rem' }}>/100</span>
        </div>
      </div>
    </div>
  )
}

function StatCard({ icon, value, label, borderColor }) {
  const [displayed, setDisplayed] = useState(0)

  useEffect(() => {
    let start = 0
    const duration = 1000
    const startTime = Date.now()

    const animate = () => {
      const elapsed = Date.now() - startTime
      const progress = Math.min(elapsed / duration, 1)
      start = Math.round(progress * value)
      setDisplayed(start)

      if (progress < 1) {
        requestAnimationFrame(animate)
      }
    }

    requestAnimationFrame(animate)
  }, [value])

  return (
    <div
      className="flex-1 rounded-lg p-4 flex flex-col items-center gap-2"
      style={{
        background: '#161b22',
        border: '1px solid #30363d',
        borderTop: `3px solid ${borderColor}`,
        minWidth: '120px'
      }}
    >
      <span style={{ fontSize: '1.5rem' }}>{icon}</span>
      <span
        className="text-3xl font-bold count-up"
        style={{ color: borderColor, fontFamily: 'JetBrains Mono, monospace' }}
      >
        {displayed}
      </span>
      <span
        className="text-center text-xs"
        style={{ color: '#8b949e', fontFamily: 'JetBrains Mono, monospace', lineHeight: 1.4 }}
      >
        {label}
      </span>
    </div>
  )
}

export default function Results({ result, onReset }) {
  const [copied, setCopied] = useState(false)

  if (!result || result.error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center" style={{ background: '#0a0a0a' }}>
        <div className="text-center">
          <p style={{ color: '#ff3b3b', fontFamily: 'JetBrains Mono, monospace' }}>
            Error: {result?.error || 'Unknown error'}
          </p>
          <button
            onClick={onReset}
            className="mt-4 px-6 py-2 rounded"
            style={{ background: '#161b22', color: '#00ff41', border: '1px solid #00ff41', fontFamily: 'JetBrains Mono, monospace', cursor: 'pointer' }}
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  const { originalCode, fixedCode, beforeScore, afterScore, fixSummary } = result

  const handleCopy = async () => {
    await navigator.clipboard.writeText(fixedCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="min-h-screen px-4 py-8" style={{ background: '#0a0a0a' }}>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1
            className="text-4xl font-bold tracking-widest glow-green mb-2"
            style={{ color: '#00ff41', fontFamily: 'JetBrains Mono, monospace' }}
          >
            UNVIBE
          </h1>
          <p style={{ color: '#8b949e', fontFamily: 'JetBrains Mono, monospace', fontSize: '0.875rem' }}>
            Analysis complete
          </p>
        </div>

        {/* Score rings */}
        <div
          className="rounded-lg p-8 mb-6 flex items-center justify-center gap-12"
          style={{ background: '#161b22', border: '1px solid #30363d' }}
        >
          <ScoreRing score={beforeScore} color="#ff3b3b" label="BEFORE" size={140} />

          <div className="flex flex-col items-center gap-2">
            <span style={{ color: '#00ff41', fontSize: '2rem' }}>→</span>
            <span
              className="text-xs"
              style={{
                color: '#00ff41',
                fontFamily: 'JetBrains Mono, monospace',
                background: '#0a2a0a',
                border: '1px solid #00ff4140',
                padding: '4px 8px',
                borderRadius: '4px'
              }}
            >
              +{afterScore - beforeScore} pts
            </span>
          </div>

          <ScoreRing score={afterScore} color="#00ff41" label="AFTER" size={140} />
        </div>

        {/* Stats */}
        <div className="flex gap-4 mb-6 flex-wrap">
          <StatCard icon="🔒" value={fixSummary.totalFixed} label="Vulnerabilities Fixed" borderColor="#00ff41" />
          <StatCard icon="🔑" value={fixSummary.secretsExtracted} label="Secrets Extracted" borderColor="#ff3b3b" />
          <StatCard icon="🛡️" value={fixSummary.securityPatches} label="Security Patches" borderColor="#ff9500" />
          <StatCard icon="🗑️" value={fixSummary.consoleLogsRemoved} label="console.logs Removed" borderColor="#8b949e" />
          <StatCard icon="⚡" value={fixSummary.errorHandlersAdded} label="Error Handlers Added" borderColor="#00bfff" />
        </div>

        {/* Diff viewer */}
        <div className="mb-6">
          <DiffViewer originalCode={originalCode} fixedCode={fixedCode} />
        </div>

        {/* Action buttons */}
        <div className="flex gap-4 justify-center">
          <button
            onClick={handleCopy}
            className="px-8 py-3 rounded font-bold tracking-wider transition-all"
            style={{
              background: copied ? '#00ff41' : 'transparent',
              color: copied ? '#0a0a0a' : '#00ff41',
              border: '2px solid #00ff41',
              fontFamily: 'JetBrains Mono, monospace',
              cursor: 'pointer',
            }}
          >
            {copied ? '✓ COPIED!' : '⎘ COPY FIXED CODE'}
          </button>
          <button
            onClick={onReset}
            className="px-8 py-3 rounded font-bold tracking-wider transition-all"
            style={{
              background: 'transparent',
              color: '#8b949e',
              border: '2px solid #30363d',
              fontFamily: 'JetBrains Mono, monospace',
              cursor: 'pointer',
            }}
            onMouseEnter={e => {
              e.target.style.borderColor = '#8b949e'
              e.target.style.color = '#e6edf3'
            }}
            onMouseLeave={e => {
              e.target.style.borderColor = '#30363d'
              e.target.style.color = '#8b949e'
            }}
          >
            ↺ START OVER
          </button>
        </div>
      </div>
    </div>
  )
}
