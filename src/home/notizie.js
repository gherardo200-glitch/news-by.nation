// Le notizie vere della homepage: stessa fonte dell'app (Firestore news_by_country, lettura pubblica, con il
// JSON del build come riserva). Una richiesta per paese, tenuta in memoria.
const cache = new Map()
export function notizie(id) {
  if (!id) return Promise.resolve({ articles: [], lastUpdated: null })
  if (!cache.has(id)) cache.set(id, import('../services/newsService').then((m) => m.fetchNewsWithMeta(id)).catch(() => ({ articles: [], lastUpdated: null })))
  return cache.get(id)
}

const rtf = new Intl.RelativeTimeFormat('it', { numeric: 'auto' })
export function fa(iso) {
  const t = new Date(iso).getTime(); if (!t) return ''
  const min = Math.round((t - Date.now()) / 60000)
  if (min > -60) return rtf.format(Math.min(-1, min), 'minute')
  if (min > -60 * 24) return rtf.format(Math.round(min / 60), 'hour')
  return rtf.format(Math.round(min / 1440), 'day')
}
const testo = (s) => { const t = document.createElement('textarea'); t.innerHTML = s || ''; return t.value.replace(/\s+/g, ' ').trim() }

let giro = 0
export function riempi(el, promessa, id, nome, quante = 3) {
  if (!el) return
  const mio = ++giro; el.dataset.giro = mio
  el.setAttribute('aria-busy', 'true')
  promessa.then(({ articles }) => {
    if (el.dataset.giro !== String(mio)) return
    el.removeAttribute('aria-busy')
    const scelti = (articles || []).filter((a) => a.title && a.url).slice(0, quante)
    const voci = scelti.map((a) => {
      const li = document.createElement('li'), l = document.createElement('a'), fonte = testo(a.source)
      l.href = a.url; l.target = '_blank'; l.rel = 'noopener noreferrer'
      l.textContent = testo(a.title).replace(new RegExp(`\\s+[-–]\\s+${fonte.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`), '')
      const sotto = document.createElement('span'); sotto.textContent = [fonte, fa(a.timestamp)].filter(Boolean).join(' · ')
      li.append(l, sotto); return li
    })
    if (!voci.length) { const li = document.createElement('li'); li.className = 'vuoto'; li.textContent = `Per ${nome} adesso non c'è niente di nuovo.`; voci.push(li) }
    const tutte = document.createElement('li'); tutte.className = 'tutte'
    const l = document.createElement('a'); l.href = `/news/${encodeURIComponent(id)}`; l.dataset.spa = ''; l.textContent = `Tutte le notizie: ${nome}`
    tutte.append(l); voci.push(tutte)
    el.replaceChildren(...voci)
  })
}
