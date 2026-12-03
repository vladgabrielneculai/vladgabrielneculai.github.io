// Prints the CV page made by make-cv.py to an A4 PDF with Playwright's Chromium.
// Usage: node scripts/cv-pdf.cjs <page.html> <out.pdf>   (see `npm run cv`)
const path = require('node:path')
const { chromium } = require('playwright')
;(async () => {
  const [, , src, pdf] = process.argv
  const browser = await chromium.launch()
  const page = await browser.newPage()
  await page.goto('file://' + path.resolve(src), { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  // The CV is one A4 page: if the content no longer fits, say so rather than cut it off.
  const over = await page.evaluate(() => [...document.querySelectorAll('aside, main')].map((el) => el.scrollHeight - el.clientHeight).filter((d) => d > 1))
  if (over.length) {
    console.error(`The CV no longer fits on one page (${Math.max(...over)} px too long). Shorten the content or tighten scripts/make-cv.py.`)
    process.exit(1)
  }
  await page.pdf({ path: pdf, format: 'A4', printBackground: true, preferCSSPageSize: true })
  await browser.close()
  console.log('CV written to', pdf)
})()
