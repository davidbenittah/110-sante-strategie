(() => {
  'use strict';

  // Les quatre tableaux de paiement et les prix existent déjà en HTML pour la consultation hors ligne.
  const choix = document.querySelector('.modalites');
  const options = [...document.querySelectorAll('.option-visite')];
  const formules = [...document.querySelectorAll('.formules input')];
  const chiffres = document.querySelector('.choix-offre');
  const recap = document.querySelector('.echeancier');
  // La frise et le tableau sans JavaScript ont une source de calcul commune.
  function actualiserPrix(visite,mode) {
    const tableau = recap.querySelector('table[data-visite="'+visite+'"][data-mode="'+mode+'"]');
    const col = 1 + formules.findIndex(r=>r.checked);
    const prix = [...tableau.tBodies[0].rows].map(ligne=>ligne.cells[col].textContent);
    for (const [i,radio] of formules.entries()) {
      radio.nextElementSibling.querySelector('strong').textContent = tableau.tBodies[0].rows[0].cells[i+1].textContent;
    }
    const montants = {nom:tableau.tHead.rows[0].cells[col].textContent,total:prix[0],solde:prix[2],mensuel:prix[3],dernier:prix[4]};
    chiffres.querySelectorAll('[data-val]').forEach(el=>{
      el.textContent = montants[el.dataset.val] || '';
    });
    const egales = mode==='mensuel' && prix[3]===prix[4];
    const frise = chiffres.querySelector('.frise');
    frise.classList.toggle('egales',egales);
    frise.querySelector('.periode').textContent = egales?'Mensualités':'Mois 1 à 11';
    frise.querySelector('.nombre').textContent = egales?'12':'11';
    frise.lastElementChild.hidden=egales;
    chiffres.hidden = false;
    recap.hidden = true;
  }
  const afficher = (groupe = options[0]) => {
    const visite = groupe.querySelector('input:checked').value;
    const mode = choix.querySelector('input:checked').value;
    options.forEach(f => { f.querySelector('input[value="'+visite+'"]').checked = true; });
    document.querySelectorAll('[data-visite],[data-mode]').forEach(bloc => {
      bloc.hidden = (bloc.dataset.visite && bloc.dataset.visite !== visite) ||
        (bloc.dataset.mode && bloc.dataset.mode !== mode) || false;
    });
    actualiserPrix(visite,mode);
  };
  formules.forEach(f=>f.addEventListener('change',()=>afficher()));
  document.querySelectorAll('.carte summary').forEach((titre,i)=>{
    titre.addEventListener('click',()=>{formules[i].checked=true;afficher()});
  });
  options.forEach(f => f.addEventListener('change', () => afficher(f)));
  choix.addEventListener('change', () => afficher());
  window.addEventListener('pageshow', () => afficher());
  afficher();
  [...options, choix].forEach(f => { f.hidden = false; });

  // Seul le nom de l’écran est représenté dans l’adresse. Rien n'est envoyé.
  const $ = s => document.querySelector(s);
  const plateau = $('#affiche');
  const etapes = [...document.querySelectorAll('.ecran')];
  const noms = etapes.map(el=>el.id);
  const sommaire = $('#sommaire'), index = $('.compte');
  const avant = $('#retour'), suite = $('#suite'), raccourci = $('.vers-offres');
  let position = -1;
  function menu(ouvert) {
    sommaire.hidden = !ouvert;
    index.setAttribute('aria-expanded',String(ouvert));
    if(ouvert) sommaire.querySelector('[aria-current]').focus({preventScroll:true});
  }
  for (const [i, el] of etapes.entries()) {
    const lien = document.createElement('a');
    lien.href = '#'+el.id;
    const rang = document.createElement('span');
    rang.textContent = String(i+1).padStart(2,'0');
    lien.append(rang, el.dataset.theme);
    sommaire.append(lien);
    const titre = el.querySelector('.question');
    titre.tabIndex = -1;
    titre.id = 'titre-'+el.id;
    el.setAttribute('aria-labelledby', titre.id);
  }
  function ouvrir(n,ev){
    const p = Math.max(n,0);
    const actif = etapes[p];
    if(!actif) return;
    const debut = position < 0;
    position = p;
    const remplacer = () => {
      menu(false);
      if($('#grand').open) $('#grand').close();
      etapes.forEach((el,i)=>{
        el.hidden = i!==p;
        if (i===p) sommaire.children[i].setAttribute('aria-current','step');
        else sommaire.children[i].removeAttribute('aria-current');
      });
      plateau.dataset.ecran=actif.id;
      $('#theme').textContent=actif.dataset.theme;
      $('#compte').textContent=(p+1)+' / '+etapes.length;
      index.setAttribute('aria-label',(p+1)+' / '+etapes.length+', sommaire');
      $('#pied-mot').hidden=p>0;
      avant.hidden=p===0;
      avant.href='#'+noms[Math.max(0,p-1)];
      suite.href='#'+(noms[p+1]||'offres');
      $('#suite-mot').textContent=actif.dataset.suite;
      raccourci.href = actif.id==='offres' ? '#paiement' : '#offres';
      raccourci.firstChild.nodeValue = actif.id==='offres' ? 'Les paiements ' : 'Les trois offres ';
      if(!debut) actif.querySelector('.question').focus({preventScroll:true});
      window.scrollTo(0,0);
    };
    if(!debut && window.passage110) window.passage110(plateau, remplacer, ev);
    else remplacer();
  }
  function changer(id,ev) {
    const n = noms.indexOf(id);
    if(n<0) return;
    if(location.hash!=='#'+id){
      try{ history.pushState(null,'','#'+id); }catch{location.hash=id;}
    }
    ouvrir(n,ev);
  }
  if ('scrollRestoration' in history) history.scrollRestoration='manual';
  document.addEventListener('click',ev=>{
    const a=ev.target.closest('a[href^="#"]');
    if(!a||ev.altKey||ev.metaKey||ev.ctrlKey||ev.shiftKey) return;
    if(noms.includes(a.hash.slice(1))){ev.preventDefault();changer(a.hash.slice(1),ev);}
  });
  index.onclick=()=>menu(sommaire.hidden);
  document.addEventListener('pointerdown',e=>{
    if(!sommaire.hidden&&!sommaire.contains(e.target)&&!index.contains(e.target))menu(false);
  });
  document.addEventListener('focusin',e=>{
    if(!sommaire.hidden&&!sommaire.contains(e.target)&&!index.contains(e.target))menu(false);
  });
  document.addEventListener('keydown',e=>{
    if(!sommaire.hidden&&e.key==='Escape'){menu(false);index.focus();return;}
    if(!sommaire.hidden||e.target.closest('input,textarea,select,dialog')||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
    const n=position+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0);
    if(n!==position&&noms[n]){e.preventDefault();changer(noms[n],e);}
  });
  function reprendre(){ouvrir(noms.indexOf(location.hash.slice(1)));}
  window.addEventListener('hashchange',reprendre);
  reprendre();

  // La musique d'origine du questionnaire est entièrement facultative.
  const musique=$('#fond-son'), son=$('.son');
  musique.volume=.16;
  function etatSon(){
    son.setAttribute('aria-pressed',String(!musique.paused));
    son.setAttribute('aria-label',musique.paused?'Son non, activer la musique':'Son oui, couper la musique');
    $('.son-etat').textContent=musique.paused?'non':'oui';
  }
  musique.addEventListener('play',etatSon);
  musique.addEventListener('pause',etatSon);
  son.onclick=async()=>{
    if(musique.paused){
      try{await musique.play();}catch{etatSon();$('.son-etat').textContent='indisponible';son.setAttribute('aria-label','Son indisponible');}
    }else musique.pause();
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)musique.pause();});
  // Ouverture native du dialogue, retour du focus sur l'exemple choisi à la fermeture.
  const grand = document.querySelector('#grand');
  if (typeof grand.showModal === 'function') {
    document.querySelector('#aide-zoom').hidden = false;
    const exemples = Array.from(document.querySelectorAll('.grille .pub'));
    let actif = 0;
    const voir = i => {
      actif = (i + exemples.length) % exemples.length;
      const original = exemples[actif];
      const copie = document.createElement('div');
      copie.className = original.className;
      for (const el of original.children) {
        if (!el.classList.contains('agrandir')) copie.append(el.cloneNode(true));
      }
      copie.querySelectorAll('img').forEach(img => { img.loading = 'eager'; });
      grand.querySelector('.exemple').replaceChildren(copie);
      grand.querySelector('.position').textContent = (actif+1) + ' / ' + exemples.length + ' · Images reconstituées par IA';
    };
    exemples.forEach((el, i) => {
      const bouton = document.createElement('button');
      bouton.type = 'button';
      bouton.className = 'agrandir';
      bouton.setAttribute('aria-label', 'Agrandir l’exemple ' + (i+1) + ', ' + el.dataset.titre);
      bouton.setAttribute('aria-haspopup', 'dialog');
      bouton.onclick = () => { voir(i); grand.showModal(); };
      el.append(bouton);
    });
    grand.querySelector('#precedent').onclick = () => voir(actif - 1);
    grand.querySelector('#suivant').onclick = () => voir(actif + 1);
    grand.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') voir(actif - 1);
      if (e.key === 'ArrowRight') voir(actif + 1);
    });
    grand.addEventListener('click', e => {
      if (e.target === grand) {
        const r = grand.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) grand.close();
      }
    });
    grand.onclose = () => grand.querySelector('.exemple').replaceChildren();
  }

  // Démonstration pilotée par la page ou par le curseur. Seules les paires utiles
  // sont décodées, sans fetch, pour que l'aperçu fonctionne aussi en file://.
  const zone = document.querySelector('[data-film]');
  const ecrans = Array.from(zone.querySelectorAll('[data-jeu]'));
  const commande = zone.querySelector('.pilotage');
  const curseur = document.querySelector('#trajet');
  const retour = document.querySelector('#auto');
  const n = Number(zone.dataset.images);
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const connexion = navigator.connection;
  const limite = connexion?.saveData || /2g/.test(connexion?.effectiveType || '') ||
    navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2;
  let souhaite = Number(curseur.value), affiche = souhaite;
  let enCours = false;
  const leger = () => calme.matches || limite;
  const reperes = [...document.querySelectorAll('.reperes button')];
  function situer(i) {
    const lieu = i<n*.27?0:i<n*.7?1:2;
    reperes.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===lieu)));
    ecrans.forEach((image,k)=>{image.alt=['La rue','L’entrée','L’accueil'][lieu]+(k?' sur téléphone':' sur ordinateur');});
  }
  function indicateur(i) {
    situer(i);
    const nom = i < n*.27 ? 'Rue' : i < n*.7 ? 'Entrée' : 'Accueil';
    curseur.value = String(i);
    curseur.style.setProperty('--pos', (100*(i-1)/(n-1))+'%');
    curseur.setAttribute('aria-valuetext', nom + ', ' + Math.round(100*(i-1)/(n-1)) + ' %');
  }
  // Une paire à la fois. En cas d'échec, les deux vues précédentes restent en place.
  async function dessiner() {
    if (enCours || souhaite === affiche) return;
    const index = souhaite;
    enCours = true;
    try {
      const images = await Promise.all(ecrans.map(async el => {
        const img = new Image();
        img.src = 'visite/' + el.dataset.jeu + '/' + String(index).padStart(4,'0') + '.webp';
        await img.decode();
        return img;
      }));
      if (!leger() || index === souhaite) {
        ecrans.forEach((el,k) => { el.src = images[k].src; });
        affiche = index;
      }
    } catch {
      if (index === souhaite) {
        souhaite = affiche;
        if (leger()) {
          const pos = [1,86,n].indexOf(affiche);
          situer(affiche);
          curseur.value = String(pos+1);
          curseur.setAttribute('aria-valuetext',['Rue','Entrée','Accueil'][pos]);
        } else indicateur(affiche);
        commande.querySelector('label').textContent = 'Image indisponible. Essaie une autre position.';
      }
    } finally {
      enCours = false;
      if (souhaite !== affiche) requestAnimationFrame(dessiner);
    }
  }
  function regler(i) {
    souhaite = Math.min(n, Math.max(1, Math.round(i)));
    indicateur(souhaite);
    dessiner();
  }
  function adapter() {
    retour.hidden = true;
    commande.querySelector('label').hidden = !retour.hidden;
    commande.querySelector('label').textContent = leger()
      ? 'Trois vues fixes au choix'
      : 'Fais glisser pour entrer';
    curseur.step = '1';
    if (leger()) {
      curseur.max = '3';
      const palier = souhaite < n*.27 ? 0 : souhaite < n*.7 ? 1 : 2;
      curseur.value = String(palier+1);
      curseur.style.setProperty('--pos', 50*palier+'%');
      souhaite = [1,86,n][palier];
      situer(souhaite);
      curseur.setAttribute('aria-valuetext',['Rue','Entrée','Accueil'][palier]);
      dessiner();
    } else {
      curseur.max = String(n);
      indicateur(souhaite);

    }
  }
  curseur.oninput = () => {

    retour.hidden = leger() || curseur.value === "1";
    commande.querySelector("label").hidden = !retour.hidden;
    if (leger()) {
      const index = Number(curseur.value)-1;
      curseur.setAttribute('aria-valuetext',['Rue','Entrée','Accueil'][index]);
      curseur.style.setProperty("--pos", (50*index)+"%");
      souhaite = [1,86,n][index];
      situer(souhaite);
      dessiner();
    } else regler(Number(curseur.value));
  };
  retour.onclick = () => {
    retour.hidden = true;
    commande.querySelector('label').hidden = false;
    curseur.focus({preventScroll:true});
    regler(1);
  };
  document.querySelector('.reperes').hidden=false;
  reperes.forEach((bouton,i)=>bouton.onclick=()=>{
    curseur.value=leger()?String(i+1):bouton.dataset.vue;
    curseur.oninput();
  });
  commande.hidden = false;
  adapter();
  calme.addEventListener?.('change', adapter);
  function parcourir(cible) {
    retour.hidden = cible<=1;
    commande.querySelector('label').hidden = !retour.hidden;
    regler(cible);
  }
  // Le défilement sur les photos pilote la visite sans déplacer les écrans.
  const duo = zone.querySelector('.duo');
  zone.addEventListener('wheel',e=>{
    if(leger()||e.ctrlKey||e.metaKey||!e.cancelable) return;
    const delta=(Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX)*(e.deltaMode===1?20:1);
    if(!delta || (souhaite<=1 && delta<0) || (souhaite>=n && delta>0))return;
    e.preventDefault();
    parcourir(souhaite + Math.sign(delta)*Math.max(1,Math.abs(delta)*n/750));
  },{passive:false});
  let glisse;
  duo.addEventListener('pointerdown',e=>{
    if(leger()||!e.isPrimary || e.button!==0)return;
    glisse={x:e.clientX,y:e.clientY,debut:souhaite};
    duo.setPointerCapture(e.pointerId);
  });
  duo.addEventListener('pointermove',e=>{
    if(!glisse||!e.isPrimary)return;
    const dx=e.clientX-glisse.x,dy=glisse.y-e.clientY;
    parcourir(glisse.debut+(Math.abs(dx)>Math.abs(dy)?dx:dy)*n/duo.offsetWidth);
  });
  duo.addEventListener('lostpointercapture',()=>{glisse=null;});
})();
