require('dotenv').config({ path: require('path').join(__dirname, '../../.env') })

async function fixCode(code, findings) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY not set in environment variables')
  }

  const prompt = `You are a senior full-stack engineer performing a production-readiness review.

Below is a vibe-coded application and a list of specific issues found by static analysis.

Your job: fix EVERY issue listed. Apply security best practices. Make the code production-ready.

Rules:
- Return ONLY the complete fixed source code. No markdown fences. No explanations. No preamble. Just code.
- Do not remove any functionality. Only fix issues and add missing security/quality patterns.
- Extract hardcoded secrets into process.env variables and add a comment at the top listing required env vars.
- Add helmet, cors, and rate-limiting middleware if missing (include the require/import statements).
- Wrap all async operations in proper error handling.
- Remove all console.log statements (keep console.error and console.warn).
- Replace eval() with safer alternatives.
- Sanitize any innerHTML assignments.
- Replace hardcoded localhost URLs with process.env variables.
- Add input validation where request body/params are used without checks.

ISSUES FOUND:
${findings.map(f => `[${f.severity.toUpperCase()}] Line ${f.line}: ${f.message} — ${f.snippet || ''}`).join('\n')}

SOURCE CODE:
${code}`

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: prompt }]
        }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 8192
        }
      })
    }
  )

  if (!response.ok) {
    const errorBody = await response.text()
    throw new Error(`Gemini API error ${response.status}: ${errorBody}`)
  }

  const data = await response.json()

  if (!data.candidates || !data.candidates[0]) {
    throw new Error('Gemini returned no candidates')
  }

  let fixedCode = data.candidates[0].content.parts[0].text

  // Strip markdown code fences
  fixedCode = fixedCode.replace(/^```[\w]*\n?/gm, '').replace(/^```\n?/gm, '').trim()

  return fixedCode
}

module.exports = { fixCode }
