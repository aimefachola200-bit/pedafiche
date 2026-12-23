/* PédaFiche Bénin — version hors ligne (GitHub Pages). Conception : Maître Aimé FACHOLA */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const txt = s => esc(s).replace(/\*\*(.+?)\*\*/gs, '<b>$1</b>').replace(/\*\*/g, '').replace(/\n/g, '<br>');
const cache = {};
async function charger(p) { if (!cache[p]) { const r = await fetch(p); if (!r.ok) throw new Error(p); cache[p] = await r.json(); } return cache[p]; }
let META;
const LS = {
  lire(k, d) { try { const v = localStorage.getItem('pf.' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  ecrire(k, v) { try { localStorage.setItem('pf.' + k, JSON.stringify(v)); } catch { } }
};
const profil = () => LS.lire('profil', { nom: '', ecole: '', circ: '', classes: [] });
const fait = () => LS.lire('fait', {});
const fmt = iso => iso.split('-').reverse().join('/');
const jourLib = iso => { const d = new Date(iso + 'T12:00:00'); return ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'][d.getDay()] + ' ' + String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
const lundiDe = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const pastille = m => `<span class="pastille" style="background:${META.couleur_mat[m] || '#555'}">${esc(META.lib_mat[m] || m)}</span>`;

function paysage(on) { $('#pg').textContent = on ? '@page{size:A4 landscape;margin:8mm}' : '@page{size:A4;margin:10mm}'; }
function filigrane() {
  const n = profil().nom || '', el = $('#filigrane'); el.innerHTML = '';
  if (!n) return;
  for (let y = 0; y < 1300; y += 170) for (let x = -150; x < 1000; x += 300) { const s = document.createElement('span'); s.textContent = n; s.style.left = (x + ((y / 170 | 0) % 2) * 150) + 'px'; s.style.top = y + 'px'; el.append(s); }
}
function ajuster() {   // réduit la police jusqu'à ce que chaque feuille tienne
  document.querySelectorAll('.feuille.fit').forEach(f => { f.classList.remove('libre'); let t = 12; f.style.fontSize = t + 'px'; while (f.scrollHeight > f.clientHeight + 1 && t > 9) { t -= .5; f.style.fontSize = t + 'px'; } if (f.scrollHeight > f.clientHeight + 1) { f.classList.add('libre'); f.style.fontSize = '9px'; } });
}
window.addEventListener('beforeprint', () => { filigrane(); ajuster(); });

function nav() {
  $('#nav').innerHTML = '<a href="#/">Mes classes</a><a href="#/calendrier">Calendrier scolaire</a><a href="#/secondaire">Secondaire (épreuves)</a><a href="#/documents">Mes documents</a><a href="#/profil">Mon profil</a><a href="docs/examens_professionnels_methodes.pdf" target="_blank" rel="noopener">Examens professionnels (PDF)</a>';
  $('#pied').textContent = `Conception : ${META.concepteur}${META.tel ? ' — ' + META.tel : ''} · Année scolaire ${META.annee}`;
}
function classeNav(i, actif) {
  const L = [['', 'Cette semaine'], ['fiches', 'Fiches'], ['resumes', 'Résumés'], ['prog', 'Progression annuelle'], ['planmois', 'Planning mensuel'], ['edt', 'Emploi du temps'], ['eval', 'Évaluations'], ['calcul', 'Calcul'], ['dictees', 'Dictées'], ['conjugaison', 'Conjugaison'], ['pexec', "Point d'exécution"]];
  return '<div class="onglets noprint">' + L.map(([k, t]) => `<a class="${actif === k ? 'on' : ''}" href="#/c/${i}${k ? '/' + k : ''}">${t}</a>`).join('') + '</div>';
}
const imprimer = (t = 'Imprimer / Enregistrer en PDF') => `<button class="btn noprint" onclick="window.print()">${t}</button>`;
const dl = (t = 'Télécharger PDF / Word') => `<button class="btn noprint" id="dlbtn">${t}</button>`;
const telecharger = (titre, html) => (window.DocExport ? window.DocExport.choisir(titre, html) : window.print());
const lierDl = (titre, html) => { const b = $('#dlbtn'); if (b) b.onclick = () => telecharger(titre, typeof html === 'function' ? html() : html); };

/* ----------------------------------------------------------------- accueil / profil */
function accueil() {
  const p = profil();
  if (!p.classes.length) return profilPage(true);
  $('#app').innerHTML = `<h1>${p.photo ? `<img src="${p.photo}" alt="" style="width:44px;height:55px;object-fit:cover;border-radius:6px;vertical-align:middle;margin-right:8px">` : ''}Mes classes</h1><div class="grille">${p.classes.map((c, i) => `<div class="carte"><h2>${esc(c.nom)} — ${esc(META.lib_cours[c.cours])}</h2>
    <div class="petit">${esc(c.ecole || p.ecole)} · effectif ${esc(c.effectif || '…')}</div><div class="barre"><a class="btn" href="#/c/${i}">Ouvrir</a></div></div>`).join('')}</div>
    <div class="barre"><a class="btn sec" href="#/profil">Modifier mon profil et mes classes</a></div>
    <p class="petit">Application hors ligne : vos réglages et votre suivi restent sur cet appareil. Le nom saisi dans « Mon profil » s'imprime en filigrane sur chaque document.</p>`;
}
/* ---- v2.6.2 : photo d'identité de l'enseignant(e) (caméra ou fichier), enregistrée sur l'appareil ---- */
const photoReduite = (src, w, h) => new Promise(ok => {
  const k = Math.min(1, 360 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); if (window.FondPhoto) FondPhoto.appliquer(c); ok(c.toDataURL('image/jpeg', 0.8));
});
const photoDepuisFichier = f => new Promise(ok => {
  const u = URL.createObjectURL(f), im = new Image();
  im.onload = async () => { const d = await photoReduite(im, im.naturalWidth, im.naturalHeight); URL.revokeObjectURL(u); ok(d); };
  im.onerror = () => { URL.revokeObjectURL(u); ok(''); }; im.src = u;
});
function ouvrirCamera(onPhoto) {
  let flux = null, face = 'user';
  const fond = document.createElement('div'); fond.className = 'noprint'; fond.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.85);z-index:99;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:12px';
  fond.innerHTML = '<video autoplay playsinline muted style="max-width:100%;max-height:65vh;border-radius:10px;background:#000"></video><div class="petit" style="color:#fff" id="camMsg">Démarrage de la caméra…</div><div class="barre"><button type="button" class="btn" id="camSnap">Prendre la photo</button> <button type="button" class="btn sec" id="camFlip">Avant ⇄ Arrière</button> <button type="button" class="btn sec" id="camFin">Fermer</button></div>';
  document.body.appendChild(fond);
  const v = fond.querySelector('video'), msg = fond.querySelector('#camMsg');
  const stop = () => { if (flux) { flux.getTracks().forEach(t => t.stop()); flux = null; } };
  const fermer = () => { stop(); fond.remove(); };
  async function demarrer() {
    stop();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { msg.textContent = 'Caméra indisponible ici : utilisez « Fichier ».'; return; }
    try { flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: face } }, audio: false }); v.srcObject = flux; v.style.transform = face === 'user' ? 'scaleX(-1)' : ''; msg.textContent = face === 'user' ? 'Caméra avant' : 'Caméra arrière'; }
    catch (e) { msg.textContent = e && e.name === 'NotAllowedError' ? 'Accès à la caméra refusé : autorisez-le dans les réglages du navigateur.' : 'Caméra introuvable : utilisez « Fichier ».'; }
  }
  fond.querySelector('#camSnap').onclick = async () => {
    if (!flux || !v.videoWidth) { msg.textContent = "La caméra n'est pas prête."; return; }
    const k = Math.min(1, 360 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
    const g = c.getContext('2d'); if (face === 'user') { g.translate(c.width, 0); g.scale(-1, 1); } g.drawImage(v, 0, 0, c.width, c.height);
    if (window.FondPhoto) FondPhoto.appliquer(c);
    onPhoto(c.toDataURL('image/jpeg', 0.8)); fermer();
  };
  fond.querySelector('#camFlip').onclick = () => { face = face === 'user' ? 'environment' : 'user'; demarrer(); };
  fond.querySelector('#camFin').onclick = fermer;
  demarrer();
}
function profilPage(premier) {
  const p = profil(); let photo = p.photo || '';
  const ligne = (c, i) => `<tr><td><input name="cn${i}" value="${esc(c.nom)}" placeholder="CM2 A"></td><td><select name="cc${i}">${META.cours.map(k => `<option value="${k}" ${c.cours === k ? 'selected' : ''}>${esc(META.lib_cours[k])}</option>`).join('')}</select></td><td><input name="ce${i}" value="${esc(c.effectif)}" size="4"></td></tr>`;
  const cl = [...p.classes, { nom: '', cours: 'CM2', effectif: '' }];
  $('#app').innerHTML = `<h1>${premier ? 'Bienvenue — créez votre profil' : 'Mon profil'}</h1><form id="f" class="carte">
   <div class="barre" style="align-items:center"><div id="phCadre" style="width:96px;height:120px;border:1px solid var(--bord);border-radius:8px;background:#f2f4f7;overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:.75em;text-align:center;color:#667085">Pas de photo</div>
    <div><b>Photo d'identité</b><br><button type="button" class="btn" id="phCam">Caméra</button> <button type="button" class="btn sec" id="phFic">Fichier</button> <button type="button" class="btn sec" id="phDel">Retirer</button> ${window.FondPhoto ? FondPhoto.select() : ''}<input type="file" accept="image/*" id="phIn" style="display:none"><div class="petit">Enregistrée sur cet appareil seulement.</div></div></div>
   <p>Nom et prénoms de l'enseignant(e) (imprimé en filigrane) :<br><input name="nom" value="${esc(p.nom)}" size="40" placeholder="Prénom NOM"></p>
   <p>École : <input name="ecole" value="${esc(p.ecole)}" size="30"> Circonscription scolaire : <input name="circ" value="${esc(p.circ)}" size="24"></p>
   <table><tr><th>Classe</th><th>Cours</th><th>Effectif</th></tr>${cl.map(ligne).join('')}</table>
   <p class="petit">Une ligne vide est ajoutée à chaque enregistrement pour une autre classe.</p><button class="btn">Enregistrer</button></form>`;
  const phMaj = () => { $('#phCadre').innerHTML = photo ? `<img src="${photo}" alt="Photo" style="width:100%;height:100%;object-fit:cover">` : 'Pas de photo'; };
  phMaj();
  $('#phCam').onclick = () => ouvrirCamera(d => { photo = d; phMaj(); });
  $('#phFic').onclick = () => $('#phIn').click();
  $('#phIn').onchange = async e => { const f = e.target.files[0]; if (f) { const d = await photoDepuisFichier(f); if (d) { photo = d; phMaj(); } } e.target.value = ''; };
  $('#phDel').onclick = () => { photo = ''; phMaj(); };
  $('#f').onsubmit = e => {
    e.preventDefault(); const d = new FormData(e.target), classes = [];
    for (let i = 0; i < cl.length; i++) if ((d.get('cn' + i) || '').trim()) classes.push({ nom: d.get('cn' + i).trim(), cours: d.get('cc' + i), effectif: d.get('ce' + i) });
    LS.ecrire('profil', { nom: d.get('nom').trim(), ecole: d.get('ecole').trim(), circ: d.get('circ').trim(), classes, photo }); filigrane(); location.hash = '#/';
    if (location.hash === '#/') accueil();
  };
}

/* ----------------------------------------------------------------- semaine */
async function semaine(i, params) {
  const c = profil().classes[i], D = await charger(`data/semaine/${c.cours}.json`);
  const cles = Object.keys(D.semaines).sort();
  let ref = params.get('s') || iso(lundiDe(new Date()));
  if (!D.semaines[ref]) ref = ref < cles[0] ? cles[0] : cles[cles.length - 1];
  const k = cles.indexOf(ref), S = D.semaines[ref], f = fait();
  const lien = x => x ? `<a class="btn sec" href="#/c/${i}?s=${x}">${fmt(x)}</a>` : '';
  const jours = S.jours.map(j => `<div class="jour ${j.classe ? '' : 'off'}"><b>${jourLib(j.date)}</b>${j.evts.map(e => `<div class="petit">${esc(e)}</div>`).join('')}${j.classe ? '' : '<div class="petit">Pas de classe</div>'}
    ${j.creneaux.map(cr => `<div class="cr"><span class="petit">${esc(cr.horaire)}</span><br>${esc(cr.libelle)}${cr.fiche_id ? `<br><a class="${f[cr.fiche_id] ? 'fait' : ''}" href="#/c/${i}/fiche/${cr.fiche_id}">${esc(cr.fiche_titre)}</a>` : ''}</div>`).join('')}</div>`).join('');
  const sug = Object.entries(S.sugg).map(([m, l]) => `<div class="carte">${pastille(m)}<ul>${l.map(x => `<li><a class="${f[x.id] ? 'fait' : ''}" href="#/c/${i}/fiche/${x.id}">${esc(x.titre)}</a></li>`).join('')}</ul></div>`).join('');
  $('#app').innerHTML = `<h1>${esc(c.nom)} — ${esc(META.lib_cours[c.cours])}</h1>${classeNav(i, '')}
   <div class="barre"><b>Semaine du ${fmt(ref)}</b> ${S.trimestre ? '· ' + esc(S.trimestre) : ''} ${lien(cles[k - 1])} ${lien(cles[k + 1])} <a class="btn sec" href="#/c/${i}">Aujourd'hui</a>
   ${Object.keys(S.sugg).length ? `<a class="btn" href="#/c/${i}/classeur?s=${ref}">Classeur de la semaine (impression)</a>` : ''}</div>
   <div class="sem">${jours}</div><h2>Fiches à préparer cette semaine</h2>${sug || '<div class="carte">' + (S.jours.every(j => !j.classe) ? 'Semaine de congé ou de vacances : pas de classe.' : 'Période de révision, d’intégration ou d’évaluation : pas de nouvelle fiche prévue (voir l’onglet Fiches pour en choisir).') + '</div>'}`;
}
async function classeur(i, params) {
  const c = profil().classes[i], D = await charger(`data/semaine/${c.cours}.json`), F = await charger(`data/fiches/${c.cours}.json`);
  const S = D.semaines[params.get('s')]; if (!S) return introuvable();
  const ids = META.ordre_mat.flatMap(m => (S.sugg[m] || []).map(x => x.id)).slice(0, 40), par = Object.fromEntries(F.map(f => [f.id, f]));
  $('#app').innerHTML = `<div class="barre noprint"><a class="btn sec" href="#/c/${i}?s=${params.get('s')}">← Retour</a>${imprimer()}<span class="petit">Chaque fiche tient sur une page (elle se poursuit sur la suivante si elle est très longue).</span></div>` + ids.map(id => fichePages(par[id], c)).join('');
  filigrane(); ajuster();
}

/* ----------------------------------------------------------------- fiches */
async function fiches(i, params) {
  const c = profil().classes[i], F = await charger(`data/fiches/${c.cours}.json`), f = fait();
  const mats = META.ordre_mat.filter(m => F.some(x => x.matiere === m));
  const mat = mats.includes(params.get('m')) ? params.get('m') : mats[0], q = (params.get('q') || '').trim();
  const sa = s => String(s ?? '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();
  let liste = F.filter(x => x.matiere === mat);
  if (q) { const mots = sa(q).split(/\s+/); liste = liste.filter(x => { const t = sa(['titre', 'intitule', 'sous_matiere', 'contenus', 'unite'].map(k => x[k] || '').join(' ')); return mots.every(m => t.includes(m)); }); }
  const unites = []; let last = null;
  for (const x of liste.slice(0, 400)) { const cle = [x.sous_matiere, x.unite, x.sa, x.intitule].join('|'); if (cle !== last) { unites.push({ x, l: [] }); last = cle; } unites[unites.length - 1].l.push(x); }
  $('#app').innerHTML = `<h1>Fiches — ${esc(c.nom)}</h1>${classeNav(i, 'fiches')}
   <form class="barre" id="ff"><select name="m">${mats.map(m => `<option value="${m}" ${m === mat ? 'selected' : ''}>${esc(META.lib_mat[m])}</option>`).join('')}</select>
   <input name="q" value="${esc(q)}" placeholder="Rechercher un titre…"><button class="btn">Chercher</button> <span class="petit">${liste.length} fiche(s)</span></form>
   ${unites.map(u => `<div class="carte"><b>${esc([u.x.sous_matiere, u.x.unite].filter(Boolean).join(' — '))}</b> ${esc(u.x.intitule || '')} ${u.x.sa ? `<span class="petit">SA ${esc(u.x.sa)}</span>` : ''}<ul>${u.l.map(x => `<li><a class="${f[x.id] ? 'fait' : ''}" href="#/c/${i}/fiche/${x.id}">${esc(x.titre)}</a> <span class="petit">${esc(x.duree || '')}${x.seance ? ' · S' + x.seance : ''}</span></li>`).join('')}</ul></div>`).join('')}`;
  $('#ff').onsubmit = e => { e.preventDefault(); const d = new FormData(e.target); location.hash = `#/c/${i}/fiches?m=${d.get('m')}&q=${encodeURIComponent(d.get('q'))}`; };
  $('#ff').m.onchange = () => $('#ff').requestSubmit();
}
function fichePages(f, c) {
  const p = profil(), col = META.couleur_mat[f.matiere] || '#1A3A6B', T = (k, v) => v ? `<tr><td class="k">${k}</td><td>${txt(v)}</td></tr>` : '';
  const plan = [['Compétence disciplinaire', 'cd'], ['Compétences transversales', 'ct'], ['Contenus / connaissances', 'contenus'], ['Stratégies', 'strategies'], ['Matériel / supports', 'materiel'], ['Objectifs', 'objectifs']]
    .filter(([, k]) => f[k] && !String(f[k]).toLowerCase().startsWith('confer')).map(([a, k]) => T(a, f[k])).join('');
  const ban = (t, d) => `<div class="bandeau" style="background:${col}"><span>${txt(t)}</span><span>${txt(d)}</span></div>`;
  const lignes = (f.deroulement || []).map(r => `<tr><td style="width:19%"><b>${txt(String(r[0] || '').replace(/\*\*/g, ''))}</b></td><td style="width:58%">${txt(r[1])}</td><td style="width:23%"><i>${txt(r[2])}</i></td></tr>`).join('');
  const fin = [['Évaluation', f.evaluation], ['Projection', f.projection]].filter(x => x[1]).map(([a, v]) => T(a, v)).join('');
  return `<div class="feuille flux">${ban(`${META.lib_mat[f.matiere]}${f.sous_matiere ? ' — ' + f.sous_matiere : ''}`, `${f.cours} · ${f.duree || ''}`)}
   <table style="margin-top:4px"><tr><td class="k">Enseignant(e)</td><td>${esc(p.nom)}</td><td class="k">École</td><td>${esc(c.ecole || p.ecole)}</td></tr>
   <tr><td class="k">Circonscription</td><td>${esc(p.circ)}</td><td class="k">Année</td><td>${esc(META.annee)}</td></tr>
   <tr><td class="k">Classe / effectif</td><td>${esc(c.nom)} / ${esc(c.effectif)}</td><td class="k">Date</td><td>…… / …… / ………</td></tr>
   <tr><td class="k">Unité / SA / séance</td><td colspan="3">${esc(f.unite || '')} — ${esc(f.intitule || '')} — SA ${esc(f.sa || '…')} / S${esc(f.seance || '…')}</td></tr></table>
   <h2 class="t">${txt(f.titre)}</h2><table>${plan}</table>${f.activite_preliminaire ? `<table>${T('Activité préliminaire', f.activite_preliminaire)}</table>` : ''}
   <h2 class="t" style="font-size:1.1em">DÉROULEMENT DE LA SÉANCE</h2><table class="deroul"><thead><tr style="background:${col};color:#fff"><th>Phases</th><th>Consignes (activités)</th><th>Résultats attendus</th></tr></thead><tbody>${lignes}</tbody></table>
   ${fin ? `<table>${fin}</table>` : ''}${f.je_retiens ? `<table>${T('Je retiens', f.je_retiens)}</table>` : ''}${window.FIGURES_PED ? window.FIGURES_PED.bloc(f.titre) : ''}${f.mention ? `<div class="petit"><i>${txt(f.mention)}</i></div>` : ''}</div>`;
}
async function fiche(i, id) {
  const c = profil().classes[i], F = await charger(`data/fiches/${c.cours}.json`), f = F.find(x => x.id === id); if (!f) return introuvable();
  const R = await charger(`data/resumes/${c.cours}.json`), liés = R.filter(r => (r.fiches || []).includes(id)), fa = fait(), s = fa[id];
  $('#app').innerHTML = `<h1>${esc(f.titre)}</h1>${classeNav(i, 'fiches')}<div class="barre noprint"><a class="btn sec" href="#/c/${i}/fiches?m=${f.matiere}">← Fiches</a>${imprimer('Imprimer la fiche')}
   <label><input type="checkbox" id="ok" ${s ? 'checked' : ''}> Séance réalisée ${s ? '(le ' + fmt(s.date) + ')' : ''}</label><input id="obs" placeholder="Observation" value="${esc(s ? s.obs : '')}" size="30"></div>
   ${liés.length ? `<div class="barre noprint">Résumés liés : ${liés.map(r => `<a href="#/c/${i}/resume/${r.id}">${esc(r.titre)}</a>`).join(' · ')}</div>` : ''}${fichePages(f, c)}`;
  const maj = () => { const x = fait(); if ($('#ok').checked) x[id] = { date: iso(new Date()), obs: $('#obs').value.slice(0, 500) }; else delete x[id]; LS.ecrire('fait', x); };
  $('#ok').onchange = () => { maj(); fiche(i, id); }; $('#obs').onchange = maj; filigrane(); ajuster();
}

/* ----------------------------------------------------------------- résumés */
async function resumes(i, params) {
  const c = profil().classes[i], R = await charger(`data/resumes/${c.cours}.json`);
  const mats = META.ordre_mat.filter(m => R.some(x => x.matiere === m)); if (!mats.length) { $('#app').innerHTML = `<h1>Résumés</h1>${classeNav(i, 'resumes')}<div class="carte">Pas de résumés pour cette classe.</div>`; return; }
  const mat = mats.includes(params.get('m')) ? params.get('m') : mats[0], mois = params.get('mo') || '', q = (params.get('q') || '').trim();
  const sa = s => String(s ?? '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();
  let l = R.filter(r => r.matiere === mat && (!mois || r.mois === mois));
  if (q) { const mots = sa(q).split(/\s+/); l = l.filter(r => { const t = sa(['titre', 'domaine', 'regle', 'collection'].map(k => r[k] || '').join(' ')); return mots.every(m => t.includes(m)); }); }
  $('#app').innerHTML = `<h1>Résumés — ${esc(c.nom)}</h1>${classeNav(i, 'resumes')}
   <form class="barre" id="rf"><select name="m">${mats.map(m => `<option value="${m}" ${m === mat ? 'selected' : ''}>${esc(META.lib_mat[m])}</option>`).join('')}</select>
   <select name="mo"><option value="">Tous les mois</option>${META.mois.map(m => `<option ${m === mois ? 'selected' : ''}>${m}</option>`).join('')}</select>
   <input name="q" value="${esc(q)}" placeholder="Rechercher…"><button class="btn">Chercher</button> <span class="petit">${l.length} résumé(s)</span></form>
   <table><tr><th>Titre</th><th>Domaine</th><th>Mois</th></tr>${l.slice(0, 300).map(r => `<tr><td><a href="#/c/${i}/resume/${r.id}">${esc(r.titre)}</a></td><td>${esc([r.collection, r.domaine].filter(Boolean).join(' — '))}</td><td>${esc(r.mois || '')}</td></tr>`).join('')}</table>`;
  $('#rf').onsubmit = e => { e.preventDefault(); const d = new FormData(e.target); location.hash = `#/c/${i}/resumes?m=${d.get('m')}&mo=${encodeURIComponent(d.get('mo'))}&q=${encodeURIComponent(d.get('q'))}`; };
  $('#rf').m.onchange = $('#rf').mo.onchange = () => $('#rf').requestSubmit();
}
async function resume(i, id, params) {
  const c = profil().classes[i], R = await charger(`data/resumes/${c.cours}.json`), r = R.find(x => x.id === id); if (!r) return introuvable();
  const corr = params.get('corrige') !== '0', col = META.couleur_mat[r.matiere] || '#1A3A6B', exos = (r.exercices || []).filter(e => e && typeof e === 'object');
  const voc = Array.isArray(r.vocabulaire) ? r.vocabulaire.join(', ') : r.vocabulaire;
  const bloc = [['Je retiens', r.regle], ['Ma méthode', r.methode], ['Exemple', r.exemple], ['Vocabulaire', voc]].filter(x => x[1]).map(([a, v]) => `<tr><td class="k" style="width:17%">${a}</td><td>${txt(v)}</td></tr>`).join('');
  $('#app').innerHTML = `<h1>${esc(r.titre)}</h1>${classeNav(i, 'resumes')}<div class="barre noprint"><a class="btn sec" href="#/c/${i}/resumes?m=${r.matiere}">← Résumés</a>${imprimer('Imprimer le résumé')}
   <a class="btn sec" href="#/c/${i}/resume/${id}?corrige=${corr ? 0 : 1}">${corr ? 'Version élève (sans corrigé)' : 'Version enseignant (avec corrigé)'}</a></div>
   <div class="feuille fit"><div class="bandeau" style="background:${col}"><span>RÉSUMÉ — ${esc(META.lib_mat[r.matiere])}</span><span>${esc(r.cours)} · ${esc(r.mois || '')}</span></div>
   <p>Élève : …………………………………………&nbsp;&nbsp; Classe : ${esc(c.nom)} &nbsp;&nbsp; Date : …… / …… / ………</p>
   <h2 class="t" style="font-size:1.6em">${txt(r.titre)}</h2><div class="petit" style="text-align:center"><i>${esc([r.collection, r.domaine].filter(Boolean).join(' — '))}</i></div>
   ${bloc ? `<table style="margin-top:6px">${bloc}</table>` : ''}
   ${exos.length ? `<h3 style="color:${col}">JE M'ENTRAÎNE</h3>${exos.map((e, k) => `<div><b>${k + 1}.</b> ${txt(e.q)}<div style="border-bottom:1px dotted #999;height:16px"></div></div>`).join('')}` : ''}
   ${corr && exos.length ? `<p class="ens"><b>Corrigé (enseignant)</b></p><table>${exos.map((e, k) => `<tr><td style="width:7%"><b>${k + 1}.</b></td><td>${txt(e.r)}</td></tr>`).join('')}</table>` : ''}
   ${r.mention ? `<div class="petit"><i>${txt(r.mention)}</i></div>` : ''}</div>`;
  filigrane(); ajuster();
}

/* ----------------------------------------------------------------- progression / EDT */
async function prog(i) {
  const c = profil().classes[i];
  if (c.cours === 'MAT') { $('#app').innerHTML = `<h1>Progression annuelle</h1>${classeNav(i, 'prog')}<div class="carte">La progression officielle couvre le CI au CM2.</div>`; return; }
  const P = await charger(`data/prog/${c.cours}.json`); paysage(true);
  const cols = META.plan_cols;
  $('#app').innerHTML = `<h1>Progression annuelle — ${esc(c.nom)}</h1>${classeNav(i, 'prog')}<div class="barre noprint">${imprimer()}</div>
   <p class="petit">Planification mensuelle officielle ; les fiches correspondantes sont indiquées par matière.</p>
   <table><tr><th>Mois</th>${cols.map(m => `<th>${esc(META.lib_mat[m] || m)}</th>`).join('')}</tr>${P.map(l => `<tr><td class="c0">${esc(l.trimestre || '')} — ${esc(l.mois)}</td>${cols.map(m => { const x = l.matieres[m]; return `<td>${txt(x.texte)}${x.fiches.length ? `<div class="petit"><a href="#/c/${i}/fiches?m=${m}&mois=${encodeURIComponent(l.mois)}">${x.fiches.length} fiche(s)</a>${x.mode === 'lineaire' ? ' (répartition indicative)' : ''}</div>` : ''}</td>`; }).join('')}</tr>`).join('')}</table>`;
  filigrane();
}
async function edtPage(i) {
  const c = profil().classes[i], D = await charger(`data/semaine/${c.cours}.json`), J = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi']; paysage(true);
  $('#app').innerHTML = `<h1>Emploi du temps — ${esc(c.nom)}</h1>${classeNav(i, 'edt')}<div class="barre noprint">${imprimer()}</div><p class="petit">Modèle officiel (MEMP) du cours.</p>
   <table><tr><th>Horaire</th>${META.jours.map(j => `<th>${j}</th>`).join('')}</tr>${D.edt.lignes.map(l => `<tr><td class="c0">${esc(l.horaire)}</td>${J.map(j => `<td>${txt(l[j])}</td>`).join('')}</tr>`).join('')}</table>`;
  filigrane();
}

/* ----------------------------------------------------------------- calendrier */
async function calendrier() {
  const K = await charger('data/calendrier.json'); paysage(false);
  $('#app').innerHTML = `<h1>Calendrier scolaire ${esc(K.annee)}</h1><div class="barre noprint">${imprimer()}</div><p class="petit">${esc(K.ref.reference)}</p>
   <div class="carte">${K.resume.jours_de_classe} jours de classe · ${K.resume.semaines} semaines · rentrée le ${fmt(K.resume.rentree)} · fin des cours le ${fmt(K.resume.fin_cours)}</div>
   <table><tr><th>Période</th><th>Type</th><th>Du</th><th>Au</th><th>Précision</th><th>Durée</th></tr>${K.periodes.map(p => `<tr><td>${esc(p.libelle)}</td><td><span class="pastille" style="background:#555">${esc(K.types[p.type])}</span></td><td>${fmt(p.debut)}</td><td>${fmt(p.fin)}</td><td>${esc(p.precision || '')}</td><td>${esc(p.duree || '')}</td></tr>`).join('')}</table>
   <div>${K.grilles.map(([an, m, sem]) => `<div class="mois"><b>${esc(K.mois_noms[m - 1])} ${an}</b><table><tr>${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<th>${x}</th>`).join('')}</tr>${sem.map(s => `<tr>${s.map(j => j ? `<td class="${j.type}">${j.jour}</td>` : '<td></td>').join('')}</tr>`).join('')}</table></div>`).join('')}</div>
   <p class="petit">Vert : jour de classe · rouge : férié ou congé · violet : vacances · bleu : événement.</p>`;
  filigrane();
}

/* ----------------------------------------------------------------- évaluations */
async function evals(i, params) {
  const c = profil().classes[i];
  if (c.cours === 'MAT') { $('#app').innerHTML = `<h1>Évaluations</h1>${classeNav(i, 'eval')}<div class="carte">La banque d'épreuves couvre le CI au CM2.</div>`; return; }
  const E = await charger(`data/eval/${c.cours}.json`), per = E.jeux[params.get('p')] ? params.get('p') : E.periodes[0][0];
  $('#app').innerHTML = `<h1>Évaluations — ${esc(c.nom)}</h1>${classeNav(i, 'eval')}
   <form class="barre" id="pf"><select name="p">${E.periodes.map(p => `<option value="${p[0]}" ${p[0] === per ? 'selected' : ''}>${esc(p[1])}</option>`).join('')}</select></form>
   <div class="petit">Épreuves générées d'après la planification annuelle jusqu'à la période choisie. Épreuves conçues selon l'APC — à valider par le conseiller pédagogique.</div>
   <table><tr><th>Épreuve</th><th>Durée</th><th>Barème</th><th>Documents</th></tr>${E.jeux[per].map(d => `<tr><td>${esc(d.discipline)}<div class="petit">${esc(d.source || '')}</div></td><td>${esc(d.duree)}</td><td>/${esc(d.bareme)}</td>
   <td>${['sujet', 'corrige', 'grille'].map(m => `<a class="btn sec" href="#/c/${i}/epreuve/${per}/${d.code}/${m}">${{ sujet: 'Sujet', corrige: 'Corrigé', grille: 'Grille' }[m]}</a>`).join(' ')}</td></tr>`).join('')}</table>`;
  $('#pf').p.onchange = () => location.hash = `#/c/${i}/eval?p=${$('#pf').p.value}`;
}
async function epreuve(i, per, code, mode) {
  const c = profil().classes[i], p = profil(), E = await charger(`data/eval/${c.cours}.json`), d = (E.jeux[per] || []).find(x => x.code === code); if (!d || !['sujet', 'corrige', 'grille'].includes(mode)) return introuvable();
  const q = (d.consignes || []).map(it => `<div style="margin-top:6px"><b>${txt(it.titre || '')}</b>${(it.questions || []).map(x => `<div>${txt(x.q)}${x.pts ? ` <i>(${x.pts} pt)</i>` : ''}</div>${mode === 'corrige' && x.r ? `<div style="color:#1A5C38">→ ${txt(x.r)}</div>` : mode === 'sujet' ? `<div style="border-bottom:1px dotted #999;height:16px"></div>` : ''}`).join('')}</div>`).join('');
  const gr = (d.grille || []).map(g => `<tr><td>${txt(g.critere)}</td><td>${(g.indicateurs || []).map(x => '☐ ' + txt(x)).join('<br>')}</td><td>${esc(g.points ?? '')}</td></tr>`).join('');
  $('#app').innerHTML = `<div class="barre noprint"><a class="btn sec" href="#/c/${i}/eval?p=${per}">← Évaluations</a>${imprimer()}</div>
   <div class="feuille libre" style="font-size:13px"><div style="text-align:center"><b>RÉPUBLIQUE DU BÉNIN</b><br>${esc([p.circ, c.ecole || p.ecole].filter(Boolean).join(' · '))}</div>
   <h2 class="t">${esc(d.type_lib.toUpperCase())} — ${esc(d.periode_lib)}</h2><div style="text-align:center"><b>${esc(d.discipline)} · ${esc(d.cours)}</b></div>
   ${mode === 'corrige' ? '<div style="text-align:center;color:#B91C1C"><b>CORRIGÉ TYPE — RÉSERVÉ À L\'ENSEIGNANT</b></div>' : ''}
   <table style="margin-top:6px"><tr><td>Classe : ${esc(c.nom)}</td><td>Durée : ${esc(d.duree)}</td><td>Barème : /${esc(d.bareme)}</td><td>Date : …/…/……</td></tr><tr><td colspan="3">Nom et prénoms :</td><td>Note : …… /${esc(d.bareme)}</td></tr></table>
   ${d.contexte ? `<p><b>Contexte :</b> ${txt(d.contexte)}</p>` : ''}${d.support_titre || d.support ? `<p><b>${txt(d.support_titre || 'Support')}</b><br><i>${txt(d.support)}</i></p>` : ''}${d.tache ? `<p><b>Tâche :</b> ${txt(d.tache)}</p>` : ''}
   ${mode !== 'grille' ? q : ''}${mode !== 'sujet' ? `${d.corrige_note ? `<p><b>Note au correcteur :</b> ${txt(d.corrige_note)}</p>` : ''}${gr ? `<h3>GRILLE DE CORRECTION</h3><table><tr><th>Critère</th><th>Indicateurs</th><th>Points</th></tr>${gr}</table>` : ''}` : ''}</div>`;
  filigrane();
}

/* ----------------------------------------------------------------- calcul */
async function calcul(i, params) {
  const c = profil().classes[i], K = await charger('data/calcul.json');
  const cahier = K.cahiers[c.cours], mental = K.mental[c.cours], mode = params.get('v') === 'mental' && mental ? 'mental' : 'cahier', ens = params.get('e') !== '0';
  if (!cahier) { $('#app').innerHTML = `<h1>Calcul — ${esc(c.nom)}</h1>${classeNav(i, 'calcul')}<div class="carte">Les cahiers de calcul couvrent le CE1 au CM2 (calcul mental : CE2 au CM2).</div>`; return; }
  const base = `#/c/${i}/calcul?v=${mode}`, per = Number(params.get('p')) || 0;
  const rep = a => ens ? `<span class="ens"> = ${esc(a)}</span>` : ' = ______';
  let corps = '';
  if (mode === 'cahier') {
    let k = 0; const ligne = (q, a, ex) => `<div style="margin:5px 0">${txt(q)}${ens ? '' : '  ______________________'}${ens ? `<div class="ens" style="margin-left:14px">Corrigé : ${txt(a)}${ex ? ' — Barème : ' + txt(ex) : ''}</div>` : ''}</div>`;
    corps = `<div class="carte"><h2>Cahier de calcul — ${c.cours}${ens ? ' (enseignant)' : ' (élève)'}</h2><p>${ens ? 'Corrigés calculés.' : 'Nom et prénoms : ______________________   Date : ____________'}</p></div>` +
      cahier.chapitres.map((ch, j) => `<div class="carte"><h3>${j + 1}. ${esc(ch.titre)}</h3><p style="background:#eef6fb;padding:6px 8px;border-radius:6px"><b>Retiens :</b> ${txt(ch.regle)}</p>${ch.items.map(([q, a]) => { k++; return ligne(k + '. ' + q, a); }).join('')}</div>`).join('') +
      `<div class="carte"><h3>Évaluation (20 points)</h3><p>${ens ? 'Chaque question est notée sur 5 points.' : 'Durée : 45 minutes. Chaque question est notée sur 5 points.'}</p>${cahier.evaluation.map(([q, a, b], j) => ligne((j + 1) + '. ' + q + ' (5 pts)', a, b)).join('')}</div>`;
  } else {
    corps = mental.map((f, n) => ({ f, n })).filter(({ f }) => !per || f.periode === per).map(({ f, n }) => `<div class="carte"><h3>Période ${f.periode} · Fiche ${n + 1} — ${esc(f.titre)}</h3>
     <p><b>Durée :</b> 10 minutes. <b>Je retiens :</b> ${txt(f.regle)} <i>(exemple : ${txt(f.exemple)})</i></p><p><b>Récitation :</b> table de ${f.table} (dans l'ordre, puis dans le désordre).</p>
     <b>Brûle-pourpoint</b><div style="display:flex;flex-wrap:wrap;gap:4px 22px;margin:6px 0">${f.brule.map(([q, a], j) => `<span>${j + 1}) ${txt(q)}${rep(a)}</span>`).join('')}</div>
     <b>Cadran opératoire</b><div style="display:flex;flex-wrap:wrap;gap:4px 22px;margin:6px 0">${f.cadran.map(([q, a], j) => `<span>${String.fromCharCode(97 + j)}) ${txt(q)}${rep(a)}</span>`).join('')}</div>
     <b>Problèmes oraux</b>${f.problemes.map(([q, a], j) => `<div style="margin:4px 0">${j + 1}. ${txt(q)}${ens ? `<div class="ens" style="margin-left:14px">Réponse : ${txt(a)}</div>` : '<div style="margin-left:14px">Réponse : ______________</div>'}</div>`).join('')}</div>`).join('');
  }
  $('#app').innerHTML = `<h1>Calcul — ${esc(c.nom)}</h1>${classeNav(i, 'calcul')}<div class="barre noprint">
   <a class="btn ${mode === 'cahier' ? '' : 'sec'}" href="#/c/${i}/calcul?v=cahier&e=${ens ? 1 : 0}">Cahier de calcul ${c.cours}</a>
   ${mental ? `<a class="btn ${mode === 'mental' ? '' : 'sec'}" href="#/c/${i}/calcul?v=mental&e=${ens ? 1 : 0}">Calcul mental ${c.cours}</a>` : ''}
   <a class="btn ${ens ? 'sec' : ''}" href="${base}&e=0">${mode === 'mental' ? 'Fiches de l\'élève' : 'Cahier de l\'élève'}</a><a class="btn ${ens ? '' : 'sec'}" href="${base}&e=1">${mode === 'mental' ? 'Cahier du maître (réponses)' : 'Cahier de l\'enseignant (corrigés)'}</a>
   ${mode === 'mental' ? [0, 1, 2, 3].map(p => `<a class="btn ${per === p ? '' : 'sec'}" href="${base}&e=${ens ? 1 : 0}&p=${p}">${p ? 'Période ' + p : 'Toutes'}</a>`).join('') : ''}${dl()}${imprimer()}</div>
   <div class="calc-print">${corps}</div>`;
  lierDl((mode === 'mental' ? 'Calcul mental ' : 'Cahier de calcul ') + c.cours + (ens ? ' enseignant' : ' eleve'), () => document.querySelector('.calc-print').innerHTML);
  filigrane();
}

/* ----------------------------------------------------------------- dictées et conjugaison (CE1 à CM2) */
const fond = 'rgba(128,160,190,.18)', vert = '#1a7f46';
const exos = (L, ens) => L.map((e, j) => `<div style="margin:8px 0"><b>Exercice ${j + 1}.</b> ${esc(e.consigne)}${e.items.map(([q, a]) => `<div style="margin:3px 0 3px 12px">${esc(q)}${ens ? `<div style="color:${vert};font-style:italic;margin-left:12px">→ ${esc(a)}</div>` : ''}</div>`).join('')}</div>`).join('');
const choixBarre = (base, n, total, ens, extra = '') => `<div class="barre noprint"><a class="btn ${ens ? 'sec' : ''}" href="${base}&e=0">Cahier de l'élève</a><a class="btn ${ens ? '' : 'sec'}" href="${base}&e=1">Cahier de l'enseignant (corrigés)</a>${dl()}${imprimer()}${extra}</div>`;
const carteDict = (d, ens) => `<div class="carte"><h2>Dictée n°${d.rang} — ${esc(d.titre)}</h2>${d.notions.map(no => `<p><b>Notion : ${esc(no.titre)}</b> (${esc(no.type)})</p><p style="background:${fond};padding:6px 8px;border-radius:6px"><b>Je retiens :</b> ${esc(no.regle)}</p>`).join('')}
   ${exos(d.exercices, ens)}<p><b>Mots à apprendre :</b> ${d.mots.map(esc).join(' - ')}</p>
   ${ens ? `<b>Texte de la dictée (${d.nb_mots} mots) :</b><p style="background:rgba(255,200,60,.18);padding:8px;border-radius:6px;font-size:1.05em">${esc(d.texte)}</p>` : `<b>Ma dictée :</b>${'<div style="border-bottom:1px solid #999;height:24px"></div>'.repeat(6)}`}
   <p class="petit">Barème : une faute d'orthographe = 1 point en moins ; une faute sur un mot à apprendre ou sur la notion étudiée = 2 points en moins (sur 20).</p></div>`;
async function dictees(i, params) {
  const c = profil().classes[i], K = await charger('data/dictees.json'), L = K[c.cours];
  if (!L) { $('#app').innerHTML = `<h1>Dictées — ${esc(c.nom)}</h1>${classeNav(i, 'dictees')}<div class="carte">Les cahiers de dictées couvrent le CE1 au CM2.</div>`; return; }
  const n = Math.min(Math.max(Number(params.get('n')) || 0, 0), L.length - 1), ens = params.get('e') !== '0', d = L[n], base = `#/c/${i}/dictees?n=${n}`;
  $('#app').innerHTML = `<h1>Dictées — ${esc(c.nom)} (${c.cours})</h1>${classeNav(i, 'dictees')}${choixBarre(base, n, L.length, ens)}
   <div class="barre noprint"><select id="sd">${L.map((x, k) => `<option value="${k}" ${k === n ? 'selected' : ''}>${k + 1}. ${esc(x.titre)}</option>`).join('')}</select>
   <a class="btn sec" href="#/c/${i}/dictees?n=${(n + L.length - 1) % L.length}&e=${ens ? 1 : 0}">←</a><a class="btn sec" href="#/c/${i}/dictees?n=${(n + 1) % L.length}&e=${ens ? 1 : 0}">→</a></div>
   ${carteDict(d, ens)}`;
  lierDl('Cahier de dictées ' + c.cours + (ens ? ' enseignant' : ' eleve'), () => `<h2>Cahier de dictées — ${c.cours}${ens ? ' (enseignant)' : ' (élève)'}</h2>${ens ? '' : '<p>Nom et prénoms : ______________________   Date : ____________</p>'}` + L.map(x => carteDict(x, ens)).join(''));
  $('#sd').onchange = () => location.hash = `#/c/${i}/dictees?n=${$('#sd').value}&e=${ens ? 1 : 0}`; filigrane();
}
const carteEvalC = (K, cours, ens) => `<div class="carte"><h2>Évaluation (20 points)</h2><p>Durée : 45 minutes. Chaque question est notée sur 5 points.</p>${K.evaluation[cours].map(([q, a, p], k) => `<div style="margin:6px 0"><b>${k + 1}.</b> ${esc(q)} (${p} pts)${ens ? `<div style="color:${vert};font-style:italic;margin-left:12px">Corrigé : ${esc(a)}</div>` : ''}</div>`).join('')}</div>`;
const carteLecon = (l, n, ens) => `<div class="carte"><h2>Leçon ${n + 1} — ${esc(l.titre)}</h2><p style="background:${fond};padding:6px 8px;border-radius:6px"><b>Je retiens :</b> ${esc(l.regle)}</p>
  <div style="display:flex;gap:14px;flex-wrap:wrap">${l.tableaux.map(t => `<table style="width:auto"><tr><th>${esc(t.inf)} (${esc(t.temps)})</th></tr>${t.lignes.map(x => `<tr><td>${esc(x)}</td></tr>`).join('')}</table>`).join('')}</div>${exos(l.exercices, ens)}</div>`;
const carteRefC = (K, cours) => `<div class="carte"><h2>Tableaux de référence : les groupes, les formes personnelles et impersonnelles</h2>${(K.references[cours] || []).map(t => `<div style="margin:10px 0;overflow-x:auto"><b>${esc(t.titre)}</b><p style="background:${fond};padding:6px 8px;border-radius:6px">${esc(t.note)}</p><table style="width:auto"><tr>${t.entetes.map(x => `<th>${esc(x)}</th>`).join('')}</tr>${t.lignes.map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table></div>`).join('')}</div>`;
async function conjugaison(i, params) {
  const c = profil().classes[i], K = await charger('data/conjugaison.json'), L = K.lecons[c.cours];
  if (!L) { $('#app').innerHTML = `<h1>Conjugaison — ${esc(c.nom)}</h1>${classeNav(i, 'conjugaison')}<div class="carte">Les livrets de conjugaison couvrent le CE1 au CM2.</div>`; return; }
  const n = Math.min(Math.max(Number(params.get('n')) || 0, 0), L.length + 1), ens = params.get('e') !== '0', ev = n === L.length, ref = n === L.length + 1, base = `#/c/${i}/conjugaison?n=${n}`;
  const corps = ev ? carteEvalC(K, c.cours, ens) : ref ? carteRefC(K, c.cours) : carteLecon(L[n], n, ens);
  $('#app').innerHTML = `<h1>Conjugaison — ${esc(c.nom)} (${c.cours})</h1>${classeNav(i, 'conjugaison')}${choixBarre(base, n, L.length, ens)}
   <div class="barre noprint"><select id="sc">${L.map((x, k) => `<option value="${k}" ${k === n ? 'selected' : ''}>${k + 1}. ${esc(x.titre)}</option>`).join('')}<option value="${L.length}" ${ev ? 'selected' : ''}>Évaluation (20 points)</option><option value="${L.length + 1}" ${ref ? 'selected' : ''}>Tableaux de référence (groupes, formes)</option></select>
   <a class="btn sec" href="#/c/${i}/conjugaison?n=${(n + L.length + 1) % (L.length + 2)}&e=${ens ? 1 : 0}">←</a><a class="btn sec" href="#/c/${i}/conjugaison?n=${(n + 1) % (L.length + 2)}&e=${ens ? 1 : 0}">→</a></div>${corps}`;
  $('#sc').onchange = () => location.hash = `#/c/${i}/conjugaison?n=${$('#sc').value}&e=${ens ? 1 : 0}`;
  lierDl('Livret de conjugaison ' + c.cours + (ens ? ' enseignant' : ' eleve'), () => `<h2>Livret de conjugaison — ${c.cours}${ens ? ' (enseignant)' : ' (élève)'}</h2>${ens ? '' : '<p>Nom et prénoms : ______________________   Date : ____________</p>'}` + carteRefC(K, c.cours) + L.map((l, k) => carteLecon(l, k, ens)).join('') + carteEvalC(K, c.cours, ens));
  filigrane();
}

/* ----------------------------------------------------------------- routeur */
function introuvable() { $('#app').innerHTML = '<h1>Page introuvable</h1><div class="carte"><a href="#/">Retour à l\'accueil</a></div>'; }
/* ----------------------------------------------------------------- point d'exécution des programmes (v2.6) */
const PEX_MATS = [['francais', 'Français (leçons)'], ['dictee', 'Dictée'], ['maths', 'Mathématiques'], ['es', 'Éducation sociale'], ['est', 'Éducation scientifique et technologique'], ['eps', 'Éducation physique et sportive'], ['ea', 'Éducation artistique']];
async function pexec(i, params) {
  const c = profil().classes[i], P = await charger('data/pexec.json'), D = P[c.cours];
  if (!D) { $('#app').innerHTML = `<h1>Point d'exécution — ${esc(c.nom)}</h1>${classeNav(i, 'pexec')}<div class="carte">Le point d'exécution couvre le CI au CM2.</div>`; return; }
  const MS = META.mois, ma = new Date().getMonth(), defM = ma >= 8 ? ma - 8 : ma <= 5 ? ma + 4 : 9;
  const m = Math.min(Math.max(params.get('m') === null ? defM : Number(params.get('m')) || 0, 0), MS.length - 1);
  const cle = `pex.${i}.${m}`, S = LS.lire(cle, { prevu: {}, exec: {}, obs: {}, bi: {}, comp: {}, seuil: {}, txt: {} });
  const mats = PEX_MATS.filter(([k]) => D[k]);
  const pv = k => (S.prevu[k] !== undefined && S.prevu[k] !== '' ? Number(S.prevu[k]) : D[k][m]);
  const ex = k => (S.exec[k] === undefined || S.exec[k] === '' ? null : Number(S.exec[k]));
  const reste = k => (ex(k) === null ? '' : Math.max(pv(k) - ex(k), 0));
  const taux = k => (ex(k) === null || !pv(k) ? '' : Math.round(ex(k) * 100 / pv(k)) + ' %');
  const insc = Number(c.effectif) || '';
  const bi = S.bi || {}, ligneBilan = (k, l) => { const a = Number((S.comp || {})[k]) || 0, b = Number((S.seuil || {})[k]) || 0; return [l, a, b, a ? Math.round(b * 100 / a) + ' %' : '']; };
  const dic = c.cours !== 'CI' && c.cours !== 'CP' ? ((await charger('data/dictees.json'))[c.cours] || []) : [];
  const nd = D.dictee ? D.dictee[m] : 0, listeDic = dic.slice(0, nd).map(d => `n°${d.rang} ${d.titre}`).join(' ; ');
  const entete = `<b>École :</b> ${esc(profil().ecole)} &nbsp; <b>Circonscription :</b> ${esc(profil().circ)} &nbsp; <b>Classe :</b> ${esc(c.nom)} (${c.cours}) &nbsp; <b>Effectif :</b> ${esc(c.effectif)} &nbsp; <b>Enseignant(e) :</b> ${esc(profil().nom)}`;
  const exportHtml = () => {
    const th = 'border:1px solid #444;padding:4px 6px;background:#e8eef5;text-align:center', td = 'border:1px solid #444;padding:4px 6px;text-align:center';
    return `<h2 style="text-align:center">POINT D'EXÉCUTION DES PROGRAMMES ET BILAN DES ÉVALUATIONS</h2><p style="text-align:center"><b>Arrêté à fin ${esc(MS[m])} — Année scolaire ${esc(META.annee)}</b></p><p>${entete}</p>
    <table style="border-collapse:collapse;width:100%"><tr><th style="${th}">Discipline</th><th style="${th}">Prévu (cumulé)</th><th style="${th}">Exécuté</th><th style="${th}">Reste</th><th style="${th}">Taux d'exécution</th><th style="${th}">Observations</th></tr>
    ${mats.map(([k, l]) => `<tr><td style="${td};text-align:left">${l}</td><td style="${td}">${pv(k)}</td><td style="${td}">${ex(k) === null ? '' : ex(k)}</td><td style="${td}">${reste(k)}</td><td style="${td}">${taux(k)}</td><td style="${td};text-align:left">${esc((S.obs || {})[k] || '')}</td></tr>`).join('')}</table>
    ${listeDic ? `<p style="font-size:.9em"><b>Dictées prévues à ce stade (${nd}) :</b> ${esc(listeDic)}</p>` : ''}
    <h3>Bilan des évaluations</h3><p>Inscrits : G ${esc(bi.g || '')} — F ${esc(bi.f || '')} — T ${esc(insc || bi.t || '')} &nbsp; Seuil de réussite : ${esc(bi.s || '10/20')}</p>
    <table style="border-collapse:collapse;width:100%"><tr><th style="${th}">Discipline</th><th style="${th}">Composés</th><th style="${th}">Ont atteint le seuil</th><th style="${th}">% de réussite</th></tr>
    ${mats.map(([k, l]) => ligneBilan(k, l)).map(r => `<tr><td style="${td};text-align:left">${r[0]}</td><td style="${td}">${r[1] || ''}</td><td style="${td}">${r[2] || ''}</td><td style="${td}">${r[3]}</td></tr>`).join('')}</table>
    ${[['pp', 'Points perfectibles'], ['re', 'Réactions de l\'enseignant(e)'], ['rm', 'Remédiations prévues']].map(([k, l]) => `<p><b>${l} :</b><br>${esc((S.txt || {})[k] || '').replace(/\n/g, '<br>') || '................................................................'}</p>`).join('')}
    <table style="width:100%;margin-top:24px"><tr><td style="text-align:center">L'enseignant(e)</td><td style="text-align:center">Le Directeur / La Directrice</td><td style="text-align:center">Le Conseiller pédagogique</td></tr></table>`;
  };
  $('#app').innerHTML = `<h1>Point d'exécution — ${esc(c.nom)} (${c.cours})</h1>${classeNav(i, 'pexec')}
   <div class="barre noprint">Arrêté à fin : <select id="pxm">${MS.map((n, j) => `<option value="${j}" ${j === m ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>${dl()}${imprimer()}<button class="btn sec" id="pxr">Remettre le prévu automatique</button></div>
   <p class="petit noprint">Le <b>prévu</b> est rempli automatiquement d'après la progression annuelle (cumul jusqu'à la fin du mois choisi) ; vous pouvez le modifier pour l'adapter à votre niveau. Renseignez l'<b>exécuté</b> : le reste et le taux se calculent seuls. Tout est enregistré sur cet appareil.</p>
   <div class="carte"><p>${entete}</p><table><tr><th>Discipline</th><th>Prévu</th><th>Exécuté</th><th>Reste</th><th>Taux</th><th>Observations</th></tr>
   ${mats.map(([k, l]) => `<tr data-k="${k}"><td>${l}</td><td><input type="number" min="0" class="pxp" size="4" style="width:5rem" value="${pv(k)}"></td><td><input type="number" min="0" class="pxe" style="width:5rem" value="${ex(k) === null ? '' : ex(k)}"></td><td class="pxr">${reste(k)}</td><td class="pxt">${taux(k)}</td><td><input class="pxo" style="width:100%" value="${esc((S.obs || {})[k] || '')}"></td></tr>`).join('')}</table>
   ${listeDic ? `<p class="petit"><b>Dictées prévues à ce stade (${nd}) :</b> ${esc(listeDic)}</p>` : ''}</div>
   <div class="carte"><h2>Bilan des évaluations</h2><p>Inscrits : G <input id="pbg" style="width:4rem" value="${esc(bi.g || '')}"> F <input id="pbf" style="width:4rem" value="${esc(bi.f || '')}"> T <b>${esc(insc)}</b> &nbsp; Seuil de réussite : <input id="pbs" style="width:5rem" value="${esc(bi.s || '10/20')}"></p>
   <table><tr><th>Discipline</th><th>Composés</th><th>Ont atteint le seuil</th><th>% de réussite</th></tr>
   ${mats.map(([k, l]) => `<tr data-k="${k}"><td>${l}</td><td><input type="number" min="0" class="pbc" style="width:5rem" value="${(S.comp || {})[k] || ''}"></td><td><input type="number" min="0" class="pbs" style="width:5rem" value="${(S.seuil || {})[k] || ''}"></td><td class="pbt">${ligneBilan(k, l)[3]}</td></tr>`).join('')}</table>
   ${[['pp', 'Points perfectibles'], ['re', 'Réactions de l\'enseignant(e)'], ['rm', 'Remédiations prévues']].map(([k, l]) => `<p><b>${l}</b><textarea class="pxx" data-t="${k}" rows="3">${esc((S.txt || {})[k] || '')}</textarea></p>`).join('')}</div>`;
  const sauve = () => LS.ecrire(cle, S), maj = tr => { const k = tr.dataset.k; if (tr.querySelector('.pxr')) { tr.querySelector('.pxr').textContent = reste(k); tr.querySelector('.pxt').textContent = taux(k); } if (tr.querySelector('.pbt')) tr.querySelector('.pbt').textContent = ligneBilan(k, '')[3]; };
  document.querySelectorAll('tr[data-k]').forEach(tr => {
    const k = tr.dataset.k;
    tr.querySelectorAll('input').forEach(inp => inp.oninput = () => {
      if (inp.classList.contains('pxp')) S.prevu[k] = inp.value; else if (inp.classList.contains('pxe')) S.exec[k] = inp.value; else if (inp.classList.contains('pxo')) S.obs[k] = inp.value; else if (inp.classList.contains('pbc')) S.comp[k] = inp.value; else if (inp.classList.contains('pbs')) S.seuil[k] = inp.value;
      sauve(); document.querySelectorAll(`tr[data-k="${k}"]`).forEach(maj);
    });
  });
  document.querySelectorAll('.pxx').forEach(t => t.oninput = () => { S.txt[t.dataset.t] = t.value; sauve(); });
  [['pbg', 'g'], ['pbf', 'f'], ['pbs', 's']].forEach(([id, k]) => $('#' + id).oninput = e => { S.bi = S.bi || {}; S.bi[k] = e.target.value; sauve(); });
  $('#pxm').onchange = () => location.hash = `#/c/${i}/pexec?m=${$('#pxm').value}`;
  $('#pxr').onclick = () => { S.prevu = {}; sauve(); route(); };
  lierDl(`Point d'exécution ${c.nom} fin ${MS[m]}`, exportHtml);
  filigrane();
}

/* ----------------------------------------------------------------- planning mensuel (calendrier scolaire + planification annuelle) */
async function planmois(i, params) {
  const c = profil().classes[i];
  if (c.cours === 'MAT') { $('#app').innerHTML = `<h1>Planning mensuel</h1>${classeNav(i, 'planmois')}<div class="carte">La planification officielle couvre le CI au CM2.</div>`; return; }
  const [P, D, K] = await Promise.all([charger(`data/prog/${c.cours}.json`), charger(`data/semaine/${c.cours}.json`), charger('data/calendrier.json')]);
  const MS = META.mois, NUM = [9, 10, 11, 12, 1, 2, 3, 4, 5, 6], ma = new Date().getMonth(), defM = ma >= 8 ? ma - 8 : ma <= 5 ? ma + 4 : 9;
  const m = Math.min(Math.max(params.get('m') === null ? defM : Number(params.get('m')) || 0, 0), MS.length - 1);
  const [a1, a2] = String(META.annee).split('-').map(Number), mn = NUM[m], an = mn >= 9 ? a1 : a2, pref = an + '-' + String(mn).padStart(2, '0');
  const ligne = P.find(l => l.mois === MS[m]), cle = `pm.${i}.${m}`, S = LS.lire(cle, { txt: {} });
  const gr = K.grilles.find(g => g[0] === an && g[1] === mn), cases = gr ? gr[2].flat().filter(Boolean) : [];
  const nbClasse = cases.filter(x => x.type === 'classe').length;
  // semaines du mois (lundis de data/semaine) ; jours hors classe avec leur motif
  const sem = Object.keys(D.semaines).sort().map(k => ({ k, S: D.semaines[k] })).filter(x => x.S.jours.some(j => j.date.startsWith(pref)));
  const motifs = []; sem.forEach(x => x.S.jours.forEach(j => { if (j.date.startsWith(pref) && !j.classe && j.evts.length) motifs.push(`${jourLib(j.date)} : ${j.evts.join(', ')}`); }));
  const cols = META.plan_cols, texte = k => (S.txt[k] !== undefined && S.txt[k] !== '' ? S.txt[k] : (ligne && ligne.matieres[k] ? ligne.matieres[k].texte : ''));
  const f = fait(), fs = ligne ? Object.fromEntries(cols.map(k => [k, ligne.matieres[k] ? ligne.matieres[k].fiches || [] : []])) : {};
  const semHtml = x => {
    const jc = x.S.jours.filter(j => j.date.startsWith(pref) && j.classe).length, tot = x.S.jours.filter(j => j.date.startsWith(pref)).length;
    const l = Object.entries(x.S.sugg).map(([mat, L]) => `<li><b>${esc(META.lib_mat[mat] || mat)}</b> : ${L.slice(0, 6).map(y => `<a class="${f[y.id] ? 'fait' : ''}" href="#/c/${i}/fiche/${y.id}">${esc(y.titre)}</a>`).join(' · ')}${L.length > 6 ? ` … (${L.length})` : ''}</li>`).join('');
    return `<div class="carte"><b><a href="#/c/${i}?s=${x.k}">Semaine du ${fmt(x.k)}</a></b> <span class="petit">· ${jc} jour(s) de classe sur ${tot}${x.S.trimestre ? ' · ' + esc(x.S.trimestre) : ''}</span>${jc ? (l ? `<ul>${l}</ul>` : '<div class="petit">Période de révision, d’intégration ou d’évaluation : pas de nouvelle fiche prévue.</div>') : '<div class="petit">Aucune classe cette semaine (congé, vacances ou jour férié).</div>'}</div>`;
  };
  const exportHtml = () => `<h1>Planning mensuel — ${esc(c.nom)} — ${MS[m]} ${an}</h1><p>${esc(profil().nom)} · ${esc(c.ecole || profil().ecole)} · ${esc(profil().circ)} · année ${esc(META.annee)}</p>
   <p><b>${nbClasse} jour(s) de classe</b> d'après le calendrier scolaire.${motifs.length ? ' Hors classe : ' + esc(motifs.join(' ; ')) + '.' : ''}</p>
   <table border="1" cellpadding="4"><tr><th>Matière (planification annuelle)</th><th>Contenu du mois</th></tr>${cols.filter(k => texte(k)).map(k => `<tr><td><b>${esc(META.lib_mat[k] || k)}</b></td><td>${txt(texte(k))}</td></tr>`).join('')}</table>
   ${sem.map(x => { const jc = x.S.jours.filter(j => j.date.startsWith(pref) && j.classe).length; return `<h3>Semaine du ${fmt(x.k)} — ${jc} jour(s) de classe</h3>` + (jc ? `<ul>${Object.entries(x.S.sugg).map(([mat, L]) => `<li><b>${esc(META.lib_mat[mat] || mat)}</b> : ${L.slice(0, 6).map(y => esc(y.titre)).join(' ; ')}</li>`).join('')}</ul>` : '<p>Aucune classe.</p>'); }).join('')}`;
  $('#app').innerHTML = `<h1>Planning mensuel — ${esc(c.nom)}</h1>${classeNav(i, 'planmois')}
   <div class="barre noprint"><select id="pmm">${MS.map((x, k) => `<option value="${k}" ${k === m ? 'selected' : ''}>${x} ${NUM[k] >= 9 ? a1 : a2}</option>`).join('')}</select>${imprimer()}${dl()}<button class="btn sec" id="pmr">Rétablir la planification officielle</button></div>
   <div class="carte"><b>${MS[m]} ${an}</b> · ${nbClasse} jour(s) de classe d’après le calendrier scolaire · ${sem.length} semaine(s)${motifs.length ? `<div class="petit">Hors classe : ${motifs.map(esc).join(' ; ')}</div>` : ''}</div>
   <p class="petit noprint">Le contenu du mois vient de la planification annuelle officielle ; adaptez-le à votre progression (modifications enregistrées sur cet appareil). Les semaines suivent le calendrier : jours fériés, congés et vacances sont exclus.</p>
   <table><tr><th style="width:22%">Matière (planification annuelle)</th><th>Contenu du mois</th></tr>${cols.map(k => `<tr><td class="c0">${esc(META.lib_mat[k] || k)}</td><td><textarea class="pmx noprint" data-k="${k}" rows="3">${esc(texte(k))}</textarea><div class="seulprint">${txt(texte(k))}</div>${(fs[k] || []).length ? `<div class="petit">${fs[k].length} fiche(s) liée(s) dans l’onglet Fiches</div>` : ''}</td></tr>`).join('')}</table>
   <h2>Semaine par semaine</h2>${sem.map(semHtml).join('') || '<div class="carte">Aucune semaine de classe ce mois-ci.</div>'}`;
  document.querySelectorAll('.pmx').forEach(t => t.oninput = () => { S.txt[t.dataset.k] = t.value; LS.ecrire(cle, S); });
  $('#pmm').onchange = () => location.hash = `#/c/${i}/planmois?m=${$('#pmm').value}`;
  $('#pmr').onclick = () => { LS.ecrire(cle, { txt: {} }); route(); };
  lierDl(`Planning mensuel ${c.nom} ${MS[m]}`, exportHtml); filigrane();
}

/* ----------------------------------------------------------------- mes documents : sauvegarde, export et import */
const cleSauvegarde = k => /^pf\.[A-Za-z0-9._-]{1,60}$/.test(k);
function documents(msg) {
  const cles = Object.keys(localStorage).filter(cleSauvegarde).sort(), p = profil(), f = fait();
  const nb = pre => cles.filter(k => k.startsWith('pf.' + pre)).length;
  $('#app').innerHTML = `<h1>Mes documents : sauvegarde, export et import</h1>
   ${msg ? `<div class="flash ${msg[0]}">${esc(msg[1])}</div>` : ''}
   <div class="carte"><h2>Contenu de cet appareil</h2><p>${p.classes.length} classe(s) · ${Object.keys(f).length} séance(s) réalisée(s) · ${nb('pex.')} point(s) d’exécution · ${nb('pm.')} planning(s) mensuel(s) modifié(s).</p>
    <p class="petit">Tout est enregistré sur cet appareil. Exportez régulièrement un fichier de sauvegarde, ou utilisez-le pour passer vos documents sur un autre téléphone ou ordinateur.</p>
    <div class="barre"><button class="btn" id="dex">Exporter mes documents (fichier .pedafiche)</button><button class="btn sec" id="djo">Journal des séances réalisées (PDF / Word)</button></div></div>
   <div class="carte"><h2>Importer un fichier</h2><div class="barre"><input type="file" id="dfi" accept=".pedafiche,.json,application/json">
    <select id="dmo"><option value="fusion">Fusionner avec ce que j’ai déjà</option><option value="remplace">Remplacer tout (les données actuelles sont écrasées)</option></select><button class="btn" id="dim">Importer</button></div>
    <p class="petit">Fusion : les séances réalisées des deux appareils sont réunies ; votre profil actuel est conservé s’il existe.</p></div>`;
  $('#dex').onclick = () => {
    const d = {}; cles.forEach(k => { try { d[k] = JSON.parse(localStorage.getItem(k)); } catch { } });
    const blob = new Blob([JSON.stringify({ format: 'pedafiche-sauvegarde-1', annee: META.annee, cree: iso(new Date()), donnees: d })], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `pedafiche-${iso(new Date())}.pedafiche`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  };
  $('#dim').onclick = async () => {
    const fi = $('#dfi').files[0]; if (!fi) return documents(['erreur', 'Choisissez d’abord un fichier .pedafiche.']);
    if (fi.size > 4000000) return documents(['erreur', 'Fichier trop volumineux.']);
    let o; try { o = JSON.parse(await fi.text()); } catch { return documents(['erreur', 'Ce fichier est illisible.']); }
    if (!o || o.format !== 'pedafiche-sauvegarde-1' || !o.donnees || typeof o.donnees !== 'object') return documents(['erreur', 'Ce n’est pas un fichier de sauvegarde PédaFiche.']);
    const ks = Object.keys(o.donnees).filter(cleSauvegarde), remplace = $('#dmo').value === 'remplace';
    if (!ks.length) return documents(['erreur', 'Le fichier ne contient aucune donnée.']);
    if (remplace) cles.forEach(k => localStorage.removeItem(k));
    ks.forEach(k => {
      const nouv = o.donnees[k], ancien = LS.lire(k.slice(3), undefined), obj = x => x && typeof x === 'object' && !Array.isArray(x);
      let v = nouv;
      if (!remplace && ancien !== undefined) { if (k === 'pf.profil') v = (ancien.nom || (ancien.classes || []).length) ? ancien : nouv; else if (obj(ancien) && obj(nouv)) v = { ...ancien, ...nouv }; }
      LS.ecrire(k.slice(3), v);
    });
    documents(['ok', `${ks.length} élément(s) importé(s) (${remplace ? 'remplacement' : 'fusion'}).`]);
  };
  $('#djo').onclick = async () => {
    const lignes = []; for (const [k, c] of p.classes.entries()) { try { const F = await charger(`data/fiches/${c.cours}.json`); F.forEach(x => { if (f[x.id]) lignes.push([f[x.id].date, c.nom, META.lib_mat[x.matiere] || x.matiere, x.titre, f[x.id].obs || '']); }); } catch { } }
    lignes.sort((a, b) => a[0] < b[0] ? -1 : 1);
    telecharger('Journal des séances', `<h1>Journal des séances réalisées</h1><p>${esc(p.nom)} · ${esc(p.ecole)} · ${esc(p.circ)} · ${esc(META.annee)}</p><table border="1" cellpadding="4"><tr><th>Date</th><th>Classe</th><th>Matière</th><th>Fiche</th><th>Observation</th></tr>${lignes.map(l => `<tr><td>${fmt(l[0])}</td><td>${esc(l[1])}</td><td>${esc(l[2])}</td><td>${esc(l[3])}</td><td>${esc(l[4])}</td></tr>`).join('') || '<tr><td colspan="5">Aucune séance réalisée.</td></tr>'}</table>`);
  };
}

async function route() {
  paysage(false); window.scrollTo(0, 0);
  const [chemin, qs] = (location.hash.slice(1) || '/').split('?'), params = new URLSearchParams(qs || ''), seg = chemin.split('/').filter(Boolean);
  const p = profil();
  try {
    if (!seg.length) return accueil();
    if (seg[0] === 'profil') return profilPage(false);
    if (seg[0] === 'secondaire') return await window.PFSec.page($('#app'), seg, params);
    if (seg[0] === 'calendrier') return await calendrier();
    if (seg[0] === 'documents') return documents();
    if (seg[0] === 'c') {
      const i = Number(seg[1]); if (!p.classes[i]) return introuvable();
      const [, , a, b, c2, d] = seg;
      if (!a) return await semaine(i, params);
      if (a === 'classeur') return await classeur(i, params);
      if (a === 'fiches') return await fiches(i, params);
      if (a === 'fiche') return await fiche(i, b);
      if (a === 'resumes') return await resumes(i, params);
      if (a === 'resume') return await resume(i, b, params);
      if (a === 'prog') return await prog(i);
      if (a === 'planmois') return await planmois(i, params);
      if (a === 'edt') return await edtPage(i);
      if (a === 'eval') return await evals(i, params);
      if (a === 'epreuve') return await epreuve(i, b, c2, d);
      if (a === 'calcul') return await calcul(i, params);
      if (a === 'dictees') return await dictees(i, params);
      if (a === 'conjugaison') return await conjugaison(i, params);
      if (a === 'pexec') return await pexec(i, params);
    }
    introuvable();
  } catch (e) { $('#app').innerHTML = `<h1>Erreur de chargement</h1><div class="carte">Les données de cette page ne sont pas disponibles hors ligne pour l'instant. Reconnectez-vous une fois, puis réessayez.<br><span class="petit">${esc(e.message)}</span></div>`; }
}
(async () => {
  META = await charger('data/meta.json'); nav(); filigrane();
  addEventListener('hashchange', route); route();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
})();
