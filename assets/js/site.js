/**
 * ONEMANCREW, gedeeld script voor alle pagina's.
 * - menu op mobiel (sluit met Escape en na een klik op een link)
 * - video's laden pas als ze bijna in beeld zijn en pauzeren erbuiten
 * - spelers: een tik zet de video op dezelfde plek aan
 * - vensters: de playvorm opent als het beeld in beeld schuift
 * - zwaardere onderdelen (formulier, portfolio, 3D-logo) alleen op de pagina die ze heeft
 */
const root = document.documentElement;
root.classList.add('js');
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const smal = matchMedia('(max-width: 767px)').matches;

// Schone adressen: wie nog op /portfolio.html binnenkomt, ziet /portfolio in de adresbalk
if (location.protocol.startsWith('http') && /\.html$/.test(location.pathname)) {
  const schoon = location.pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
  history.replaceState(null, '', schoon + location.search + location.hash);
}

/* ---------- menu */
const knop = document.querySelector('[data-menuknop]');
if (knop) {
  const menu = document.getElementById(knop.getAttribute('aria-controls'));
  const zet = (open) => {
    root.classList.toggle('open', open);
    knop.setAttribute('aria-expanded', String(open));
    knop.setAttribute('aria-label', open ? 'Menu sluiten' : 'Menu openen');
  };
  knop.addEventListener('click', () => zet(knop.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) zet(false); });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.classList.contains('open')) { zet(false); knop.focus(); }
  });
  matchMedia('(min-width: 960px)').addEventListener('change', () => zet(false));
}

/* ---------- video's: pas laden als ze bijna in beeld zijn, pauzeren erbuiten */
function bron(video) {
  return (smal && video.dataset.srcMobiel) || video.dataset.src;
}
function laad(video) {
  if (video.src || !video.dataset.src) return;
  video.src = bron(video);
}
const kijker = new IntersectionObserver((items) => {
  for (const { target: video, isIntersecting } of items) {
    if (isIntersecting) {
      laad(video);
      if (video.dataset.auto !== undefined && !rustig && !video.closest('.speelt')) video.play().catch(() => {});
    } else if (!video.paused) {
      video.pause();
    }
  }
}, { rootMargin: '300px 0px' });
document.querySelectorAll('video[data-src]').forEach((v) => kijker.observe(v));

/* ---------- spelers: poster + playknop, een tik speelt de video met geluid af */
document.querySelectorAll('[data-speler]').forEach((speler) => {
  const start = speler.querySelector('.speler__knop');
  start?.addEventListener('click', () => {
    // Eén video tegelijk: wat elders speelt, stopt
    document.querySelectorAll('video').forEach((v) => { if (!speler.contains(v)) v.pause(); });
    const youtube = speler.dataset.youtube;
    if (youtube) {
      // YouTube pas laden na een klik: sneller, en tot die tijd geen cookies van YouTube
      const frame = document.createElement('iframe');
      frame.src = `https://www.youtube-nocookie.com/embed/${youtube}?autoplay=1&rel=0`;
      frame.title = speler.dataset.titel || 'Video';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      speler.append(frame);
      speler.classList.add('speelt');
      frame.focus();
      return;
    }
    const video = speler.querySelector('video');
    laad(video);
    video.muted = false;
    video.controls = true;
    video.loop = false;
    if (video.dataset.poster && !video.poster) video.poster = video.dataset.poster;
    speler.classList.add('speelt');
    video.currentTime = 0;
    video.play().catch(() => {});
    video.focus();
  });
  // Voorbeeldvideo die stil meeloopt: knop voor geluid
  speler.querySelector('.speler__geluid')?.addEventListener('click', (e) => {
    e.currentTarget.remove();
    start?.click();
  });
});

/* ---------- vensters: de playvorm opent mee met het scrollen (geen scroll-jacking) */
const vensters = [...document.querySelectorAll('.venster')];
if (vensters.length && !rustig) {
  const zacht = (x) => x * x * x * (x * (6 * x - 15) + 10);
  let gepland = false;
  const teken = () => {
    gepland = false;
    const h = innerHeight;
    for (const v of vensters) {
      const r = v.getBoundingClientRect();
      if (r.bottom < -50 || r.top > h + 50) continue;
      const k = Math.min(1, Math.max(0, (h * 0.92 - r.top) / (h * 0.5)));
      v.style.setProperty('--o', zacht(k).toFixed(4));
    }
  };
  const plan = () => { if (!gepland) { gepland = true; requestAnimationFrame(teken); } };
  addEventListener('scroll', plan, { passive: true });
  addEventListener('resize', plan);
  teken();
}

/* ---------- jaartal */
document.querySelectorAll('[data-jaar]').forEach((el) => { el.textContent = new Date().getFullYear(); });

/* ---------- onderdelen per pagina */
const formulier = document.querySelector('[data-contact-form]');
if (formulier) {
  // Komt de bezoeker van een dienst (contact?type=werving), dan staat die al gekozen
  const type = new URLSearchParams(location.search).get('type');
  const keuze = formulier.elements.videoType;
  if (type && keuze && [...keuze.options].some((o) => o.value === type)) keuze.value = type;
  import('./form.js').then(({ initForm }) => initForm(formulier));
}

if (document.querySelector('[data-portfolio]')) {
  import('./portfolio.js').then(({ initPortfolio }) => initPortfolio());
}

if (document.querySelector('[data-foto]')) {
  import('./modal.js').then(({ openModal }) => {
    document.querySelectorAll('[data-foto]').forEach((knopje) => {
      knopje.addEventListener('click', () => {
        const img = knopje.querySelector('img');
        openModal({ kind: 'photo', src: knopje.dataset.foto, alt: img?.alt, title: knopje.dataset.titel || img?.alt || '', trigger: knopje });
      });
    });
  });
}

// Het 3D-logo staat alleen op Home. Tot het draait staat het SVG-logo er al.
// 2 s na het laden haalt de browser het script stil op; uitvoeren gebeurt bij de eerste
// scroll, tik of toets, of uiterlijk 3,5 s later. Zo blijft de pagina eerst snel.
const intro = document.getElementById('intro');
if (intro && root.classList.contains('live')) {
  const bestand = new URL('./logo3d.min.js', import.meta.url).href;
  let gestart = false;
  const start = () => {
    if (gestart) return;
    gestart = true;
    signalen.forEach((s) => removeEventListener(s, start));
    import(bestand).catch((e) => { root.classList.remove('live'); console.warn('3D uit:', e.message); });
  };
  const signalen = ['scroll', 'pointerdown', 'touchstart', 'keydown', 'wheel'];
  signalen.forEach((s) => addEventListener(s, start, { once: true, passive: true }));
  const naLaden = () => {
    // 2 s na het laden het script alvast ophalen (niet uitvoeren), zodat de eerste weergave voorgaat
    setTimeout(() => {
      const vooraf = document.createElement('link');
      vooraf.rel = 'modulepreload';
      vooraf.href = bestand;
      document.head.append(vooraf);
    }, 2000);
    setTimeout(start, 3500);
  };
  if (document.readyState === 'complete') naLaden();
  else addEventListener('load', naLaden, { once: true });
}
