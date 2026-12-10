import type { Customer, Machine, Sale, SearchResult } from '@/data/types'

// Muhammad name variants normalization
const MUHAMMAD_VARIANTS = [
  'muhammad', 'mohammad', 'muhammed', 'mohammed', 'mohamad', 'muhamed',
  'md', 'mhd', 'muh',
]

/**
 * Normalize a string for search comparison:
 * - lowercase
 * - remove extra spaces, hyphens
 * - normalize Muhammad variants
 */
export function normalizeForSearch(input: string): string {
  let s = input.toLowerCase().trim()
  // Normalize spaces and hyphens
  s = s.replace(/[-\s]+/g, ' ')
  // Normalize Muhammad variants
  for (const variant of MUHAMMAD_VARIANTS) {
    s = s.replace(new RegExp(`\\b${variant}\\b`, 'g'), 'muhammad')
  }
  return s
}

/**
 * Mask a CNIC for display: 35202-*******-1
 */
export function maskCnic(cnic: string): string {
  const clean = cnic.replace(/[^0-9]/g, '')
  if (clean.length !== 13) return cnic
  return `${clean.slice(0, 5)}-*******-${clean.slice(12)}`
}

/**
 * Mask a phone for display: +92 3xx ***-xxxx
 */
export function maskPhone(phone: string): string {
  return phone // phones are not masked by default in this design
}

/**
 * Highlight matching parts of text
 */
export interface HighlightSegment {
  text: string
  highlight: boolean
}

export function highlightMatch(text: string, query: string): HighlightSegment[] {
  if (!query.trim()) return [{ text, highlight: false }]

  const normalizedText = normalizeForSearch(text)
  const normalizedQuery = normalizeForSearch(query)

  const segments: HighlightSegment[] = []
  const index = normalizedText.indexOf(normalizedQuery)

  if (index === -1) {
    // Try word-by-word
    return [{ text, highlight: false }]
  }

  if (index > 0) {
    segments.push({ text: text.slice(0, index), highlight: false })
  }
  segments.push({ text: text.slice(index, index + normalizedQuery.length), highlight: true })
  if (index + normalizedQuery.length < text.length) {
    segments.push({ text: text.slice(index + normalizedQuery.length), highlight: false })
  }

  return segments
}

/**
 * Score a search result (higher = better match)
 */
function scoreMatch(normalized: string, query: string): number {
  if (normalized === query) return 100
  if (normalized.startsWith(query)) return 80
  if (normalized.includes(query)) return 60
  // Word boundary match
  const words = normalized.split(' ')
  if (words.some(w => w.startsWith(query))) return 50
  if (words.some(w => w.includes(query))) return 30
  return 0
}

export interface SearchContext {
  customers: Customer[]
  machines: Machine[]
  sales: Sale[]
}

/**
 * Perform a global search across customers, machines, and sales.
 * Searches: customer name, phone, CNIC, chassis number, engine number.
 */
export function globalSearch(query: string, ctx: SearchContext): SearchResult[] {
  if (!query || query.trim().length < 1) return []

  const normalizedQuery = normalizeForSearch(query)
  const results: (SearchResult & { score: number })[] = []

  // Search customers
  for (const customer of ctx.customers) {
    const fields = [
      { value: customer.name, weight: 1 },
      { value: customer.nameUrdu || '', weight: 1 },
      { value: customer.phone.replace(/\s/g, ''), weight: 0.9 },
      { value: customer.cnic.replace(/-/g, ''), weight: 0.9 },
      { value: customer.cnic, weight: 0.9 },
    ]

    let bestScore = 0
    for (const field of fields) {
      if (!field.value) continue
      const normalized = normalizeForSearch(field.value)
      const score = scoreMatch(normalized, normalizedQuery) * field.weight
      if (score > bestScore) bestScore = score
    }

    if (bestScore > 0) {
      results.push({
        type: 'customer',
        id: customer.id,
        primaryText: customer.name,
        secondaryText: `${customer.phone} · ${customer.city}`,
        photoUrl: customer.photoUrl,
        url: `/customers/${customer.id}`,
        score: bestScore + 10, // boost customers slightly
      })
    }
  }

  // Search machines by chassis / engine number
  for (const machine of ctx.machines) {
    const fields = [
      { value: machine.chassisNumber, weight: 1 },
      { value: machine.engineNumber, weight: 0.9 },
      { value: `${machine.brand} ${machine.model}`, weight: 0.8 },
    ]

    let bestScore = 0
    for (const field of fields) {
      const normalized = normalizeForSearch(field.value)
      const score = scoreMatch(normalized, normalizedQuery) * field.weight
      if (score > bestScore) bestScore = score
    }

    if (bestScore > 0) {
      results.push({
        type: 'machine',
        id: machine.id,
        primaryText: `${machine.brand} ${machine.model}`,
        secondaryText: `Chassis: ${machine.chassisNumber}`,
        photoUrl: machine.photoUrls[0],
        status: machine.status,
        url: `/machines/${machine.id}`,
        score: bestScore,
      })
    }
  }

  // Sort by score descending
  results.sort((a, b) => b.score - a.score)

  return results.slice(0, 20)
}
