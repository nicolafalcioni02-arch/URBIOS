// La giostra dei sei aspetti: <div data-giostra></div> (stile in aspetti.css).
// I nomi vengono da src/looks/looks.js: se cambiano lì, aggiornali qui e in aspetti.html.
(function () {
    var box = document.querySelector('[data-giostra]');
    if (!box) return;
    var L = [
        ['retro', 'Retrò', 'retro-card', 'Finestre, pixel e tramonti a griglia.'],
        ['terminale', 'Hacker mode', 'terminale', 'Scrivi, e lui esegue.'],
        ['rotta', 'Rotta', 'rotta', 'Prima, oggi, dopo.'],
        ['gestionale', 'Il solito gestionale, ma fatto meglio', 'nuovo-fucsia', 'Il colore lo scegli tu.'],
        ['vetro', 'Vetro', 'vetro', 'Per chi ama il colore.'],
        ['classico', 'Classico', 'classico', 'Carta, inchiostro e niente fronzoli.']
    ];
    var N = L.length, QUI = !!document.getElementById('retro') ? '' : 'aspetti.html';
    var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.className = 'gs';
    box.innerHTML = '<div class="gs-stage">' + L.map(function (l, i) {
        return '<button type="button" class="gs-card" data-i="' + i + '" aria-label="' + l[1] + '"><img width="1600" height="1000" src="img/aspetti/' + l[2] + '.jpg" alt="Schermata con l’aspetto ' + l[1] + '" draggable="false"></button>';
    }).join('') + '</div><div class="gs-ctl">'
        + '<button type="button" class="gs-arrow" data-d="-1" aria-label="Aspetto precedente"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>'
        + '<div class="gs-cap" aria-live="polite"><b></b><span></span><a>Guardalo da vicino</a></div>'
        + '<button type="button" class="gs-arrow" data-d="1" aria-label="Aspetto successivo"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>';

    var stage = box.querySelector('.gs-stage'), cards = [].slice.call(stage.children);
    var cap = box.querySelector('.gs-cap'), nome = cap.querySelector('b'), riga = cap.querySelector('span'), vai = cap.querySelector('a');
    var pos = 0, target = 0, front = -1, raf = 0, drag = null, sopra = false, visto = false, pausa = 0;
    var mod = function (i) { return ((i % N) + N) % N; };

    function draw() {
        var w = stage.clientWidth, R = w * (w < 620 ? 0.34 : 0.37);
        cards.forEach(function (c, i) {
            var a = (i - pos) * 2 * Math.PI / N, z = Math.cos(a), d = (z + 1) / 2;
            c.style.transform = 'translate(-50%,-50%) translateX(' + Math.sin(a) * R + 'px) translateY(' + (1 - d) * -34 + 'px) rotateY(' + Math.sin(a) * -26 + 'deg) scale(' + (0.46 + 0.54 * d) + ')';
            c.style.zIndex = Math.round(d * 100);
            c.style.filter = 'brightness(' + (0.55 + 0.45 * d) + ') saturate(' + (0.6 + 0.4 * d) + ')';
            c.style.opacity = 0.35 + 0.65 * d;
        });
        var f = mod(Math.round(pos));
        if (f !== front) {
            front = f;
            nome.textContent = L[f][1];
            riga.textContent = L[f][3];
            vai.href = QUI + '#' + L[f][0];
            cards.forEach(function (c, i) { c.classList.toggle('on', i === f); });
        }
    }
    function tick() {
        raf = 0;
        if (!drag) pos += (target - pos) * (calm ? 1 : 0.1);
        if (Math.abs(target - pos) < 0.001 && !drag) pos = target;
        draw();
        if (pos !== target && !drag) raf = requestAnimationFrame(tick);
    }
    function muovi(t) { target = t; if (!raf) raf = requestAnimationFrame(tick); }
    function toccato() { pausa = Date.now() + 9000; }

    box.querySelectorAll('.gs-arrow').forEach(function (b) { b.onclick = function () { toccato(); muovi(Math.round(target) + +b.dataset.d); }; });
    stage.addEventListener('pointerdown', function (e) {
        if (e.button) return;
        drag = { x: e.clientX, p: pos, mosso: false, card: e.target.closest('.gs-card') };
        toccato();
    });
    addEventListener('pointermove', function (e) {
        if (!drag) return;
        var dx = e.clientX - drag.x;
        if (Math.abs(dx) > 6) drag.mosso = true;
        if (drag.mosso) { pos = drag.p - dx / (stage.clientWidth * 0.28); draw(); }
    });
    addEventListener('pointerup', function () {
        if (!drag) return;
        var d = drag; drag = null;
        if (d.mosso) return muovi(Math.round(pos));
        if (!d.card) return;
        var i = +d.card.dataset.i, giro = mod(i - Math.round(pos));
        if (giro === 0) location.href = QUI + '#' + L[i][0];
        else muovi(Math.round(pos) + (giro > N / 2 ? giro - N : giro));
    });
    addEventListener('pointercancel', function () { if (drag) { drag = null; muovi(Math.round(pos)); } });
    // da tastiera: Invio sulla carta davanti la apre, sulle altre la porta davanti
    cards.forEach(function (c, i) {
        c.addEventListener('click', function (e) {
            if (e.detail) return;
            toccato();
            var giro = mod(i - Math.round(target));
            if (giro === 0) location.href = QUI + '#' + L[i][0];
            else muovi(Math.round(target) + (giro > N / 2 ? giro - N : giro));
        });
    });
    box.addEventListener('pointerenter', function () { sopra = true; });
    box.addEventListener('pointerleave', function () { sopra = false; });
    addEventListener('resize', draw);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visto = e[0].isIntersecting; }, { threshold: 0.4 }).observe(box);
    if (!calm) setInterval(function () { if (visto && !sopra && !drag && !document.hidden && Date.now() > pausa) muovi(Math.round(target) + 1); }, 2800);
    draw();
})();
