// Homepage di NewsByNation: una scena sola a passaggi (vedi scena.js). L'HTML qui è tutto vero e leggibile da
// Google anche prima del 3D; il globo arriva con import() dopo il primo disegno.
import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import './home.css';
import nomiIt from './nomi-it.json';
import schermo from './img/schermo.webp';
import { fa } from './notizie.js';

const nomi = new Map((nomiIt as { id: string; label: string }[]).map((p) => [p.id, p.label]));
const it = (id: string) => nomi.get(id) ?? id;
const GIRO = [
  { id: 'Italy', riga: 'Si parte da casa.' },
  { id: 'United States of America', riga: 'Poi Washington e Wall Street.' },
  { id: 'China', riga: 'E Pechino, che muove mezzo mondo.' },
];
const SCELTE = ['Italy', 'United States of America', 'China', 'Ukraine', 'Russia', 'Israel', 'Iran', 'Germany', 'France', 'United Kingdom', 'Japan', 'India', 'Brazil', 'Turkey'];
// dove sta il globo dentro la schermata dell'app (frazioni dell'immagine), per farcelo atterrare sopra
const GLOBO_NELLO_SCHERMO = { x: 0.5, y: 0.5, r: 0.322 };
const tutti = [...nomi.entries()].filter(([id]) => id !== 'Antarctica').sort((a, b) => a[1].localeCompare(b[1], 'it'));

export default function Home() {
  const radice = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [aggiornato, setAggiornato] = useState<string | null>(null);

  useEffect(() => {
    const vecchioTitolo = document.title;
    document.title = 'NewsByNation: le notizie del mondo, paese per paese';
    let ferma: (() => void) | undefined;
    let via = false;
    // il 3D dopo il primo disegno, così il testo arriva subito
    const avvio = requestAnimationFrame(() => {
      Promise.all([import('./scena.js'), import('./punti.json')]).then(([m, dati]) => {
        if (via || !radice.current) return;
        ferma = m.avvia(radice.current, dati.default, {
          giro: GIRO.map((g) => g.id), primo: 'Italy', scelte: SCELTE, nomi, globoNelloSchermo: GLOBO_NELLO_SCHERMO,
          aggiornato: (iso: string | null) => setAggiornato(iso),
        });
      });
    });
    return () => { via = true; cancelAnimationFrame(avvio); ferma?.(); document.title = vecchioTitolo; };
  }, []);

  // i link interni restano link veri (per Google), ma cambiano pagina senza ricaricare
  const clic = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest('a[data-spa]') as HTMLAnchorElement | null;
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    navigate(a.getAttribute('href') || '/');
  };

  return (
    <div className="nbn" ref={radice} onClick={clic}>
      <header className="nbn-nav">
        <a href="/" data-spa className="marchio" aria-label="NewsByNation, home">NewsByNation</a>
        <nav aria-label="Principale">
          <a href="#paesi" className="solo-largo">Paesi</a>
          <a href="/login" data-spa>Accedi</a>
          <a href="/app?guest=true" data-spa className="pillola">Apri il globo</a>
        </nav>
      </header>

      <main>
        <h1 className="nascosto">NewsByNation: le notizie di politica ed economia del mondo, paese per paese</h1>
        <div className="corsa">
          <div className="scena">
            <div className="segnaposto" aria-hidden="true" />
            <div className="parole" aria-hidden="true">
              <p className="p-mondo"><em>Il</em><em>mondo</em></p>
              <p className="p-paese"><em>Ogni</em><em>paese</em></p>
              <p className="p-notte"><em>Non</em><em>dorme</em></p>
            </div>
            <div className="velo sx" aria-hidden="true" />
            <div className="velo dx" aria-hidden="true" />
            <div className="velo su" aria-hidden="true" />

            <section className="tappa t-alba" data-tappa="0" aria-label="Benvenuto">
              <div className="in-basso">
                <p className="entra intro">Le notizie di politica ed economia di ogni paese, prese da Google News e messe su un globo. Gratis, senza pubblicità.</p>
                <div className="entra azioni">
                  <a href="/app?guest=true" data-spa className="pillola grande">Apri il globo</a>
                  {aggiornato && Date.now() - new Date(aggiornato).getTime() < 3 * 3600e3 && <span className="aggiornato">Ultimo aggiornamento {fa(aggiornato)}</span>}
                </div>
              </div>
            </section>

            <section className="tappa t-paese" data-tappa="1" aria-label="Ogni paese">
              <div className="in-basso">
                <p className="entra intro">Più di 170 nazioni, ognuna con le sue notizie. Scorri e fai un giro con noi.</p>
              </div>
            </section>

            {GIRO.map((g, i) => (
              <section key={g.id} className={`tappa t-giro ${i % 2 ? 'destra' : ''}`} data-tappa={2 + i} data-i={i} aria-label={`Notizie: ${it(g.id)}`}>
                <div>
                  <h2><span><em>{it(g.id)}</em></span></h2>
                  <p className="entra riga">{g.riga}</p>
                  <ul className="entra titoli" aria-live="polite"><li className="vuoto">Carico le ultime notizie…</li></ul>
                </div>
              </section>
            ))}

            <section className="tappa t-schermo" data-tappa="5" aria-label="L'app">
              <div>
                <h2><span><em>Tutto</em></span><span><em>in una pagina</em></span></h2>
                <p className="entra">Il globo, le notizie del paese che tocchi, i prezzi di oro, petrolio, indici e cripto, il calendario macro. I paesi che segui li salvi e li ritrovi su ogni dispositivo.</p>
                <p className="entra"><a href="/app?guest=true" data-spa className="pillola">Provalo senza account</a></p>
              </div>
            </section>
            <figure className="schermo" aria-hidden="true">
              <img src={schermo} alt="" width="1470" height="801" loading="lazy" decoding="async" />
            </figure>

            <section className="tappa t-scegli" data-tappa="6" aria-label="Scegli un paese">
              <div>
                <h2><span><em>Scegli tu</em></span></h2>
                <p className="entra">Cerca un paese, oppure toccalo sul globo.</p>
                <label className="entra cerca-box">
                  <span className="nascosto">Cerca un paese</span>
                  <input className="cerca" type="search" placeholder="Cerca un paese" autoComplete="off" />
                </label>
                <nav className="entra scelte" aria-label="Paesi">
                  {SCELTE.map((id) => <a key={id} href={`/news/${encodeURIComponent(id)}`} data-paese={id}>{it(id)}</a>)}
                </nav>
                <div className="entra scelta">
                  <h3 className="scelta-nome">{it('Italy')}</h3>
                  <ul className="scelta-notizie titoli" aria-live="polite"><li className="vuoto">Carico le ultime notizie…</li></ul>
                </div>
              </div>
            </section>

            <section className="tappa t-notte" data-tappa="7" aria-label="Il mondo non dorme">
              <div className="in-basso">
                <p className="entra intro">E nemmeno le notizie. Il globo è aperto: entra quando vuoi.</p>
                <div className="entra azioni">
                  <a href="/app?guest=true" data-spa className="pillola grande">Apri il globo</a>
                  <a href="/login" data-spa className="pillola grande vuota">Crea un account</a>
                </div>
              </div>
            </section>

            <div className="etichetta" aria-hidden="true" />
          </div>
        </div>

        <footer className="piede" id="paesi">
          <h2>Notizie per paese</h2>
          <ul className="tutti-paesi">
            {tutti.map(([id, nome]) => <li key={id}><a href={`/news/${encodeURIComponent(id)}`} data-spa>{nome}</a></li>)}
          </ul>
          <div className="fondo-piede">
            <span className="marchio">NewsByNation</span>
            <a href="/privacy" data-spa>Privacy</a>
            <a href="/cookie-policy" data-spa>Cookie</a>
            <span>© {new Date().getFullYear()} NewsByNation</span>
          </div>
        </footer>
      </main>
    </div>
  );
}
