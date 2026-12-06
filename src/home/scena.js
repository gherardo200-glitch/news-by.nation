// Homepage di Newsbynation: una scena sola, uno scroll = un passaggio (passi.js, lo stesso motore del sito
// personale e di MyCocktail). 0 alba sul bordo della Terra · 1 ogni paese · 2-4 Italia, Stati Uniti, Cina con le
// notizie vere · 5 la schermata dell'app · 6 scegli tu · 7 notte: il mondo non dorme.
import * as THREE from 'three'
import { creaPassi } from './passi.js'
import { creaGlobo } from './globo.js'
import { notizie, riempi } from './notizie.js'

const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t
const dolce = (x) => 1 - Math.pow(1 - lim(x), 3)
const inout = (x) => { x = lim(x); return x * x * x * (x * (6 * x - 15) + 10) }
const angolo = (a, b) => ((b - a + 540) % 360) - 180

export function avvia(radice, dati, opz = {}) {
  const $ = (s) => radice.querySelector(s), $$ = (s) => [...radice.querySelectorAll(s)]
  const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches
  const corsa = $('.corsa'), scena = $('.scena'), schermo = $('.schermo'), etichetta = $('.etichetta')
  const tappe = $$('.tappa'), N = tappe.length, GIRO = [2, 3, 4], SCHERMO = 5, SCEGLI = 6, NOTTE = 7
  const parole = { 0: $$('.p-mondo em'), 1: $$('.p-paese em'), [NOTTE]: $$('.p-notte em') }
  const veli = $$('.velo'), LATO = [0, 0, -1, 1, -1, -1, -1, 0] // da che parte sta il testo, per il velo
  // quanto dura ogni passaggio, in secondi (il primo e l'ultimo sono viaggi di camera, gli altri spostamenti)
  const DURATE = [2.4, 1.5, 1.6, 1.6, 1.5, 1.4, 2.4]

  // ------------------------------------------------------------ 3D
  let renderer, camera, scene, globo
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' })
    renderer.domElement.setAttribute('aria-hidden', 'true')
    scena.appendChild(renderer.domElement)
    scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(30, 1, .1, 100); camera.position.set(0, 0, 6)
    globo = creaGlobo(dati)
    scene.add(globo.grp, globo.stelle)
  } catch { renderer = null }
  const K = (nome) => globo?.indice.get(nome) ?? -1
  const paese = (k) => globo.paesi[k]

  // il paese da cui si parte: quello del fuso dell'utente (metodo GitHub, niente ricerca dell'IP)
  const lonUtente = lim(-new Date().getTimezoneOffset() / 60 * 15, -170, 170)
  const giro = opz.giro.map(K)
  let scelto = K(opz.primo) >= 0 ? K(opz.primo) : giro[0]

  let W, H, mob, hh, hw, qualita = Math.min(devicePixelRatio, 2)
  function misura() {
    W = scena.clientWidth; H = scena.clientHeight; mob = W < 760 || W / H < .9
    hh = 6 * Math.tan(15 * Math.PI / 180); hw = hh * W / H
    if (!renderer) return
    renderer.setPixelRatio(qualita); renderer.setSize(W, H, false)
    camera.aspect = W / H; camera.updateProjectionMatrix()
  }
  misura()

  // dove sta il globo a ogni tappa: x, y, z, scala, punto davanti (lat, lon), notte, gira da solo
  const dove = { x: 0, y: 0, s: 1 }
  function stato(i) {
    const lato = (i) => (i % 2 ? -1 : 1)
    if (i === 0 || i === NOTTE) {
      const z = -4, s = mob ? 2.6 : 3.6, vis = (6 - z) * Math.tan(15 * Math.PI / 180)
      const cima = (mob ? -.08 : -.2) * vis
      return i === 0
        ? { x: 0, y: cima - s, z, s, lat: -18, lon: 14, notte: 0, gira: 1, sole: [.15, .95, -.75] }
        : { x: 0, y: cima - s, z, s, lat: -14, lon: 62, notte: 1, gira: 1, sole: [-.2, -.35, -1] }
    }
    if (i === 1) return mob ? { x: 0, y: .16 * hh, z: 0, s: Math.min(hw * .86, hh * .6), lat: 22, lon: lonUtente, gira: 1 } : { x: 0, y: -.02, z: 0, s: 1.02, lat: 22, lon: lonUtente, gira: 1 }
    if (GIRO.includes(i)) {
      const p = paese(giro[i - GIRO[0]])
      return mob ? { x: 0, y: .44 * hh, z: 0, s: Math.min(hw * .74, hh * .46), lat: p.lat, lon: p.lon } : { x: lato(i) * .43 * hw, y: -.02, z: 0, s: Math.min(1.1, hw * .44), lat: p.lat, lon: p.lon }
    }
    if (i === SCHERMO) return { x: dove.x, y: dove.y, z: 0, s: dove.s, lat: 6, lon: 18 }
    // scegli tu
    return mob ? { x: 0, y: .44 * hh, z: 0, s: Math.min(hw * .74, hh * .44), lat: vista.lat, lon: vista.lon } : { x: .31 * hw, y: -.03, z: 0, s: Math.min(1.08, hw * .46), lat: vista.lat, lon: vista.lon }
  }
  // il globo nella schermata dell'app: misuro dove sta l'immagine (senza le sue trasformazioni)
  function misuraSchermo() {
    const img = schermo.querySelector('img'), x = schermo.offsetLeft + img.offsetLeft, y = schermo.offsetTop + img.offsetTop
    const w = img.offsetWidth, h = img.offsetHeight, G = opz.globoNelloSchermo
    dove.x = ((x + w * G.x) / W * 2 - 1) * hw; dove.y = -((y + h * G.y) / H * 2 - 1) * hh; dove.s = (h * G.r) / H * 2 * hh
  }

  // ------------------------------------------------------------ uno scroll = un passaggio
  const passi = creaPassi({
    N, cima: () => corsa.offsetTop, corsaPx: () => corsa.offsetHeight - H, cambia: () => poi(),
    // mentre la camera vola verso il bordo della Terra il gesto dopo aspetta
    libero: (n) => Math.abs(n - pos) <= ((pos > 0 && pos < 1) || pos > NOTTE - 1 ? 1.2 : 2),
  })
  let pos = passi.passo, prima = 0, deriva = 0, visibile = true, attivo = 0, ultimoT = 0
  const vista = { lat: paese(scelto)?.lat ?? 40, lon: paese(scelto)?.lon ?? 12 }, meta = { ...vista }
  let luceScelta = 1
  function poi() { if (!attivo) attivo = requestAnimationFrame(ciclo) }
  const io = new IntersectionObserver(([e]) => { visibile = e.isIntersecting; if (visibile) poi() }, { threshold: 0 })
  io.observe(scena)
  const ridimensiona = () => { misura(); misuraSchermo(); poi() }
  // finita la corsa la barra in alto prende il fondo, se no si sovrappone all'elenco dei paesi
  const oltre = () => radice.classList.toggle('oltre', scrollY > corsa.offsetTop + corsa.offsetHeight - H + 40)
  addEventListener('scroll', oltre, { passive: true }); oltre()
  addEventListener('resize', ridimensiona)
  scena.addEventListener('focusin', (e) => { const t = e.target.closest('[data-tappa]'); if (t && e.target.matches(':focus-visible') && +t.dataset.tappa !== passi.passo) passi.vaiA(+t.dataset.tappa) })

  // livelli di qualità: se gli fps calano, meno pixel (GitHub)
  let campioni = 0, somma = 0
  function controllaFps(dt) {
    if (qualita <= 1 || dt <= 0 || dt > .25) return
    somma += dt; if (++campioni < 50) return
    if (somma / campioni > 1 / 50) { qualita = Math.max(1, qualita - .5); misura() }
    campioni = somma = 0
  }

  function ciclo(t) {
    attivo = 0
    const dt = Math.min(.1, ultimoT ? (t - ultimoT) / 1000 : .016); ultimoT = t
    const passo = passi.passo, d = passo - pos
    if (ridotto || Math.abs(d) > 2.5) pos = passo
    else if (d) {
      const v = Math.sign(d); let resta = dt * (Math.abs(d) > 1 ? 1.7 : 1) * (v < 0 ? 1.25 : 1)
      while (resta > 0 && pos !== passo) {
        const s = v > 0 ? Math.floor(pos) : Math.ceil(pos) - 1, fine = v > 0 ? s + 1 : s, serve = Math.abs(fine - pos) * DURATE[s]
        if (serve <= resta) { pos = fine; resta -= serve } else { pos += v * resta / DURATE[s]; resta = 0 }
      }
    }
    if (!ridotto && Number.isInteger(pos) && [0, 1, NOTTE].includes(pos)) deriva += dt * 3.2
    // la vista di "scegli tu" insegue il paese scelto
    const dl = angolo(vista.lon, meta.lon), dla = meta.lat - vista.lat, f = ridotto ? 1 : 1 - Math.exp(-dt * 3.2)
    vista.lon += dl * f; vista.lat += dla * f
    luceScelta += (1 - luceScelta) * (ridotto ? 1 : 1 - Math.exp(-dt * 4))
    disegna(t / 1000)
    if (renderer && pos === passo && !ridotto) controllaFps(dt)
    if (visibile && !document.hidden && (!ridotto || pos !== passo || Math.abs(dl) > .05 || luceScelta < .99)) poi()
    else ultimoT = 0
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poi() })

  // ------------------------------------------------------------ disegno di un fotogramma
  const vis = (i, a, g) => (i === a ? 1 - inout(g / .4) : i === a + 1 ? dolce((g - .5) / .45) : 0)
  function disegna(tempo) {
    const a = Math.min(N - 2, Math.floor(pos)), g = lim(pos - a)

    // ---- i testi
    tappe.forEach((el, i) => {
      const e = vis(i, a, g), via = i === a, lato = el.classList.contains('destra') ? 1 : -1
      el.classList.toggle('via', e <= .001); if (e <= .001) return
      el.querySelectorAll('h2 em').forEach((r, k) => { const q = via ? e : lim(e * 1.3 - k * .1); r.style.transform = `translate3d(${lato * (1 - q) * 108}%,0,0)` })
      el.querySelectorAll('.entra').forEach((p, k) => { const q = via ? e : lim(e * 1.25 - k * .08); p.style.opacity = via ? q ** 3 : q; p.style.transform = `translate3d(${lato * (1 - q) * 70}px,0,0)` })
    })
    // le parole enormi che passano dietro al globo, una coppia per volta, entrano ed escono di lato
    for (const [i, els] of Object.entries(parole)) {
      const e = vis(+i, a, g)
      els.forEach((s, k) => { s.style.transform = `translate3d(${(k ? 1 : -1) * (1 - e) * W * .8}px,0,0)`; s.style.visibility = e > .001 ? '' : 'hidden' })
    }
    // veli dietro ai testi laterali
    const peso = (x) => (mob ? 0 : mix(LATO[a] === x ? 1 : 0, LATO[a + 1] === x ? 1 : 0, inout(g)))
    veli[0].style.opacity = peso(-1); veli[1].style.opacity = peso(1)
    // sotto ai testi dell'alba e della notte, che stanno sopra la Terra
    veli[2].style.opacity = a === 0 ? 1 - inout(g / .5) : a === NOTTE - 1 ? inout((g - .5) / .5) : 0
    radice.classList.toggle('in-alto', pos < .3)

    // ---- la schermata dell'app
    const sch = a === SCHERMO - 1 ? lim((g - .55) / .35) : a === SCHERMO ? 1 - lim(g / .35) : 0
    schermo.style.opacity = sch; schermo.style.visibility = sch > .001 ? '' : 'hidden'
    schermo.style.transform = `translate3d(0,${(1 - dolce(sch)) * 30}px,0) scale(${mix(.97, 1, dolce(sch))})`

    if (!renderer) return
    // ---- il globo: interpolo tra la tappa e la successiva
    const A = stato(a), B = stato(a + 1)
    const k = a === 0 || a === NOTTE - 1 ? inout(g / .92) : inout(g)
    const lonA = A.lon + (A.gira ? deriva : 0), lonB = B.lon + (B.gira ? deriva : 0)
    const lat = mix(A.lat, B.lat, k), lon = lonA + angolo(lonA, lonB) * k
    // un salto lungo con la scala (tappe 0→1 e 6→7) passa lontano: arco della camera, non una retta
    const s = mix(A.s, B.s, k), z = mix(A.z, B.z, k)
    globo.grp.position.set(mix(A.x, B.x, k), mix(A.y, B.y, k), z); globo.grp.scale.setScalar(s)
    globo.terra.rotation.set(lat * Math.PI / 180, -lon * Math.PI / 180, 0, 'XYZ')
    const notte = mix(A.notte || 0, B.notte || 0, k); globo.u.uNotte.value = notte; globo.u.uBordo.value = mix(A.z ? .09 : .32, B.z ? .09 : .32, k)
    const sa = A.sole || [-.6, .5, 1], sb = B.sole || [-.6, .5, 1]; globo.u.uSole.value.set(mix(sa[0], sb[0], k), mix(sa[1], sb[1], k), mix(sa[2], sb[2], k))
    globo.stelle.material.opacity = .45 + .4 * notte
    // dentro la schermata il globo sparisce e lascia il posto a quello vero dell'app
    globo.u.uFade.value = a === SCHERMO - 1 ? 1 - lim((g - .78) / .2) : a === SCHERMO ? lim((g - .08) / .3) : 1

    // ---- paese acceso, arco, anelli
    const gi = (i) => giro[i - GIRO[0]]
    let sc = -9, luce = 0, pr = -9, lp = 0, an = -1, av = 0
    globo.arcoMostra(0, 0)
    if (a === 1) { sc = gi(2); luce = lim((g - .6) / .4); an = sc; av = luce }
    else if (GIRO.includes(a)) {
      const dopo = GIRO.includes(a + 1)
      pr = gi(a); lp = 1 - lim((g - .1) / .5); an = pr; av = lp
      if (dopo) {
        sc = gi(a + 1); luce = lim((g - .55) / .4); if (g > .6) { an = sc; av = luce }
        globo.arcoTra(gi(a), gi(a + 1)); globo.arcoMostra(lim((g - .5) / .45), lim(g / .65))
      }
    } else if (a === SCHERMO && g > .3) { sc = scelto; luce = lim((g - .5) / .5) * luceScelta; an = sc; av = luce }
    else if (a === SCEGLI) { pr = scelto; lp = (1 - lim(g / .4)) * luceScelta; an = pr; av = lp }
    if (pos === SCEGLI || (a === SCEGLI - 1 && g >= 1)) { sc = scelto; luce = luceScelta; an = sc; av = luceScelta }
    globo.u.uScelto.value = sc; globo.u.uLuce.value = luce; globo.u.uPrima.value = pr; globo.u.uLucePrima.value = lp
    globo.anello(an, av)
    globo.tick(ridotto ? 0 : tempo)
    renderer.render(scene, camera)
    if (!pronto) { pronto = true; radice.classList.add('globo-pronto') }
  }
  let pronto = false

  // ------------------------------------------------------------ scegli tu: lista, ricerca, clic sul globo
  const lista = $('.scelte'), cerca = $('.cerca'), notizieScelta = $('.scelta-notizie'), nomeScelta = $('.scelta-nome')
  const nomi = opz.nomi
  function scegli(k, daGlobo) {
    if (k < 0 || !globo) return
    scelto = k; luceScelta = 0
    const p = paese(k); meta.lat = lim(p.lat, -50, 60); meta.lon = p.lon
    nomeScelta.textContent = nomi.get(p.nome) || p.nome
    $$('.scelte a').forEach((l) => l.setAttribute('aria-current', l.dataset.paese === p.nome ? 'true' : 'false'))
    riempi(notizieScelta, notizie(p.nome), p.nome, nomi.get(p.nome) || p.nome)
    if (daGlobo) etichetta.classList.remove('vista')
    poi()
  }
  lista.addEventListener('click', (e) => {
    const l = e.target.closest('a[data-paese]'); if (!l || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault(); scegli(K(l.dataset.paese))
  })
  const tuttiNomi = [...nomi.entries()].filter(([id]) => K(id) >= 0).sort((x, y) => x[1].localeCompare(y[1], 'it'))
  const normale = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  cerca.addEventListener('input', () => {
    const q = normale(cerca.value.trim())
    const trovati = q ? tuttiNomi.filter(([, l]) => normale(l).includes(q)).slice(0, 9) : opz.scelte.map((id) => [id, nomi.get(id) || id])
    lista.replaceChildren(...trovati.map(([id, l]) => {
      const a = document.createElement('a'); a.href = `/news/${encodeURIComponent(id)}`; a.dataset.paese = id; a.textContent = l
      if (paese(scelto)?.nome === id) a.setAttribute('aria-current', 'true')
      return a
    }))
  })
  cerca.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); const l = lista.querySelector('a'); if (l) scegli(K(l.dataset.paese)) } })

  // sul globo: passando si legge il nome, cliccando si sceglie; trascinando lo si gira
  let giu = null, sopra = -1, ultimoSotto = 0
  const ndc = (e) => [e.clientX / W * 2 - 1, -(e.clientY / H) * 2 + 1]
  const sulGlobo = (e) => pos === SCEGLI && renderer && !e.target.closest('a, button, input, .tappa > div')
  scena.addEventListener('pointerdown', (e) => { if (sulGlobo(e)) giu = { x: e.clientX, y: e.clientY, lon: meta.lon, lat: meta.lat, mosso: false } })
  const suSu = (e) => {
    if (giu && !giu.mosso && sulGlobo(e)) { const [x, y] = ndc(e); scegli(globo.sotto(x, y, camera), true) }
    giu = null
  }
  addEventListener('pointerup', suSu)
  const muovi = (e) => {
    if (giu) {
      const dx = e.clientX - giu.x, dy = e.clientY - giu.y
      if (Math.hypot(dx, dy) > 6) giu.mosso = true
      if (giu.mosso) { const gradi = 120 / (globo.grp.scale.x * H); meta.lon = giu.lon - dx * gradi; meta.lat = lim(giu.lat + dy * gradi, -60, 70); poi() }
      return
    }
    if (!sulGlobo(e) || e.pointerType !== 'mouse') { etichetta.classList.remove('vista'); scena.style.cursor = ''; return }
    if (e.timeStamp - ultimoSotto < 50) return
    ultimoSotto = e.timeStamp
    const [x, y] = ndc(e), k = globo.sotto(x, y, camera)
    if (k !== sopra) { sopra = k; etichetta.textContent = k >= 0 ? nomi.get(paese(k).nome) || paese(k).nome : '' }
    etichetta.classList.toggle('vista', k >= 0)
    etichetta.style.transform = `translate3d(${e.clientX + 16}px,${e.clientY + 12}px,0)`
    scena.style.cursor = k >= 0 ? 'pointer' : 'grab'
  }
  addEventListener('pointermove', muovi)

  // ------------------------------------------------------------ notizie vere
  giro.forEach((k, i) => { if (k >= 0) { const p = paese(k); riempi($(`.t-giro[data-i="${i}"] .titoli`), notizie(p.nome), p.nome, nomi.get(p.nome) || p.nome) } })
  scegli(scelto)
  notizie(paese(giro[0])?.nome).then((r) => { const el = $('.aggiornato'); if (el && r.lastUpdated) el.dataset.quando = r.lastUpdated; opz.aggiornato?.(r.lastUpdated) }).catch(() => {})

  misuraSchermo()
  document.fonts?.ready.then(() => { misuraSchermo(); poi() })
  poi()

  return () => {
    passi.ferma(); io.disconnect(); removeEventListener('resize', ridimensiona); removeEventListener('scroll', oltre); cancelAnimationFrame(attivo)
    removeEventListener('pointerup', suSu); removeEventListener('pointermove', muovi)
    if (renderer) { renderer.dispose(); renderer.forceContextLoss?.(); renderer.domElement.remove() }
  }
}
