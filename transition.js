/* Le fond de la proposition reste immobile. L’onde et le contenu utilisent
   seulement des animations de transformation et d’opacité. */
(() => {
  'use strict';
  const reduire = matchMedia('(prefers-reduced-motion: reduce)');
  let terminer;
  const finir = () => terminer?.();
  for (const evenement of ['pointerdown','wheel','keydown','hashchange','resize','pagehide']) {
    window.addEventListener(evenement, finir, {capture:true, passive:true});
  }
  reduire.addEventListener?.('change',finir);
  window.passage110 = (cadre, changer, ev) => {
    finir();
    const sortant = cadre.querySelector('.ecran:not([hidden])');
    if (!ev?.detail || reduire.matches || document.hidden || !sortant?.animate) return changer();

    const box = sortant.getBoundingClientRect();
    const x = ev.clientX, y = ev.clientY;
    const sens = x < innerWidth/2 ? -1 : 1;
    const portee = Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)*.90);
    changer();
    const entrant = cadre.querySelector('.ecran:not([hidden])');
    if (!entrant || entrant === sortant) return;

    // L’écran sortant est isolé du flux et des interactions. Aucun contenu
    // copié, aucun nouvel identifiant, pas de capture du navigateur.
    const onde = document.createElement('div');
    onde.className = 'lueur';
    onde.append(document.createElement("i"));
    onde.setAttribute('aria-hidden','true');
    const mouvements = [];
    const animer = (el, images, temps) => {
      const a = el.animate(images, {duration:temps, fill:'both', easing:'linear'});
      mouvements.push(a);
      return a;
    };
    const liberer = () => {
      sortant.removeAttribute('data-sortie');
      for(const cle of ['width','left','top'])sortant.style.removeProperty(cle);
      sortant.inert=false;
    };
    const fin = terminer = () => {
      if (terminer !== fin) return;
      terminer=null;
      mouvements.forEach(a=>a.cancel());
      liberer();
      onde.remove();
    };
    try {
      sortant.inert=true;
      sortant.setAttribute('data-sortie','');
      Object.assign(sortant.style,{top:box.top+'px',left:box.left+'px',width:box.width+'px'});
      Object.assign(onde.firstElementChild.style,{left:x+'px',top:y+'px'});
      document.body.append(onde);
      const depart = animer(sortant,[
        {opacity:1,transform:'translate3d(0,0,0) scale(1)',easing:'cubic-bezier(.38,.04,.62,1)'},
        {opacity:0,transform:'translate3d('+(-sens*14)+'px,0,0) scale(.985)'}
      ],165);
      depart.onfinish=()=>{if(terminer===fin){liberer();depart.cancel()}};
      animer(entrant,[
        {opacity:0,transform:'translate3d('+(sens*20)+'px,0,0) scale(1.014)'},
        {opacity:0,transform:'translate3d('+(sens*20)+'px,0,0) scale(1.014)',offset:.23,easing:'cubic-bezier(.20,.75,.23,1)'},
        {opacity:1,transform:'translate3d(0,0,0) scale(1)'}
      ],470);
      // Le dégradé est dessiné une fois. L’ellipse grandit depuis le clic.
      const rayon = portee / 252;
      animer(onde.firstElementChild,[
        {transform:'scale(.06)',opacity:0,easing:'cubic-bezier(.15,.3,.27,.75)'},
        {transform:'scale('+(rayon*.32)+')',opacity:.74,offset:.24,easing:'cubic-bezier(.25,.48,.48,.83)'},
        {transform:'scale('+(rayon*.96)+')',opacity:.40,offset:.7,easing:'cubic-bezier(.16,.52,.38,1)'},
        {transform:'scale('+(rayon*1.25)+')',opacity:0}
      ],560).onfinish=fin;
    }catch{fin();}
  };
})();
