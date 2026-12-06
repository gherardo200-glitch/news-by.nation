// Genera i punti del globo della homepage: girasole (Fibonacci) sulla sfera, tengo solo i punti sulla terra e
// per ognuno il paese (nome uguale alle chiavi delle notizie). Metodo GitHub/Stripe, vedi skill siti-immersivi-3d.
// node scripts/punti-globo.mjs → src/home/punti.json
import { readFileSync, writeFileSync } from 'node:fs'
import { feature } from 'topojson-client'
import { geoContains, geoBounds, geoCentroid, geoArea } from 'd3-geo'

const topo = JSON.parse(readFileSync('public/world-110m.json', 'utf8'))
const paesi = feature(topo, topo.objects.countries).features.filter((f) => f.properties.name !== 'Antarctica')
const box = paesi.map((f) => geoBounds(f))
const N = 52000, oro = Math.PI * (3 - Math.sqrt(5)), p = [], conta = new Array(paesi.length).fill(0)
for (let i = 0; i < N; i++) {
  const y = 1 - (i + .5) / N * 2, lat = Math.asin(y) * 180 / Math.PI
  if (lat < -58) continue
  let lon = ((i * oro) * 180 / Math.PI) % 360; if (lon > 180) lon -= 360
  for (let k = 0; k < paesi.length; k++) {
    const [[x0, y0], [x1, y1]] = box[k]
    if (lat < y0 || lat > y1) continue
    if (x0 <= x1 ? lon < x0 || lon > x1 : lon < x0 && lon > x1) continue
    if (geoContains(paesi[k], [lon, lat])) { p.push(Math.round(lat * 10), Math.round(lon * 10), k); conta[k]++; break }
  }
}
const info = paesi.map((f, k) => { const [lo, la] = geoCentroid(f); return [f.properties.name, Math.round(la * 10) / 10, Math.round(lo * 10) / 10, conta[k], +(geoArea(f) * 1000).toFixed(2)] })
writeFileSync('src/home/punti.json', JSON.stringify({ paesi: info, p }))
console.log(p.length / 3, 'punti,', info.filter((x) => !x[3]).length, 'paesi senza punti')
