import { maps, SEA } from '../src/network.mjs'
import { Model } from './model.mjs'
import { landscape } from './terrain.mjs'
import { png, render } from './raster.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'

mkdirSync('build', { recursive: true })
const select = process.argv[2] ?? 'all'
const vertical = process.argv.includes('--vertical')
for (const [i, map] of maps.entries()) {
  if (select !== 'all' && select != i) continue
  const scene = new Model()
  console.time(map.name)
  const coastline = landscape(vertical ? scene.group(0, 0, 0, Math.PI / 2) : scene, map, i)
  writeFileSync(
    'build/coast' + i + '.json',
    JSON.stringify(coastline, (_, v) => (typeof v === 'number' ? +v.toFixed(3) : v)),
  )
  console.log(scene.f.length / 4, 'triangles')
  const im = render(scene, {
    width: vertical ? 26 : 34,
    height: vertical ? 32 : 20,
    scale: +process.argv[3] || (vertical ? 54 : 88),
    aa: +process.argv[4] || 2,
    cut: SEA,
    evening: i === 3,
    vertical,
  })
  png('build/' + (vertical ? 'tall' : 'island') + i + '.png', im.width, im.height, im.pixels)
  console.timeEnd(map.name)
}
