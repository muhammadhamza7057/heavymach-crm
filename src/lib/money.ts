/**
 * PKR money formatting utilities.
 * All amounts stored as integer rupees. Never use floats for currency.
 */

const PKR_FORMATTER = new Intl.NumberFormat('en-PK', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

/**
 * Format an integer rupee amount as "Rs 1,250,000"
 */
export function formatMoney(amountRs: number): string {
  return `Rs ${PKR_FORMATTER.format(Math.round(amountRs))}`
}

/**
 * Format compact: "Rs 12.5L" for display in tight spaces
 */
export function formatMoneyCompact(amountRs: number): string {
  if (amountRs >= 10_000_000) {
    return `Rs ${(amountRs / 10_000_000).toFixed(1)}Cr`
  }
  if (amountRs >= 100_000) {
    return `Rs ${(amountRs / 100_000).toFixed(1)}L`
  }
  if (amountRs >= 1_000) {
    return `Rs ${(amountRs / 1_000).toFixed(0)}K`
  }
  return formatMoney(amountRs)
}

/**
 * Parse a formatted money string back to integer
 */
export function parseMoney(value: string): number {
  const cleaned = value.replace(/[^0-9]/g, '')
  return parseInt(cleaned, 10) || 0
}

/**
 * Amount in words for confirmation step (e.g. "Five Hundred Thousand")
 * Simplified for PKR ranges up to ~20 crore
 */
export function amountInWords(amountRs: number): string {
  if (amountRs <= 0) return 'Zero rupees'

  const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
    'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

  function below100(n: number): string {
    if (n < 20) return ones[n]
    return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '')
  }

  function below1000(n: number): string {
    if (n < 100) return below100(n)
    return ones[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + below100(n % 100) : '')
  }

  function convert(n: number): string {
    if (n === 0) return ''
    if (n < 1000) return below1000(n)
    if (n < 100000) return below1000(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + below1000(n % 1000) : '')
    if (n < 10000000) return below1000(Math.floor(n / 100000)) + ' lakh' + (n % 100000 ? ' ' + convert(n % 100000) : '')
    return below1000(Math.floor(n / 10000000)) + ' crore' + (n % 10000000 ? ' ' + convert(n % 10000000) : '')
  }

  const words = convert(Math.round(amountRs))
  return words.charAt(0).toUpperCase() + words.slice(1) + ' rupees'
}
