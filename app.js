(() => {
  const racine = document.documentElement;
  const lien = document.querySelector('.vers-offres');
  const offres = document.getElementById('offres');

  try {
    if (!('IntersectionObserver' in window)) throw new Error('pas d’observateur');

    // Le lien fixe s'efface quand les offres sont à l'écran.
    if (lien && offres) {
      new IntersectionObserver(
        ([e]) => lien.classList.toggle('parti', e.isIntersecting),
        { rootMargin: '0px 0px -55% 0px' },
      ).observe(offres);
    }

    // Chaque bloc arrive quand il entre dans la fenêtre.
    const vus = new IntersectionObserver((entrees) => {
      for (const e of entrees) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('vu');
        vus.unobserve(e.target);
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
    document.querySelectorAll('[data-revele]').forEach((el) => vus.observe(el));
  } catch (erreur) {
    // Sans observateur, tout est montré tel quel.
    document.querySelectorAll('[data-revele]').forEach((el) => el.classList.add('vu'));
    racine.classList.remove('js');
  }

  musiqueDAttente();
  bascules();
  film();
  refletsDesCartes();

  // La musique d'attente. Un navigateur ne laisse partir aucun son avant un premier geste :
  // elle démarre donc au premier clic, au premier appui ou à la première touche, et se coupe par son bouton.
  function musiqueDAttente() {
    const musique = document.getElementById('musique');
    const boutons = [...document.querySelectorAll('[data-son]')];
    if (!musique || !boutons.length || typeof musique.play !== 'function') return;

    const GESTES = ['pointerup', 'click', 'keydown'];
    let voulue = true;
    let suspendue = false;
    let montee = 0;

    const afficher = () => {
      const joue = !musique.paused;
      for (const b of boutons) b.setAttribute('aria-pressed', String(joue));
    };
    const monter = () => {
      cancelAnimationFrame(montee);
      const debut = performance.now();
      const pas = (t) => {
        const p = Math.min(1, Math.max(0, (t - debut) / 1400));
        try { musique.volume = p * p; } catch (e) { /* le téléphone garde son propre volume */ }
        if (p < 1 && !musique.paused) montee = requestAnimationFrame(pas);
      };
      try { musique.volume = 0; } catch (e) { /* idem */ }
      montee = requestAnimationFrame(pas);
    };
    const jouer = () => {
      if (!musique.paused) return Promise.resolve(true);
      let essai;
      try { essai = musique.play(); } catch (e) { return Promise.resolve(false); }
      if (!essai || typeof essai.then !== 'function') return Promise.resolve(!musique.paused);
      return essai.then(() => { monter(); return true; }, () => false);
    };
    const oublierLesGestes = () => { for (const g of GESTES) document.removeEventListener(g, auGeste, true); };
    function auGeste(e) {
      if (!voulue) { oublierLesGestes(); return; }
      if (e.target instanceof Element && e.target.closest('[data-son]')) return;
      jouer().then((parti) => { if (parti) oublierLesGestes(); });
    }

    musique.addEventListener('play', afficher);
    musique.addEventListener('pause', afficher);
    for (const b of boutons) {
      b.addEventListener('click', () => {
        if (musique.paused) { voulue = true; jouer().then((parti) => { if (parti) oublierLesGestes(); }); }
        else { voulue = false; suspendue = false; cancelAnimationFrame(montee); musique.pause(); oublierLesGestes(); }
      });
      b.hidden = false;
    }
    // Onglet caché : elle se tait, et reprend au retour.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { if (!musique.paused) { suspendue = true; musique.pause(); } }
      else if (suspendue && voulue) { suspendue = false; jouer(); }
    });

    jouer().then((partie) => { if (!partie) for (const g of GESTES) document.addEventListener(g, auGeste, true); });
  }

  // Les deux boutons des offres : par mois ou en une fois, avec ou sans identité visuelle.
  // Le pouce glisse sous le mot choisi ; seuls les prix qui changent bougent, de gauche à droite.
  function bascules() {
    const cartes = document.querySelector('.cartes');
    const groupes = [...document.querySelectorAll('.bascule[data-cle]')];
    if (!cartes || !groupes.length) return;
    const calme = window.matchMedia('(prefers-reduced-motion: reduce)');
    const montre = (bloc, etat) => bloc.dataset.mode === etat.mode && (bloc.dataset.identite === etat.identite || bloc.dataset.identite === 'toujours');
    const lire = () => ({ mode: cartes.dataset.mode, identite: cartes.dataset.identite });

    const changer = (cle, valeur) => {
      const avant = lire();
      if (avant[cle] === valeur) return;
      const apres = { ...avant, [cle]: valeur };
      const anime = !calme.matches && typeof Element.prototype.animate === 'function';
      cartes.querySelectorAll('.carte').forEach((carte, n) => {
        const blocs = [...carte.querySelectorAll('.mode')];
        const sort = blocs.find((b) => montre(b, avant));
        const entre = blocs.find((b) => montre(b, apres));
        if (!anime || !sort || !entre || sort === entre) return;
        const retard = n * 55;
        sort.animate(
          [{ opacity: 1, transform: 'none', filter: 'blur(0px)', visibility: 'visible' },
            { opacity: 0, transform: 'translateY(-0.5em)', filter: 'blur(5px)', visibility: 'visible' }],
          { duration: 230, delay: retard, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'backwards' },
        );
        entre.animate(
          [{ opacity: 0, transform: 'translateY(0.6em)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }],
          { duration: 520, delay: retard + 120, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' },
        );
      });
      cartes.dataset[cle] = valeur;
    };

    for (const groupe of groupes) {
      const cle = groupe.dataset.cle;
      const boutons = [...groupe.querySelectorAll('button[data-valeur]')];
      const pouce = groupe.querySelector('.bascule-pouce');
      const poser = () => {
        const b = boutons.find((x) => x.getAttribute('aria-checked') === 'true');
        if (!b || !pouce) return;
        pouce.style.setProperty('--x', `${b.offsetLeft}px`);
        pouce.style.setProperty('--l', `${b.offsetWidth}px`);
      };
      const choisir = (valeur, focus) => {
        for (const b of boutons) {
          const oui = b.dataset.valeur === valeur;
          b.setAttribute('aria-checked', String(oui));
          b.tabIndex = oui ? 0 : -1;
          if (oui && focus) b.focus();
        }
        poser();
        changer(cle, valeur);
      };
      boutons.forEach((b, i) => {
        b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1;
        b.addEventListener('click', () => choisir(b.dataset.valeur, false));
        b.addEventListener('keydown', (e) => {
          const pas = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
          if (!pas) return;
          e.preventDefault();
          choisir(boutons[(i + pas + boutons.length) % boutons.length].dataset.valeur, true);
        });
      });
      poser();
      requestAnimationFrame(() => { poser(); if (pouce) pouce.classList.add('pose'); });
      window.addEventListener('resize', poser);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(poser);
    }
  }

  // L'aperçu des deux films : une suite d'images par écran, jouée par le défilement de la page.
  // Les images restent compressées ; seules celles autour de l'endroit où l'on est sont ouvertes.
  function film() {
    const zone = document.querySelector('[data-film]');
    if (!zone || !('createImageBitmap' in window)) return;
    const N = 150;
    const GROS = 10, AUTOUR = 12, GARDE = 6, EN_MEME_TEMPS = 4;
    const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const borne = (v, a, b) => Math.min(b, Math.max(a, v));
    const estGros = (i) => i === 1 || i === N || (i - 1) % GROS === 0;

    const ecrans = [...zone.querySelectorAll('canvas[data-jeu]')].map((toile) => ({
      toile, ctx: toile.getContext('2d', { alpha: false }), dossier: `visite/${toile.dataset.jeu}`,
      blobs: new Array(N + 1).fill(null), ouvertes: new Map(), enCours: new Set(), enRoute: new Set(), dessinee: 0, exacte: false,
    }));
    let cible = 1, ici = 1, lance = false, avant = 0, visible = false, sale = true;
    const etat = (window.__film = { charges: 0, total: N * ecrans.length, premiere: null });

    const voulue = (i) => Math.abs(i - Math.round(ici)) <= AUTOUR || (estGros(i) && Math.abs(i - Math.round(ici)) <= GARDE * GROS);

    async function ouvrir(e, i) {
      if (e.ouvertes.has(i) || e.enCours.has(i) || !e.blobs[i]) return;
      e.enCours.add(i);
      try {
        const bmp = await createImageBitmap(e.blobs[i]);
        if (voulue(i)) { e.ouvertes.set(i, bmp); sale = true; } else bmp.close();
      } catch (err) { /* image illisible : on garde la voisine */ }
      e.enCours.delete(i);
    }

    function suivante(e) {
      const c = Math.round(cible);
      let mieux = 0, ecart = Infinity, grosReste = false;
      for (let i = 1; i <= N; i++) {
        if (e.blobs[i] || e.enRoute.has(i)) continue;
        const g = estGros(i);
        if (g && !grosReste) { grosReste = true; mieux = 0; ecart = Infinity; }
        if (grosReste && !g) continue;
        const d = Math.abs(i - c);
        if (d < ecart) { ecart = d; mieux = i; }
      }
      return mieux;
    }

    async function telecharger(e) {
      for (;;) {
        const i = suivante(e);
        if (!i) return;
        e.enRoute.add(i);
        try {
          const r = await fetch(`${e.dossier}/${String(i).padStart(4, '0')}.webp`);
          if (r.ok) { e.blobs[i] = await r.blob(); etat.charges++; sale = true; }
        } catch (err) { /* réseau coupé : redemandée au prochain passage */ }
        e.enRoute.delete(i);
      }
    }

    function dessiner(e, i) {
      let j = 0;
      if (e.ouvertes.has(i)) j = i;
      else for (let d = 1; d <= N && !j; d++) { if (e.ouvertes.has(i - d)) j = i - d; else if (e.ouvertes.has(i + d)) j = i + d; }
      if (!j) return;
      e.ctx.drawImage(e.ouvertes.get(j), 0, 0, e.toile.width, e.toile.height);
      e.dessinee = i; e.exacte = j === i;
      if (etat.premiere === null) { etat.premiere = performance.now(); zone.classList.add('pret'); }
    }

    function lire() {
      const r = zone.getBoundingClientRect();
      const H = window.innerHeight;
      // le film commence quand le bloc entre par le bas, finit quand il sort par le haut
      const p = borne((H * 0.92 - r.top) / (r.height + H * 0.62), 0, 1);
      cible = calme ? Math.round(N * 0.62) : 1 + p * (N - 1);
    }

    function tour(t) {
      const dt = Math.min(64, t - avant); avant = t;
      lire();
      ici += (cible - ici) * (calme ? 1 : 1 - Math.exp(-dt / 110));
      if (Math.abs(cible - ici) < 0.02) ici = cible;
      const i = borne(Math.round(ici), 1, N);
      for (const e of ecrans) {
        if (i !== e.dessinee || sale || !e.exacte) {
          for (const [k, bmp] of e.ouvertes) if (!voulue(k)) { bmp.close(); e.ouvertes.delete(k); }
          ouvrir(e, i);
          for (let d = 1; d <= AUTOUR; d++) { if (i + d <= N) ouvrir(e, i + d); if (i - d >= 1) ouvrir(e, i - d); }
          for (let k = -GARDE; k <= GARDE; k++) { const g = Math.round((i - 1) / GROS) * GROS + 1 + k * GROS; if (g >= 1 && g <= N) ouvrir(e, g); }
          if (i !== e.dessinee || (sale && (!e.exacte || !e.dessinee)) || (!e.exacte && e.ouvertes.has(i))) dessiner(e, i);
        }
      }
      sale = false;
      if (visible) requestAnimationFrame(tour); else lance = false;
    }

    const demarrer = () => {
      if (!ecrans[0].enRoute.size && etat.charges < etat.total) for (const e of ecrans) for (let k = 0; k < EN_MEME_TEMPS; k++) telecharger(e);
      if (!lance) { lance = true; avant = performance.now(); requestAnimationFrame(tour); }
    };

    lire(); ici = cible;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([x]) => { visible = x.isIntersecting; if (visible) demarrer(); }, { rootMargin: '120% 0px 120% 0px' }).observe(zone);
    } else { visible = true; demarrer(); }
  }

  // Le verre des cartes prend la lumière du pointeur (souris seulement).
  function refletsDesCartes() {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    for (const carte of document.querySelectorAll('.carte-2, .carte-3')) {
      const zone = document.createElement('span');
      zone.className = 'carte-reflets';
      zone.setAttribute('aria-hidden', 'true');
      const reflet = document.createElement('span');
      reflet.className = 'reflet';
      zone.append(reflet);
      carte.prepend(zone);

      let x = 0;
      let y = 0;
      let prevu = false;
      const poser = () => { prevu = false; reflet.style.transform = `translate3d(${x}px, ${y}px, 0)`; };
      carte.addEventListener('pointermove', (e) => {
        const r = carte.getBoundingClientRect();
        x = e.clientX - r.left;
        y = e.clientY - r.top;
        if (!prevu) { prevu = true; requestAnimationFrame(poser); }
      }, { passive: true });
    }
  }
})();
