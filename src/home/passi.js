// Uno scroll = un passaggio. Trackpad (con la sua inerzia), rotella, dito e tastiera valgono un passo alla volta;
// la posizione della pagina resta vera (barra di scorrimento e link funzionano), l'animazione la fa chi usa il motore.
//   N tappe; cima() e corsaPx(): dove comincia la corsa e quanti px è lunga; cambia(passo, salto): è cambiata la tappa
//   (salto = arrivo da link o barra, non da un gesto); libero(n): si può già andare alla tappa n?
// Oltre l'ultima tappa la pagina scorre normale. Con "riduci movimento" non intercetta niente.
export function creaPassi({ N, cima, corsaPx, cambia, libero = () => true }) {
  const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ascolti = []
  const ascolta = (tipo, f, opz) => { addEventListener(tipo, f, opz); ascolti.push([tipo, f, opz]) }
  const menuAperto = () => document.body.style.overflow === 'hidden'
  const yDi = (i) => Math.round(cima() + corsaPx() * i / (N - 1))
  const tappaA = () => Math.round(Math.min(1, Math.max(0, (scrollY - cima()) / corsaPx())) * (N - 1))
  const salta = (i) => scrollTo({ top: yDi(i), behavior: 'instant' })
  let passo = tappaA()

  function vai(dir) {
    const n = passo + dir
    if (n < 0 || n >= N || !libero(n)) return
    passo = n; salta(n); cambia(n, false)
  }

  // La rotella manda decine di eventi per gesto: ne conto uno solo. Uso l'ora in cui l'evento è nato (timeStamp) e la
  // velocità in px/ms, non il singolo scatto: su un dispositivo lento gli eventi arrivano a mucchi e ingannerebbero.
  let dentro = scrollY >= cima() - 2 && scrollY <= cima() + corsaPx() + 2, ultimo = -1e4, inizio = -1e4, modo = 'fuori', blocco = false, entrata = -1e4, arrivo = -1e4
  let vel = 0, minimo = 0, picco = 0
  const esce = (dir) => !dentro || (dir > 0 ? passo === N - 1 : passo === 0)
  ascolta('wheel', (e) => {
    if (e.ctrlKey || ridotto || menuAperto() || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
    const t = e.timeStamp, f = Math.abs(e.deltaY) * (e.deltaMode ? 33 : 1), dir = Math.sign(e.deltaY), pausa = t - ultimo
    if (!dir) return
    vel = pausa > 180 ? f / 16 : vel * 0.7 + (f / Math.max(8, pausa)) * 0.3
    let nuovo = pausa > 180                                              // gesto dopo una pausa
      || (t - inizio > 500 && vel > 1.5 && vel > minimo * 2.4)           // colpo nuovo sopra l'inerzia del precedente
      || (t - inizio > 1100 && vel > 1 && vel > picco * 0.7)             // rotella che continua a girare
    // appena rientrato dal fondo pagina mi fermo un attimo. Un evento non annullabile è la coda di un gesto partito fuori
    // dalle tappe (il browser non lo lascia più fermare): non è mai un gesto nuovo
    if ((blocco && t - entrata < 700) || (dentro && !e.cancelable)) nuovo = false
    ultimo = t; arrivo = performance.now()
    if (nuovo) { inizio = t; minimo = picco = vel; blocco = false; modo = esce(dir) ? 'fuori' : 'passo'; if (modo === 'passo') vai(dir) }
    minimo = Math.min(minimo, vel); picco = Math.max(picco, vel)
    if ((modo === 'passo' || blocco) && e.cancelable) e.preventDefault()
  }, { passive: false })

  // dito: uno swipe verticale = un passaggio (quelli orizzontali restano a chi li usa, es. i giorni del calendario)
  let tx = 0, ty = null, tm = null
  ascolta('touchstart', (e) => { const t = e.touches[0]; tx = t.clientX; ty = e.touches.length === 1 ? t.clientY : null; tm = null; blocco = false }, { passive: true })
  ascolta('touchmove', (e) => {
    if (ty === null || ridotto || menuAperto() || e.touches.length > 1) return
    const d = ty - e.touches[0].clientY, dx = Math.abs(tx - e.touches[0].clientX)
    if (!tm && Math.max(Math.abs(d), dx) > 3) tm = dx > Math.abs(d) || esce(Math.sign(d)) ? 'fuori' : 'passo'
    if (tm === 'fuori' || !tm) return
    if (e.cancelable) e.preventDefault()
    if (tm === 'passo' && Math.abs(d) > 28) { vai(Math.sign(d)); tm = 'fatto' }
  }, { passive: false })

  ascolta('keydown', (e) => {
    if (ridotto || menuAperto() || e.target.closest?.('input, textarea, select, [role=dialog]') || (e.key === ' ' && e.target.closest?.('button, a')) || e.metaKey || e.altKey) return
    const dir = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key]
    if (!dir || esce(dir)) return
    e.preventDefault(); vai(dir)
  })

  // un clic o un tasto dopo la rotella: lo scorrimento che segue è voluto, non inerzia
  for (const tipo of ['pointerdown', 'keydown']) ascolta(tipo, () => { arrivo = -1e4 }, { capture: true, passive: true })

  // barra di scorrimento, link, ritorno dal fondo pagina
  ascolta('scroll', () => {
    const y = scrollY
    if (y < cima() - 2 || y > cima() + corsaPx() + 2) { dentro = false; return }
    if (!dentro) {
      dentro = true
      // rientro con l'inerzia: mi fermo sulla prima tappa che incontro
      if (performance.now() - arrivo < 2500) { blocco = true; entrata = ultimo; const n = y - cima() > corsaPx() / 2 ? N - 1 : 0; if (n !== passo) { passo = n; cambia(n, true) } }
    }
    if (blocco) { if (Math.abs(y - yDi(passo)) > 1) salta(passo); return }
    const n = tappaA()
    if (n !== passo) { passo = n; cambia(n, true) }
  }, { passive: true })
  ascolta('resize', () => { if (dentro) salta(passo) })

  return {
    get passo() { return passo },
    vaiA(i) { if (i !== passo) { passo = i; cambia(i, true) } salta(i) },
    ferma() { for (const [t, f, o] of ascolti) removeEventListener(t, f, o) },
  }
}
