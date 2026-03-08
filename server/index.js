require('dotenv').config({ path: require('path').join(__dirname, '../.env') })

const express = require('express')
const cors = require('cors')
const path = require('path')
const { scanPatterns } = require('./analyzers/patternScanner')
const { scanSecurity } = require('./analyzers/securityScanner')
const { fixCode } = require('./fixer/geminiFixer')
const { calculateScore, generateFixSummary } = require('./scoring/scoringEngine')

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json({ limit: '1mb' }))

// Serve static frontend in production
const clientDist = path.join(__dirname, '../client/dist')
app.use(express.static(clientDist))

app.post('/api/unvibe', async (req, res) => {
  const { code, filename = 'app.js' } = req.body

  if (!code || typeof code !== 'string') {
    return res.status(400).json({ error: 'code is required and must be a string' })
  }

  if (code.length > 50000) {
    return res.status(400).json({ error: 'Code too large (max 50,000 characters)' })
  }

  try {
    // Phase 1: DETECT
    const patternFindings = scanPatterns(code, filename)
    const securityFindings = scanSecurity(code, filename)
    const allFindings = [...patternFindings, ...securityFindings]

    // Deduplicate by id+line
    const seen = new Set()
    const findings = allFindings.filter(f => {
      const key = `${f.id}:${f.line}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })

    const beforeScore = calculateScore(findings)

    // Phase 2: FIX
    let fixedCode
    try {
      fixedCode = await fixCode(code, findings)
    } catch (geminiErr) {
      return res.status(500).json({
        error: `Gemini API error: ${geminiErr.message}`,
        originalCode: code,
        findings,
        beforeScore,
      })
    }

    // Phase 3: VERIFY
    const fixedPatternFindings = scanPatterns(fixedCode, filename)
    const fixedSecurityFindings = scanSecurity(fixedCode, filename)
    const allFixedFindings = [...fixedPatternFindings, ...fixedSecurityFindings]

    const seenFixed = new Set()
    const remainingIssues = allFixedFindings.filter(f => {
      const key = `${f.id}:${f.line}`
      if (seenFixed.has(key)) return false
      seenFixed.add(key)
      return true
    })

    const afterScore = calculateScore(remainingIssues)

    // Phase 4: RESPOND
    const fixSummary = generateFixSummary(findings, remainingIssues)

    res.json({
      originalCode: code,
      fixedCode,
      beforeScore,
      afterScore,
      findings,
      remainingIssues,
      fixSummary
    })
  } catch (err) {
    console.error('Unvibe error:', err)
    res.status(500).json({ error: err.message || 'Internal server error' })
  }
})

// Fallback to index.html for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'))
})

app.listen(PORT, () => {
  console.log(`Unvibe server running on http://localhost:${PORT}`)
})
