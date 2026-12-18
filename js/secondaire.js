/* PedaFiche Benin : epreuves du secondaire (banque par classe, chargee a la demande, liste par pages de 100). */
(function () {
  const BASE = 'data/secondaire/', PAR = 100;
  const CLASSES = [['6e', '6e', 380], ['5e', '5e', 512], ['4e', '4e', 828], ['3e', '3e', 917], ['2nde', '2nde', 535], ['1ere', '1\u00e8re', 646], ['Tle', 'Terminale', 525]];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sa = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const cache = {};
  const charger = nom => cache[nom] || (cache[nom] = fetch(BASE + nom).then(r => { if (!r.ok) throw new Error(nom); return r.json(); }).catch(e => { delete cache[nom]; throw e; }));
  const normFig = s => String(s || '').normalize('NFKC').replace(/\s+/g, ' ');
  function figuresDe(e) {
    return charger('figures.json').then(L => {
      const t = normFig(e.texte), v = [];
      L.forEach(r => { if (r.n === e.niveau && r.f.every(x => t.indexOf(normFig(x)) >= 0)) r.i.forEach(i => v.push('<figure style="margin:8px 12px 8px 0;display:inline-block;max-width:100%"><img src="' + BASE + 'figures/' + encodeURIComponent(i) + '" alt="' + esc(r.l || 'Figure') + '" style="max-width:100%;max-height:340px;background:#fff;border:1px solid #D0D5DD;border-radius:6px"></figure>')); });
      return v.length ? '<div class="carte">' + v.join('') + '</div>' : '';
    }).catch(() => '');
  }

  const qs = o => { const p = Object.keys(o).filter(k => o[k] !== '' && o[k] != null).map(k => k + '=' + encodeURIComponent(o[k])); return p.length ? '?' + p.join('&') : ''; };

  function accueil(app) {
    app.innerHTML = '<h1>\u00c9preuves du secondaire</h1><div class="carte"><p>Banque de devoirs et d\u2019\u00e9preuves de la 6e \u00e0 la Terminale, nettoy\u00e9e (sans noms d\u2019\u00e9tablissements). Choisissez une classe ; les \u00e9preuves se chargent \u00e0 la demande puis restent disponibles hors ligne.</p>'
      + '<table><thead><tr><th>Classe</th><th>\u00c9preuves</th><th></th></tr></thead><tbody>'
      + CLASSES.map(c => '<tr><td>' + esc(c[1]) + '</td><td>' + c[2] + '</td><td><a class="btn" href="#/secondaire/' + c[0] + '">Ouvrir</a></td></tr>').join('')
      + '</tbody></table><p class="petit">\u00c9preuves \u00e0 valider par le conseiller p\u00e9dagogique ou le chef de d\u00e9partement.</p></div>';
  }

  function classe(app, cl, liste, params) {
    const m = params.get('m') || '', q = params.get('q') || '';
    const mats = Array.from(new Set(liste.map(e => e.matiere).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'fr'));
    const nq = sa(q);
    const vv = [];
    liste.forEach((e, i) => { if ((!m || e.matiere === m) && (!nq || sa(e.matiere + ' ' + e.type + ' ' + e.texte).indexOf(nq) >= 0)) vv.push([i, e]); });
    const pages = Math.max(1, Math.ceil(vv.length / PAR));
    const p = Math.min(Math.max((parseInt(params.get('p'), 10) || 1), 1), pages);
    const part = vv.slice((p - 1) * PAR, p * PAR);
    const lien = n => '#/secondaire/' + cl[0] + qs({ m: m, q: q, p: n > 1 ? n : '' });
    const nav = pages > 1 ? '<div class="barre">' + (p > 1 ? '<a class="btn sec" href="' + lien(p - 1) + '">\u2190 Pr\u00e9c\u00e9dent</a>' : '') + '<span class="petit">Page ' + p + ' sur ' + pages + '</span>' + (p < pages ? '<a class="btn sec" href="' + lien(p + 1) + '">Suivant \u2192</a>' : '') + '</div>' : '';
    app.innerHTML = '<h1>\u00c9preuves \u2014 ' + esc(cl[1]) + '</h1><div class="barre"><a class="btn sec" href="#/secondaire">\u2190 Classes</a></div>'
      + '<form id="sf" class="barre"><select name="m"><option value="">Toutes les mati\u00e8res</option>' + mats.map(x => '<option' + (x === m ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select>'
      + '<input name="q" value="' + esc(q) + '" placeholder="Rechercher\u2026" type="search"><button class="btn">Filtrer</button></form>'
      + '<p class="petit">' + vv.length + ' \u00e9preuve(s)</p>' + nav
      + (part.length ? '<table><thead><tr><th>Mati\u00e8re</th><th>Type</th><th>P\u00e9riode</th><th>S\u00e9rie</th><th></th></tr></thead><tbody>'
        + part.map(([i, e]) => '<tr><td>' + esc(e.matiere) + '</td><td>' + esc(e.type) + '</td><td>' + esc(e.periode) + '</td><td>' + esc(e.serie) + '</td><td><a class="btn sec" href="#/secondaire/' + cl[0] + '/' + i + qs({ m: m, q: q, p: p > 1 ? p : '' }) + '">Ouvrir</a></td></tr>').join('') + '</tbody></table>'
        : '<div class="carte">Aucune \u00e9preuve pour ce filtre.</div>') + nav;
    const f = app.querySelector('#sf');
    f.onsubmit = ev => { ev.preventDefault(); location.hash = '#/secondaire/' + cl[0] + qs({ m: f.m.value, q: f.q.value.trim() }); };
  }

  function epreuve(app, cl, liste, i, params) {
    const e = liste[i];
    if (!e) { app.innerHTML = '<h1>\u00c9preuve introuvable</h1><div class="barre"><a class="btn sec" href="#/secondaire/' + cl[0] + '">\u2190 Liste</a></div>'; return; }
    const retour = '#/secondaire/' + cl[0] + qs({ m: params.get('m') || '', q: params.get('q') || '', p: params.get('p') || '' });
    app.innerHTML = '<h1>' + esc(e.matiere) + ' \u2014 ' + esc(cl[1]) + '</h1><div class="barre noprint"><a class="btn sec" href="' + retour + '">\u2190 Liste</a>'
      + '<button class="btn noprint" onclick="window.print()">Imprimer / Enregistrer en PDF</button></div>'
      + '<p class="petit">' + esc([e.type, e.serie ? 's\u00e9rie ' + e.serie : '', e.periode, e.duree].filter(Boolean).join(' \u00b7 ')) + '</p>'
      + '<div class="carte" style="white-space:pre-wrap;line-height:1.5">' + esc(e.texte) + '</div>';
    /* v3011 : figures de l'epreuve (dessinees ou copiees du sujet d'origine) */
    figuresDe(e).then(h => { const z = app.querySelector('.carte'); if (h && z) z.insertAdjacentHTML('beforebegin', h); });
  }

  async function page(app, seg, params) {
    const code = seg[1];
    const cl = CLASSES.find(c => c[0] === code);
    if (!cl) return accueil(app);
    const liste = await charger('banque-' + code + '.json');
    if (seg[2] !== undefined) return epreuve(app, cl, liste, Number(seg[2]), params);
    return classe(app, cl, liste, params);
  }
  window.PFSec = { page: page, accueil: accueil };
})();
