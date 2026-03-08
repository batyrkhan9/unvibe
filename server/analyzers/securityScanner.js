function scanSecurity(code, filename = 'unknown') {
  const findings = []

  function addFinding(id, severity, message) {
    findings.push({
      id,
      severity,
      category: 'security',
      line: 0,
      message,
      snippet: ''
    })
  }

  const hasExpress = /express\s*\(\s*\)/.test(code)
  const hasRoutes = /app\.(get|post|put|delete|patch)\s*\(/.test(code)
  const hasReqBodyOrParams = /req\.(body|params)/.test(code)

  // no-helmet
  if (hasExpress && !/helmet/.test(code)) {
    addFinding('no-helmet', 'critical', 'Missing helmet middleware — no HTTP security headers set')
  }

  // no-rate-limit
  if (hasRoutes && !/rate.?limit|rateLimit|express-rate-limit/i.test(code)) {
    addFinding('no-rate-limit', 'critical', 'No rate limiting — API is vulnerable to abuse and DoS attacks')
  }

  // no-cors
  if (hasExpress && !/\bcors\b/.test(code)) {
    addFinding('no-cors', 'warning', 'No CORS configuration — cross-origin requests are uncontrolled')
  }

  // no-input-validation
  if (hasReqBodyOrParams) {
    const hasValidation = /\b(zod|joi|yup|express-validator|Joi|z\.)\b/.test(code)
    const hasFalsyCheck = /if\s*\(\s*!?\s*req\.(body|params)/.test(code)
    if (!hasValidation && !hasFalsyCheck) {
      addFinding('no-input-validation', 'warning', 'No input validation on request body/params — potential for malformed data')
    }
  }

  // no-auth-middleware
  const routeCount = (code.match(/app\.(get|post|put|delete|patch)\s*\(/g) || []).length
  if (routeCount >= 3) {
    const hasAuth = /authorization|bearer|jwt|session|req\.user|passport|authenticate|verifyToken/i.test(code)
    if (!hasAuth) {
      addFinding('no-auth-middleware', 'warning', 'No authentication middleware detected — routes are publicly accessible')
    }
  }

  // no-env-usage
  if (!/process\.env/.test(code)) {
    // Only flag if there appear to be config values
    const hasConfigLike = /=\s*["'][a-zA-Z0-9_\-\.@:/]{10,}["']/.test(code)
    if (hasConfigLike) {
      addFinding('no-env-usage', 'warning', 'No process.env usage detected — configuration values may be hardcoded')
    }
  }

  // no-https-redirect
  if (hasExpress && !/https|redirect.*https|req\.secure|x-forwarded-proto/i.test(code)) {
    addFinding('no-https-redirect', 'info', 'No HTTPS redirect or enforcement detected')
  }

  return findings
}

module.exports = { scanSecurity }
