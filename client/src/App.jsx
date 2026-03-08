import { useState } from 'react'
import CodeInput from './components/CodeInput'
import ScanAnimation from './components/ScanAnimation'
import Results from './components/Results'

function App() {
  const [state, setState] = useState('INPUT') // 'INPUT' | 'SCANNING' | 'RESULTS'
  const [result, setResult] = useState(null)
  const [code, setCode] = useState('')
  const [filename, setFilename] = useState('app.js')

  const handleUnvibe = async (codeToAnalyze, filenameToUse) => {
    setCode(codeToAnalyze)
    setFilename(filenameToUse)
    setState('SCANNING')

    try {
      const response = await fetch('/api/unvibe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: codeToAnalyze, filename: filenameToUse })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'API request failed')
      }

      const data = await response.json()
      setResult(data)
    } catch (err) {
      console.error('Unvibe error:', err)
      setResult({ error: err.message })
    }
  }

  const handleReset = () => {
    setState('INPUT')
    setResult(null)
    setCode('')
  }

  if (state === 'INPUT') {
    return <CodeInput onUnvibe={handleUnvibe} />
  }

  if (state === 'SCANNING') {
    return (
      <ScanAnimation
        result={result}
        onComplete={() => setState('RESULTS')}
      />
    )
  }

  if (state === 'RESULTS') {
    return <Results result={result} onReset={handleReset} />
  }
}

export default App
