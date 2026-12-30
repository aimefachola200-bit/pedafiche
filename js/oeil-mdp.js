/* Œil du mot de passe : affiche ou masque ce que l'on tape (tout champ « mot de passe » de l'application).   Conception : Maître Aimé FACHOLA */
(function () {
  'use strict';
  function doter(inp) {
    if (inp.dataset.oeil) return; inp.dataset.oeil = '1';
    var p = inp.parentNode; if (!p) return;
    var w = document.createElement('span'); w.style.cssText = 'position:relative;display:inline-block;max-width:100%';
    p.insertBefore(w, inp); w.appendChild(inp); inp.style.paddingRight = '2.4em';
    var b = document.createElement('button'); b.type = 'button'; b.title = 'Afficher le mot de passe'; b.setAttribute('aria-label', 'Afficher le mot de passe'); b.textContent = '\uD83D\uDC41';
    b.style.cssText = 'position:absolute;right:2px;top:50%;transform:translateY(-50%);border:0;background:none;cursor:pointer;font-size:1.1em;line-height:1;padding:4px 6px;opacity:.75';
    b.addEventListener('click', function () {
      var voir = inp.type === 'password'; inp.type = voir ? 'text' : 'password';
      b.title = b.ariaLabel = voir ? 'Masquer le mot de passe' : 'Afficher le mot de passe'; b.style.opacity = voir ? '1' : '.75'; b.style.textDecoration = voir ? 'line-through' : 'none';
    });
    w.appendChild(b);
  }
  function balayer(r) { (r || document).querySelectorAll('input[type="password"]').forEach(doter); }
  function init() { balayer(); new MutationObserver(function () { balayer(); }).observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
