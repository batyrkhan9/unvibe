function calculateScore(findings) {
  let score = 100

  for (const finding of findings) {
    if (finding.severity === 'critical') score -= 15
    else if (finding.severity === 'warning') score -= 5
    else if (finding.severity === 'info') score -= 1
  }

  return Math.max(0, score)
}

function generateFixSummary(beforeFindings, afterFindings) {
  const afterIds = afterFindings.map(f => f.id)

  const fixedFindings = beforeFindings.filter(bf => {
    // Count as fixed if there's one fewer of this id in after
    const beforeCount = beforeFindings.filter(f => f.id === bf.id).length
    const afterCount = afterFindings.filter(f => f.id === bf.id).length
    return afterCount < beforeCount
  })

  // Count by category
  function countFixed(ids) {
    let count = 0
    const secretIds = new Set(ids)
    const beforeCounts = {}
    const afterCounts = {}

    for (const f of beforeFindings) {
      if (secretIds.has(f.id)) beforeCounts[f.id] = (beforeCounts[f.id] || 0) + 1
    }
    for (const f of afterFindings) {
      if (secretIds.has(f.id)) afterCounts[f.id] = (afterCounts[f.id] || 0) + 1
    }

    for (const id of ids) {
      count += Math.max(0, (beforeCounts[id] || 0) - (afterCounts[id] || 0))
    }
    return count
  }

  return {
    totalFixed: Math.max(0, beforeFindings.length - afterFindings.length),
    secretsExtracted: countFixed(['hardcoded-api-key', 'hardcoded-db-string']),
    securityPatches: countFixed(['no-helmet', 'no-rate-limit', 'no-cors', 'eval-usage', 'innerhtml-usage', 'sql-concatenation']),
    consoleLogsRemoved: countFixed(['console-log']),
    errorHandlersAdded: countFixed(['no-try-catch'])
  }
}

module.exports = { calculateScore, generateFixSummary }
