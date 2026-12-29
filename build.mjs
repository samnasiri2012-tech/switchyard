import { readFileSync as read, writeFileSync as write, existsSync, mkdirSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

mkdirSync('dist', { recursive: true })
const names = [
  'sail',
  ...Array.from({ length: 4 }, (_, i) => ['island' + i, 'tall' + i]).flat(),
  ...Array.from({ length: 5 }, (_, i) => [
    'engine' + i,
    'coach' + i,
    'vengine' + i,
    'vcoach' + i,
  ]).flat(),
]
const b64 = (file) => read(file).toString('base64')
const asText = (file) => read(file, 'utf8')
if (process.argv.includes('--compress')) {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    headless: true,
  })
  try {
    const page = await browser.newPage()
    for (const name of names) {
      if (process.argv.includes('--vertical') && !/^(?:v|tall)/.test(name)) continue
      if (process.argv.includes('--vehicles') && /^(island|tall)/.test(name)) continue
      const file = 'build/' + name + '.png'
      if (!existsSync(file)) continue
      const { url, clips } = await page.evaluate(
        async ({ data, atlas }) => {
          const img = new Image()
          img.src = 'data:image/png;base64,' + data
          await img.decode()
          const c = document.createElement('canvas')
          c.width = img.width
          c.height = img.height
          const ctx = c.getContext('2d')
          ctx.drawImage(img, 0, 0)
          let clips = 0
          if (atlas) {
            const rgba = ctx.getImageData(0, 0, c.width, c.height).data
            const size = c.width / 13
            for (let y = 0; y < c.height; y++)
              for (let x = 0; x < c.width; x++) {
                if ([0, size - 1].includes(x % size) || [0, size - 1].includes(y % size))
                  if (rgba[(x + y * c.width) * 4 + 3] > 16) clips++
              }
          }
          return { url: c.toDataURL('image/webp', atlas ? 0.865 : 0.935), clips }
        },
        { data: b64(file), atlas: /engine|coach/.test(name) },
      )
      const bytes = Buffer.from(url.split(',')[1], 'base64')
      console.log(name, bytes.length, clips ? 'WARNING: clipped edges ' + clips : '')
      write('build/' + name + '.webp', bytes)
    }
  } finally {
    await browser.close()
  }
}
if (process.argv.includes('--assets-only')) process.exit(0)
const assets = Object.fromEntries(
  names.map((name) => [name, 'data:image/webp;base64,' + b64('build/' + name + '.webp')]),
)
const shores = Array.from({ length: 4 }, (_, i) => JSON.parse(asText('build/coast' + i + '.json')))
const fonts = ['fredoka-latin-600', 'fredoka-latin-700', 'dm-sans-latin-600', 'dm-sans-latin-800']
const fontCSS = fonts
  .map((name) => {
    const [family, weight] = name.split('-latin-')
    const url = b64('node_modules/@fontsource/' + family + '/files/' + name + '-normal.woff2')
    return (
      '@font-face{font-family:' +
      family +
      ';font-weight:' +
      weight +
      ';font-display:swap;src:url(data:font/woff2;base64,' +
      url +
      ') format("woff2")}'
    )
  })
  .join('\n')
const license = ['fredoka', 'dm-sans']
  .map((name) => asText('node_modules/@fontsource/' + name + '/LICENSE'))
  .join('\n\n')
const script = (
  await build({
    entryPoints: ['src/app.mjs'],
    bundle: true,
    format: 'iife',
    target: 'es2022',
    write: false,
  })
).outputFiles[0].text
const data = 'const ASSETS=' + JSON.stringify(assets) + ', SHORES=' + JSON.stringify(shores) + ';'
const html = asText('src/game.html')
  .replace('/* style */', () => fontCSS + asText('src/style.css'))
  .replace('/* code */', () => data + '\n' + script.replaceAll('</script', '<\\/script'))
  .replace('<!-- credits -->', () => '<!-- Embedded typeface credits\n' + license + '-->')
write('dist/Switchyard.html', html)
console.log('Switchyard.html', (Buffer.byteLength(html) / 1e6).toFixed(2) + ' MB')
