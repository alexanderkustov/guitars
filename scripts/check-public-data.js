import { readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, join } from 'node:path'

// Check the formats used in catalogue details and canvas decals. Never include
// the matched text in build logs, which may also be public.
const checks = [
  ['private field', /\b(?:serial(?:[ _-]?(?:number|no))?s?|valuations?|(?:market|insured|estimated)[ _-]?value|purchase(?:[ _-]?(?:date|price))?|price|receipts?|owner[ _-]?notes?)\b/i],
  ['possible numbered instrument', /#\d{7,}(?=\)|["'`]|$)/m],
  // Three.js uses a string of six zeros for hex colour padding.
  ['possible stamped identifier', /["'`>](?!0{6}["'`])(?:[a-z]{1,4}[ -]?)?(?:\d{6,}|\d(?: \d){5,})["'`<]/i],
  ['monetary amount', /[$€£¥]\s*\d|\b(?:USD|EUR|GBP|CAD)\s*\d|\d\s*(?:USD|EUR|GBP|CAD)\b/i]
]

function check(path) {
  if (/^(?:private|\.env)(?:\.|$)|\.private\./i.test(basename(path))) {
    console.error(`Private file or directory in public assets: ${path}`)
    process.exitCode = 1
    return
  }
  if (statSync(path).isDirectory()) {
    for (const name of readdirSync(path)) check(join(path, name))
    return
  }

  const bytes = readFileSync(path)
  if (bytes.includes(0)) return // Binary assets need manual review.
  const text = bytes.toString('utf8')
  for (const [reason, pattern] of checks) {
    const match = pattern.exec(text)
    if (!match) continue
    const line = text.slice(0, match.index).split('\n').length
    console.error(`${path}:${line} — ${reason}. Keep private records outside the repository.`)
    process.exitCode = 1
  }
}

for (const path of process.argv.slice(2)) check(path)
