/* Même onde et même palette que dans le questionnaire de 110 Santé.
   Le moteur capture la page entière, navigation comprise. */
(() => {
  'use strict';
  const page = document.getElementById('page');
  const racine = document.documentElement;
  const moteur = window.DistortionWave;
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const palette = ['#348eb5','#fef9cf','#8fc9d0','#21548d'];
  let disponible, courant, preparation;

  // Si le rendu est logiciel, laisser le navigateur révéler ses propres images.
  function acceleration() {
    if (!moteur || location.protocol === 'file:' || navigator.connection?.saveData ||
        navigator.deviceMemory < 4 || navigator.hardwareConcurrency < 4) return false;
    try {
      const gl = document.createElement('canvas').getContext('webgl2',{failIfMajorPerformanceCaveat:true});
      if (!gl) return false;
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      const logiciel = info && /swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return !logiciel && moteur.warmupWave();
    } catch { return false; }
  }

  function preparer() {
    clearTimeout(preparation);
    if (calme.matches || document.hidden || disponible === false) return;
    preparation = setTimeout(async () => {
      if (racine.dataset.onde || calme.matches || document.hidden || scrollY > 1) return;
      disponible ??= acceleration();
      if (!disponible) return;
      try { await moteur.prepareWave(page); } catch { disponible = false; }
    }, 350);
  }

  function revelation(x,y,changer) {
    const largeur = Math.max(x,innerWidth-x), hauteur = Math.max(y,innerHeight-y);
    const rx = Math.hypot(largeur,hauteur/1.4) + 2;
    racine.style.setProperty('--origine',x+'px '+y+'px');
    racine.style.setProperty('--rx',rx+'px');
    racine.style.setProperty('--ry',rx*1.4+'px');
    const vue = document.startViewTransition(changer);
    return {finished:vue.finished, skip:()=>vue.skipTransition()};
  }

  function interrompre() { courant?.arreter(); }
  window.addEventListener('pagehide',interrompre);
  document.addEventListener('pointerdown',e=>{
    if (racine.dataset.onde && e.cancelable) e.preventDefault();
  },true);
  window.addEventListener('keydown',e=>{
    if (['Tab','ArrowRight','ArrowLeft','Escape','Enter',' '].includes(e.key)) interrompre();
  },true);
  window.addEventListener('resize',()=>{
    // La barre d’adresse mobile peut modifier la hauteur pendant une animation.
    if (courant && Math.abs(innerWidth-courant.largeur)>2) interrompre();
  });
  document.addEventListener('visibilitychange',()=>document.hidden ? interrompre() : preparer());
  calme.addEventListener?.('change',()=>calme.matches ? interrompre() : preparer());
  window.addEventListener('pageshow',preparer);
  preparer();

  window.passage110 = (remplacer, ev) => {
    // Le clavier et l’historique gardent la priorité, même pendant une capture.
    if (!ev?.detail || calme.matches || document.hidden) {
      interrompre();
      remplacer();
      preparer();
      return;
    }
    if (racine.dataset.onde) return;
    interrompre();
    clearTimeout(preparation);
    const source = ev.target.closest('a');
    const x = ev.clientX, y = ev.clientY;
    // Une capture WebGL est en coordonnées de document. Après défilement,
    // la transition native garde l’ancien bas et le nouveau haut au même endroit.
    const onde = disponible && scrollY <= 1 && document.getElementById('sommaire').hidden &&
      [...page.querySelectorAll('img')].every(i=>i.complete);
    if (!onde && !document.startViewTransition) { remplacer(); preparer(); return; }

    let effet, limite, fait = false, libre = false;
    const changer = () => {
      if (fait) return;
      fait = true;
      remplacer();
    };
    const liberer = () => {
      if (libre || courant !== passage) return;
      libre = true;
      clearTimeout(limite);
      delete racine.dataset.onde;
      if (document.activeElement === document.body && document.hasFocus()) {
        page.querySelector('.ecran:not([hidden]) .question')?.focus({preventScroll:true});
      }
      if (!onde) {
        for (const cle of ['--origine','--rx','--ry']) racine.style.removeProperty(cle);
      }
      preparer();
    };
    const terminer = () => {
      if (courant !== passage) return;
      changer();
      liberer();
      courant = null;
    };
    const passage = courant = {
      largeur:innerWidth,
      arreter() {
        effet?.skip();
        terminer();
      }
    };
    racine.dataset.onde = onde ? 'questionnaire' : 'legere';
    limite = setTimeout(()=>passage.arreter(),3200);
    try {
      effet = onde
        ? moteur.distortionWave(page,changer,{
            source, focus:{x,y}, palette, preserveFocus:false,
            speed:1.18, timeout:900, onSettled:liberer
          })
        : revelation(x,y,changer);
      effet.finished.then(terminer,terminer);
    } catch {
      terminer();
    }
  };
})();
