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
  await page.pdf({ path: pdf, format: 'A4', printBackground: true, preferCSSPageSize: true })
  await browser.close()
  console.log('CV written to', pdf)
})()
