/**
 * Portfolio: filters werving, info en advertenties.
 * De keuze staat in de URL (?filter=werving), zodat links vanaf andere pagina's
 * direct op de juiste categorie uitkomen. Een anker zoals #project-05 springt
 * naar dat project, ook als het eerst achter een ander filter zat.
 */
const SOORTEN = ['alles', 'werving', 'info', 'advertenties'];
const DIENST = { werving: 'diensten#werving', info: 'diensten#info', advertenties: 'diensten#advertenties' };

export function initPortfolio() {
  const knoppen = [...document.querySelectorAll('[data-filter]')];
  const projecten = [...document.querySelectorAll('[data-portfolio] .project')];
  const leeg = document.querySelector('[data-leeg]');
  const leegLink = document.querySelector('[data-leeg-link]');
  const reset = document.querySelector('[data-filter-reset]');
  const telling = document.querySelector('[data-telling]');

  function kies(soort, { url = true } = {}) {
    const waarde = SOORTEN.includes(soort) ? soort : 'alles';
    knoppen.forEach((k) => k.setAttribute('aria-pressed', String(k.dataset.filter === waarde)));
    let zichtbaar = 0;
    for (const p of projecten) {
      const toon = waarde === 'alles' || p.dataset.category === waarde;
      p.hidden = !toon;
      if (toon) zichtbaar++;
      else p.querySelectorAll('video').forEach((v) => v.pause());
    }
    leeg.hidden = zichtbaar > 0;
    if (DIENST[waarde]) leegLink.href = DIENST[waarde];
    telling.textContent = zichtbaar ? `${zichtbaar} ${zichtbaar === 1 ? 'project' : 'projecten'} zichtbaar` : 'Geen projecten in deze categorie';

    if (url) {
      const u = new URL(location.href);
      if (waarde === 'alles') u.searchParams.delete('filter');
      else u.searchParams.set('filter', waarde);
      u.hash = '';
      history.replaceState(null, '', u);
    }
  }

  knoppen.forEach((k) => k.addEventListener('click', () => kies(k.dataset.filter)));
  reset?.addEventListener('click', () => { kies('alles'); knoppen[0].focus(); });

  function naarAnker() {
    const id = location.hash.slice(1);
    const doel = id && document.getElementById(id);
    if (!doel || !doel.classList.contains('project')) return;
    if (doel.hidden) kies('alles', { url: false });
    doel.scrollIntoView({ block: 'start' });
    doel.querySelector('.speler__knop')?.focus({ preventScroll: true });
  }

  kies(new URLSearchParams(location.search).get('filter') || 'alles', { url: false });
  // Pas springen als de letters er zijn: anders verschuift de kop er nog onder
  document.fonts.ready.then(() => requestAnimationFrame(naarAnker));
  addEventListener('hashchange', naarAnker);
}
