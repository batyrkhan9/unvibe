function getLineNumber(code, index) {
  return code.substring(0, index).split('\n').length
}

function scanPatterns(code, filename = 'unknown') {
  const findings = []
  const lines = code.split('\n')

  // Helper to add a finding
  function addFinding(id, severity, category, line, message, snippet) {
    findings.push({ id, severity, category, line, message, snippet: snippet ? snippet.trim() : '' })
  }

  // 1. hardcoded-api-key
  const apiKeyPatterns = [
    /sk-[a-zA-Z0-9]{20,}/g,
    /pk_live_[a-zA-Z0-9]+/g,
    /pk_test_[a-zA-Z0-9]+/g,
    /AKIA[A-Z0-9]{16}/g,
    /ghp_[a-zA-Z0-9]{36}/g,
    /SG\.[a-zA-Z0-9_-]{20,}\.[a-zA-Z0-9_-]{20,}/g,
  ]

  for (const pattern of apiKeyPatterns) {
    let match
    while ((match = pattern.exec(code)) !== null) {
      const lineNum = getLineNumber(code, match.index)
      addFinding('hardcoded-api-key', 'critical', 'security', lineNum, 'Hardcoded API key found', lines[lineNum - 1])
    }
  }

  // Variable assignments with string values (apiKey, api_key, API_KEY, secret, password)
  const varAssignPattern = /(?:apiKey|api_key|API_KEY|secret|password|SECRET|PASSWORD|JWT_SECRET|STRIPE_KEY|SENDGRID_API_KEY)\s*=\s*["']([^"']{8,})["']/g
  let match
  while ((match = varAssignPattern.exec(code)) !== null) {
    const lineNum = getLineNumber(code, match.index)
    // Avoid double-reporting
    if (!findings.some(f => f.id === 'hardcoded-api-key' && f.line === lineNum)) {
      addFinding('hardcoded-api-key', 'critical', 'security', lineNum, 'Hardcoded secret/credential found', lines[lineNum - 1])
    }
  }

  // 2. hardcoded-db-string
  const dbPattern = /(?:mongodb:\/\/|mongodb\+srv:\/\/|postgres:\/\/|postgresql:\/\/|mysql:\/\/)[^\s"'`]+/g
  while ((match = dbPattern.exec(code)) !== null) {
    const lineNum = getLineNumber(code, match.index)
    addFinding('hardcoded-db-string', 'critical', 'security', lineNum, 'Hardcoded database connection string found', lines[lineNum - 1])
  }

  // 3. console-log (not console.error or console.warn)
  const consoleLogPattern = /console\.log\s*\(/g
  while ((match = consoleLogPattern.exec(code)) !== null) {
    const lineNum = getLineNumber(code, match.index)
    addFinding('console-log', 'warning', 'quality', lineNum, 'console.log() left in production code', lines[lineNum - 1])
  }

  // 4. hardcoded-localhost
  const localhostPattern = /["'`][^"'`]*(localhost:|127\.0\.0\.1|0\.0\.0\.0)[^"'`]*["'`]/g
  while ((match = localhostPattern.exec(code)) !== null) {
    const lineNum = getLineNumber(code, match.index)
    addFinding('hardcoded-localhost', 'warning', 'quality', lineNum, 'Hardcoded localhost URL found', lines[lineNum - 1])
  }

  // 5. eval-usage
  const evalPattern = /\beval\s*\(/g
  while ((match = evalPattern.exec(code)) !== null) {
    const lineNum = getLineNumber(code, match.index)
    addFinding('eval-usage', 'critical', 'security', lineNum, 'eval() usage detected — severe security risk', lines[lineNum - 1])
  }

  // 6. innerhtml-usage (where value is not a static string)
  const innerhtmlPattern = /\.innerHTML\s*=\s*(?!["'`][^"'`]*["'`]\s*;)/g
  while ((match = innerhtmlPattern.exec(code)) !== null) {
    const lineNum = getLineNumber(code, match.index)
    addFinding('innerhtml-usage', 'critical', 'security', lineNum, 'Unsafe innerHTML assignment — potential XSS vulnerability', lines[lineNum - 1])
  }

  // 7. sql-concatenation
  const sqlConcatPattern = /["'`](?:SELECT|INSERT|UPDATE|DELETE|DROP)[^"'`]*["'`]\s*\+|`(?:SELECT|INSERT|UPDATE|DELETE|DROP)[^`]*\$\{/gi
  while ((match = sqlConcatPattern.exec(code)) !== null) {
    const lineNum = getLineNumber(code, match.index)
    addFinding('sql-concatenation', 'critical', 'security', lineNum, 'SQL injection risk — string concatenation in query', lines[lineNum - 1])
  }

  // 8. no-try-catch (fetch/axios calls not inside try or without .catch)
  const fetchPattern = /(?:fetch\s*\(|axios\s*\.)/g
  while ((match = fetchPattern.exec(code)) !== null) {
    const lineNum = getLineNumber(code, match.index)
    // Check surrounding context (200 chars before)
    const context = code.substring(Math.max(0, match.index - 200), match.index)
    const hasOpenTry = (context.match(/\btry\s*\{/g) || []).length > (context.match(/\}\s*catch/g) || []).length
    // Check 200 chars after for .catch
    const afterContext = code.substring(match.index, match.index + 200)
    const hasCatch = /\.catch\s*\(/.test(afterContext)

    if (!hasOpenTry && !hasCatch) {
      addFinding('no-try-catch', 'warning', 'quality', lineNum, 'fetch()/axios call without error handling', lines[lineNum - 1])
    }
  }

  // 9. todo-fixme
  const todoPattern = /\/\/\s*(TODO|FIXME|HACK|XXX)\b/g
  while ((match = todoPattern.exec(code)) !== null) {
    const lineNum = getLineNumber(code, match.index)
    const tag = match[1]
    addFinding('todo-fixme', 'info', 'quality', lineNum, `${tag} comment left in code`, lines[lineNum - 1])
  }

  // 10. commented-code (3+ consecutive lines with code characters)
  const codeCharsRegex = /[=(){};\[\]]/
  let consecutiveCount = 0
  let consecutiveStart = -1

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim()
    if (trimmed.startsWith('//') && codeCharsRegex.test(trimmed)) {
      if (consecutiveCount === 0) consecutiveStart = i
      consecutiveCount++
      if (consecutiveCount >= 3) {
        const already = findings.some(f => f.id === 'commented-code' && f.line === consecutiveStart + 1)
        if (!already) {
          addFinding('commented-code', 'info', 'quality', consecutiveStart + 1, 'Commented-out code block detected', lines[consecutiveStart])
        }
      }
    } else {
      consecutiveCount = 0
      consecutiveStart = -1
    }
  }

  // 11. large-function
  const funcPattern = /(?:function\s+\w+|(?:const|let|var)\s+\w+\s*=\s*(?:async\s+)?(?:function|\([^)]*\)\s*=>))/g
  while ((match = funcPattern.exec(code)) !== null) {
    // Find the opening brace
    let braceStart = code.indexOf('{', match.index + match[0].length)
    if (braceStart === -1) continue

    let depth = 1
    let pos = braceStart + 1
    while (pos < code.length && depth > 0) {
      if (code[pos] === '{') depth++
      else if (code[pos] === '}') depth--
      pos++
    }

    const funcBody = code.substring(braceStart, pos)
    const lineCount = funcBody.split('\n').length

    if (lineCount > 50) {
      const lineNum = getLineNumber(code, match.index)
      addFinding('large-function', 'warning', 'quality', lineNum, `Function body is ${lineCount} lines (exceeds 50 line limit)`, lines[lineNum - 1])
    }
  }

  return findings
}

module.exports = { scanPatterns }
