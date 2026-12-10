import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import fs from 'node:fs'
import path from 'node:path'

const WIDTHS = [320, 360, 390, 768, 1024, 1280, 1920]
const SCREENSHOT_WIDTHS = [360, 768, 1280]

const PUBLIC_ROUTES = ['/', '/login', '/design']
const APP_ROUTES = [
  '/app/dashboard',
  '/app/customers',
  '/app/customers/cust-1',
  '/app/customers/new',
  '/app/machines',
  '/app/machines/mach-1',
  '/app/machines/new',
  '/app/installments',
  '/app/payments',
  '/app/documents',
  '/app/reminders',
  '/app/settings',
  '/app/sales/new',
]

const MODES: Array<{ lang: 'en' | 'ur'; theme: 'light' | 'dark' }> = [
  { lang: 'en', theme: 'light' },
  { lang: 'en', theme: 'dark' },
  { lang: 'ur', theme: 'light' },
  { lang: 'ur', theme: 'dark' },
]

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'screenshots')

function sanitizeRouteName(route: string): string {
  if (route === '/') return 'landing'
  return route.replace(/^\//, '').replace(/\//g, '_')
}

async function installModeInitScript(page: Page, lang: 'en' | 'ur', theme: 'light' | 'dark') {
  await page.addInitScript(
    ({ l, t }) => {
      localStorage.setItem('hm_lang', l)
      localStorage.setItem('hm_theme', t)
      const apply = () => {
        if (!document.documentElement) return
        document.documentElement.lang = l
        document.documentElement.dir = l === 'ur' ? 'rtl' : 'ltr'
        document.documentElement.setAttribute('data-theme', t)
      }
      if (document.documentElement) apply()
      else document.addEventListener('DOMContentLoaded', apply, { once: true })
    },
    { l: lang, t: theme }
  )
}

async function signInIfNeeded(page: Page) {
  await page.goto('/login', { waitUntil: 'networkidle' })
  const emailInput = page.locator('input[type="email"]').first()
  await emailInput.waitFor({ state: 'visible', timeout: 10_000 })
  await emailInput.fill('tariq@heavymach.pk')
  await page.locator('input[type="password"]').first().fill('admin123')
  await page.locator('button[type="submit"]').click()
  await page.waitForURL('**/app/dashboard', { timeout: 10_000 })
}

async function runDomLayoutAndContrastAudit(page: Page) {
  return page.evaluate(() => {
    const docOverflow =
      document.documentElement.scrollWidth > document.documentElement.clientWidth + 1

    // 1. Check text overflow on clipped/ellipsis containers (except intentional name truncation)
    const overflowViolations: string[] = []
    const allElements = Array.from(document.querySelectorAll<HTMLElement>('*'))
    for (const el of allElements) {
      if (el.classList.contains('sr-only')) continue
      const style = window.getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden') continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue

      const isIntentionalNameTruncate =
        el.classList.contains('truncate') &&
        (el.getAttribute('dir') === 'auto' || el.tagName === 'P' || el.tagName === 'DIV' || el.tagName === 'SPAN')

      // Check buttons, tabs, status chips, headings for any text clipping
      const mustNotClip =
        el.tagName === 'BUTTON' ||
        el.getAttribute('role') === 'tab' ||
        el.getAttribute('role') === 'status' ||
        el.tagName === 'H1' ||
        el.tagName === 'H2' ||
        el.tagName === 'TH'

      if (mustNotClip && el.scrollWidth > el.clientWidth + 2) {
        overflowViolations.push(
          `Clipped ${el.tagName} (${el.textContent?.trim().slice(0, 30)}): scrollW=${el.scrollWidth} > clientW=${el.clientWidth}`
        )
      } else if (
        !isIntentionalNameTruncate &&
        (style.overflowX === 'hidden' || style.textOverflow === 'ellipsis') &&
        el.scrollWidth > el.clientWidth + 2 &&
        el.children.length === 0 &&
        (el.textContent?.trim().length ?? 0) > 0
      ) {
        overflowViolations.push(
          `Overflow ${el.tagName} (${el.textContent?.trim().slice(0, 30)}): scrollW=${el.scrollWidth} > clientW=${el.clientWidth}`
        )
      }
    }

    // 2. Check button dimensions (>= 44px in both width and height) and interactive overlaps
    const smallButtons: string[] = []
    interface Box {
      left: number
      top: number
      right: number
      bottom: number
    }
    function getClippedRect(el: HTMLElement): Box | null {
      const r = el.getBoundingClientRect()
      let left = r.left
      let top = r.top
      let right = r.right
      let bottom = r.bottom
      let cur = el.parentElement
      while (cur && cur !== document.body) {
        const cs = window.getComputedStyle(cur)
        if (
          cs.overflowX === 'hidden' ||
          cs.overflowX === 'auto' ||
          cs.overflowX === 'scroll' ||
          cs.overflowY === 'hidden' ||
          cs.overflowY === 'auto' ||
          cs.overflowY === 'scroll'
        ) {
          const cr = cur.getBoundingClientRect()
          left = Math.max(left, cr.left)
          top = Math.max(top, cr.top)
          right = Math.min(right, cr.right)
          bottom = Math.min(bottom, cr.bottom)
        }
        cur = cur.parentElement
      }
      if (right - left <= 1 || bottom - top <= 1) return null
      return { left, top, right, bottom }
    }

    const interactiveRects: Array<{ label: string; box: Box; isFixed: boolean }> = []

    const interactiveEls = Array.from(
      document.querySelectorAll<HTMLElement>(
        'button, a[href], input:not([type="hidden"]), select, textarea, [role="tab"]'
      )
    )

    for (const el of interactiveEls) {
      const style = window.getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
        continue
      }
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue

      const label = `${el.tagName}:${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24)}`

      if (el.tagName === 'BUTTON' || el.getAttribute('role') === 'tab') {
        if (rect.width < 43.5 || rect.height < 43.5) {
          smallButtons.push(`${label} (${Math.round(rect.width)}x${Math.round(rect.height)})`)
        }
      }

      const clipped = getClippedRect(el)
      if (!clipped) continue
      if (clipped.bottom < 0 || clipped.top > window.innerHeight) continue

      // Check if fixed overlay (FAB)
      let isFixed = false
      let p: HTMLElement | null = el
      while (p) {
        if (window.getComputedStyle(p).position === 'fixed') {
          isFixed = true
          break
        }
        p = p.parentElement
      }

      interactiveRects.push({ label, box: clipped, isFixed })
    }

    const overlaps: string[] = []
    for (let i = 0; i < interactiveRects.length; i++) {
      for (let j = i + 1; j < interactiveRects.length; j++) {
        const A = interactiveRects[i]
        const B = interactiveRects[j]
        // Fixed FAB intentionally floats over scrolling content until scrolled past
        if (A.isFixed !== B.isFixed) continue
        const a = A.box
        const b = B.box
        const ix = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left))
        const iy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
        if (ix > 2 && iy > 2) {
          overlaps.push(`${A.label} overlaps ${B.label}`)
        }
      }
    }

    // 3. Contrast audit on visible text nodes
    function parseRgb(str: string): [number, number, number, number] | null {
      const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/)
      if (!m) return null
      return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])]
    }
    function blend(fg: [number, number, number, number], bg: [number, number, number]): [number, number, number] {
      const a = fg[3]
      return [
        Math.round(fg[0] * a + bg[0] * (1 - a)),
        Math.round(fg[1] * a + bg[1] * (1 - a)),
        Math.round(fg[2] * a + bg[2] * (1 - a)),
      ]
    }
    function getEffectiveBg(el: HTMLElement): [number, number, number] {
      const chain: [number, number, number, number][] = []
      let cur: HTMLElement | null = el
      while (cur) {
        const bg = parseRgb(window.getComputedStyle(cur).backgroundColor)
        if (bg && bg[3] > 0) chain.push(bg)
        cur = cur.parentElement
      }
      let result: [number, number, number] = [255, 255, 255]
      for (let i = chain.length - 1; i >= 0; i--) {
        result = blend(chain[i], result)
      }
      return result
    }
    function relLum([r, g, b]: [number, number, number]): number {
      const [rl, gl, bl] = [r, g, b].map(v => {
        const s = v / 255
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
      })
      return 0.2126 * rl + 0.7152 * gl + 0.0722 * bl
    }
    function contrastRatio(a: [number, number, number], b: [number, number, number]): number {
      const la = relLum(a)
      const lb = relLum(b)
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
    }

    const contrastFailures: string[] = []
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    let node: Node | null
    while ((node = walker.nextNode())) {
      if (!node.textContent || !node.textContent.trim()) continue
      const el = node.parentElement
      if (!el) continue
      const style = window.getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      if (el.classList.contains('sr-only')) continue

      const fgParsed = parseRgb(style.color)
      if (!fgParsed) continue
      const bg = getEffectiveBg(el)
      const fg = fgParsed[3] < 1 ? blend(fgParsed, bg) : ([fgParsed[0], fgParsed[1], fgParsed[2]] as [number, number, number])
      const ratio = contrastRatio(fg, bg)

      const fontSize = parseFloat(style.fontSize)
      const fontWeight = parseInt(style.fontWeight, 10) || 400
      const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700)
      const threshold = isLarge ? 3.0 : 4.5

      if (ratio < threshold) {
        contrastFailures.push(
          `Low contrast (${ratio.toFixed(2)} < ${threshold}) on "${node.textContent.trim().slice(0, 28)}" fg=rgb(${fg.join(',')}) bg=rgb(${bg.join(',')})`
        )
      }
    }

    return {
      docOverflow,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      overflowViolations: overflowViolations.slice(0, 10),
      smallButtons: smallButtons.slice(0, 10),
      overlaps: overlaps.slice(0, 10),
      contrastFailures: Array.from(new Set(contrastFailures)).slice(0, 10),
    }
  })
}

test.describe.configure({ mode: 'parallel' })

test.describe('Visual, Layout, Accessibility & Contrast Gates', () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })
  })

  for (const mode of MODES) {
    test(`Audit all routes in ${mode.lang} / ${mode.theme}`, async ({ page }) => {
      const consoleIssues: string[] = []
      page.on('console', msg => {
        if (msg.type() === 'error' || msg.type() === 'warning') {
          consoleIssues.push(`[${msg.type()}] ${msg.text()}`)
        }
      })
      page.on('pageerror', err => {
        consoleIssues.push(`[pageerror] ${err.message}`)
      })

      await installModeInitScript(page, mode.lang, mode.theme)

      // Public routes first
      for (const route of PUBLIC_ROUTES) {
        await page.setViewportSize({ width: 1280, height: 800 })
        await page.goto(route, { waitUntil: 'networkidle' })
        await page.waitForTimeout(80)

        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 800 })
          await page.locator('h1').first().waitFor({ state: 'visible', timeout: 10_000 })
          await page.waitForTimeout(80)

          const audit = await runDomLayoutAndContrastAudit(page)
          expect(audit.docOverflow, `Horizontal scroll at ${route} w=${width} (${mode.lang}/${mode.theme}): ${audit.scrollWidth} > ${audit.clientWidth}`).toBe(false)
          expect(audit.overflowViolations, `Text overflow at ${route} w=${width} (${mode.lang}/${mode.theme})`).toEqual([])
          expect(audit.smallButtons, `Small buttons at ${route} w=${width} (${mode.lang}/${mode.theme})`).toEqual([])
          expect(audit.overlaps, `Overlapping elements at ${route} w=${width} (${mode.lang}/${mode.theme})`).toEqual([])
          expect(audit.contrastFailures, `Contrast failures at ${route} w=${width} (${mode.lang}/${mode.theme})`).toEqual([])

          if (
            SCREENSHOT_WIDTHS.includes(width) &&
            (mode.theme === 'light' || route === '/app/dashboard' || route === '/design')
          ) {
            const name = `${sanitizeRouteName(route)}__${mode.lang}_${mode.theme}_${width}.png`
            await page.screenshot({ path: path.join(SCREENSHOT_DIR, name), fullPage: false })
          }
        }

        // Axe-core at 360 and 1280
        for (const axeWidth of [360, 1280]) {
          await page.setViewportSize({ width: axeWidth, height: 800 })
          await page.waitForTimeout(40)
          const results = await new AxeBuilder({ page }).analyze()
          const serious = results.violations.filter(
            v => v.impact === 'serious' || v.impact === 'critical'
          )
          expect(serious, `Axe violations at ${route} w=${axeWidth} (${mode.lang}/${mode.theme})`).toEqual([])
        }
      }

      // Sign in for protected routes
      await page.setViewportSize({ width: 1280, height: 800 })
      await signInIfNeeded(page)

      for (const route of APP_ROUTES) {
        await page.setViewportSize({ width: 1280, height: 800 })
        await page.goto(route, { waitUntil: 'networkidle' })
        await page.waitForSelector('h1', { timeout: 10_000 })
        await page.waitForTimeout(300) // allow mock repo 150ms delay to settle
        expect(page.url(), `Expected to stay on ${route}, got ${page.url()}`).toContain(route)

        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 800 })
          await page.locator('h1').first().waitFor({ state: 'visible', timeout: 10_000 })
          await page.waitForTimeout(80)

          const audit = await runDomLayoutAndContrastAudit(page)
          expect(audit.docOverflow, `Horizontal scroll at ${route} w=${width} (${mode.lang}/${mode.theme}): ${audit.scrollWidth} > ${audit.clientWidth}`).toBe(false)
          expect(audit.overflowViolations, `Text overflow at ${route} w=${width} (${mode.lang}/${mode.theme})`).toEqual([])
          expect(audit.smallButtons, `Small buttons at ${route} w=${width} (${mode.lang}/${mode.theme})`).toEqual([])
          expect(audit.overlaps, `Overlapping elements at ${route} w=${width} (${mode.lang}/${mode.theme})`).toEqual([])
          expect(audit.contrastFailures, `Contrast failures at ${route} w=${width} (${mode.lang}/${mode.theme})`).toEqual([])

          if (
            SCREENSHOT_WIDTHS.includes(width) &&
            (mode.theme === 'light' || route === '/app/dashboard' || route === '/design')
          ) {
            const name = `${sanitizeRouteName(route)}__${mode.lang}_${mode.theme}_${width}.png`
            await page.screenshot({ path: path.join(SCREENSHOT_DIR, name), fullPage: false })
          }
        }

        // Axe-core at 360 and 1280
        for (const axeWidth of [360, 1280]) {
          await page.setViewportSize({ width: axeWidth, height: 800 })
          await page.waitForTimeout(40)
          const results = await new AxeBuilder({ page }).analyze()
          const serious = results.violations.filter(
            v => v.impact === 'serious' || v.impact === 'critical'
          )
          expect(serious, `Axe violations at ${route} w=${axeWidth} (${mode.lang}/${mode.theme})`).toEqual([])
        }
      }

      expect(consoleIssues, `Console errors/warnings in ${mode.lang}/${mode.theme}`).toEqual([])
    })
  }
})
