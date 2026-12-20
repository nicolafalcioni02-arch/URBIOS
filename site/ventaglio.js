// Il ventaglio dei colori del programma, da cliccare. I nomi vengono da src/stile/colore.js: se cambiano lì, aggiornali qui.
(function () {
    var COLORI = [
        ['#8ECDF2', 'Azzurro', 'Quello di casa'],
        ['#FF2DAA', 'Fucsia fluo', 'Impossibile non vederti'],
        ['#39FF14', 'Verde acido', 'Si vede anche dalla sala d’attesa'],
        ['#FF6A00', 'Arancio fluo', 'Come un gilet catarifrangente'],
        ['#00F0D0', 'Turchese laser', 'Spiaggia tra una visita e l’altra'],
        ['#8A2BE2', 'Viola elettrico', 'Il pallino dei creativi'],
        ['#2323FF', 'Blu elettrico', 'Serio, ma con la scossa'],
        ['#FF9BD6', 'Chewing gum', 'Morbido e appiccicoso'],
        ['#FF3B4E', 'Rosso fuoco', 'Per chi non ha paura di niente']
    ];
    var css = '.vt{margin-top:40px;background:#fff;border-radius:28px;overflow:hidden;box-shadow:0 20px 50px -28px rgba(70,60,30,.35);text-align:left;color:#111820}'
        + '.vt-stage{position:relative;overflow:hidden;padding:30px 34px;transition:background .25s,color .25s}'
        + '.vt-stage b{display:block;font-size:clamp(28px,4vw,48px);letter-spacing:-.04em;line-height:1.05}.vt-stage span{display:block;margin-top:6px;font-size:17px}'
        + '.vt-stage i{position:absolute;right:-10px;top:-12px;font-size:clamp(70px,11vw,150px);font-weight:800;line-height:1;font-style:normal;letter-spacing:-.05em;opacity:.15;white-space:nowrap;pointer-events:none}'
        + '.vt-chip small{font-size:10px;margin:3px 2px 0;color:#6b7280;text-transform:uppercase}'
        + '.vt-dado{position:absolute;right:28px;bottom:24px;background:#111820;color:#fff;border:0;border-radius:99px;padding:11px 20px;font:inherit;font-size:14px;font-weight:600;cursor:pointer}'
        + '.vt-fan{display:flex;justify-content:center;padding:48px 28px 52px;overflow-x:clip}'
        + '.vt-chip{position:relative;flex:1 1 0;min-width:0;max-width:128px;margin-right:-16px;display:flex;flex-direction:column;text-align:left;background:#fff;border:1px solid rgba(0,0,0,.14);padding:5px 5px 10px;cursor:pointer;font:inherit;color:#111820;transform-origin:50% 120%;transform:translateY(var(--d)) rotate(var(--t));transition:transform .25s cubic-bezier(.2,.9,.3,1.4)}'
        + '.vt-chip:last-child{margin-right:0}.vt-chip span{display:block;height:140px}.vt-chip b{font-size:13px;line-height:1.15;margin:8px 2px 0;min-height:30px}'
        + '.vt-chip:hover,.vt-chip:focus-visible{z-index:20!important;transform:translateY(-24px) rotate(0) scale(1.14)}.vt-chip[aria-pressed=true]{z-index:19!important;transform:translateY(-16px) rotate(0) scale(1.07);border:2px solid #111820}'
        + '@media (max-width:640px){.vt-fan{flex-wrap:wrap;gap:8px;padding:20px 16px}.vt-chip{flex:1 1 28%;margin:0;transform:none}.vt-chip span{height:56px}}';
    function scuro(c) { return parseInt(c.slice(1, 3), 16) * 0.3 + parseInt(c.slice(3, 5), 16) * 0.59 + parseInt(c.slice(5, 7), 16) * 0.11 < 140; }
    document.head.insertAdjacentHTML('beforeend', '<style>' + css + '</style>');
    document.querySelectorAll('[data-ventaglio]').forEach(function (box) {
        var mid = (COLORI.length - 1) / 2;
        box.className += ' vt';
        box.innerHTML = '<div class="vt-stage" aria-live="polite"></div><div class="vt-fan">' + COLORI.map(function (c, i) {
            return '<button type="button" class="vt-chip" style="--t:' + (i - mid) * 4 + 'deg;--d:' + Math.pow(i - mid, 2) * 2 + 'px;z-index:' + (i + 1) + '"><span style="background:' + c[0] + '"></span><b>' + c[1] + '</b><small>' + c[0] + '</small></button>';
        }).join('') + '</div>';
        var stage = box.querySelector('.vt-stage'), chips = box.querySelectorAll('.vt-chip');
        function pick(n, scelto) {
            var c = COLORI[n];
            stage.style.background = c[0];
            stage.style.color = scuro(c[0]) ? '#fff' : '#111820';
            stage.innerHTML = '<i aria-hidden="true">' + c[1] + '</i><b>' + c[1] + '</b><span>' + c[2] + '</span><button type="button" class="vt-dado">Sorprendimi</button>';
            stage.querySelector('.vt-dado').onclick = function () { pick((n + 1 + Math.floor(Math.random() * (COLORI.length - 1))) % COLORI.length, true); };
            chips.forEach(function (b, i) { b.setAttribute('aria-pressed', i === n); });
            if (scelto) box.dispatchEvent(new CustomEvent('colore', { detail: c[0], bubbles: true }));
        }
        chips.forEach(function (b, i) { b.onclick = function () { pick(i, true); }; });
        pick(0);
    });
})();
