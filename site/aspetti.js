// I sei mondi di aspetti.html. Le schermate in img/aspetti vengono dalla demo dell'app; le risposte del terminale sono quelle vere di Hacker mode.
var STICKER = {"stella":"<svg viewBox=\"0 0 64 64\" stroke=\"#161021\" stroke-width=\"2.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\" aria-hidden=\"true\"><path fill=\"#FFE81F\" d=\"M32 4l8 17 19 3-14 13 4 19-17-9-17 9 4-19L5 24l19-3z\"></path><g stroke=\"none\" fill=\"#161021\"><circle cx=\"25\" cy=\"30\" r=\"2.6\"></circle><circle cx=\"39\" cy=\"30\" r=\"2.6\"></circle><path d=\"M27 35q5 6 10 0\" fill=\"none\" stroke=\"#161021\" stroke-width=\"2.6\"></path></g></svg>","arcobaleno":"<svg viewBox=\"0 0 64 64\" stroke=\"#161021\" stroke-width=\"2.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\" aria-hidden=\"true\"><path fill=\"#FF4F6D\" d=\"M4 50a28 28 0 0 1 56 0h-8a20 20 0 0 0-40 0z\"></path><path fill=\"#FFE81F\" d=\"M12 50a20 20 0 0 1 40 0h-8a12 12 0 0 0-24 0z\"></path><path fill=\"#45E6EC\" d=\"M20 50a12 12 0 0 1 24 0h-7a5 5 0 0 0-10 0z\"></path><path fill=\"#fff\" d=\"M3 56a6 6 0 0 1 3-11 8 8 0 0 1 14 2 5 5 0 0 1-1 9zM45 56a5 5 0 0 1-1-9 8 8 0 0 1 14-2 6 6 0 0 1 3 11z\"></path></svg>","cassetta":"<svg viewBox=\"0 0 64 64\" stroke=\"#161021\" stroke-width=\"2.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\" aria-hidden=\"true\"><rect x=\"4\" y=\"13\" width=\"56\" height=\"39\" rx=\"5\" fill=\"#FF77D4\"></rect><rect x=\"10\" y=\"19\" width=\"44\" height=\"21\" rx=\"4\" fill=\"#fff\"></rect><circle cx=\"22\" cy=\"29\" r=\"5.5\" fill=\"#FFE81F\"></circle><circle cx=\"42\" cy=\"29\" r=\"5.5\" fill=\"#FFE81F\"></circle><path d=\"M28 29h8\" fill=\"none\"></path><path fill=\"#45E6EC\" d=\"M17 52l4-8h22l4 8z\"></path></svg>","ciliegie":"<svg viewBox=\"0 0 64 64\" stroke=\"#161021\" stroke-width=\"2.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\" aria-hidden=\"true\"><path fill=\"none\" d=\"M20 40C22 24 30 14 46 6M44 44C36 28 38 18 46 6\"></path><path fill=\"#7BE04A\" d=\"M46 6c10-4 16 2 15 8-8 3-14-1-15-8z\"></path><circle cx=\"19\" cy=\"47\" r=\"13\" fill=\"#FF2D75\"></circle><circle cx=\"45\" cy=\"50\" r=\"12\" fill=\"#FF2D75\"></circle><path fill=\"none\" stroke=\"#fff\" d=\"M12 44q2-5 7-5M39 47q2-4 6-4\"></path></svg>","pianeta":"<svg viewBox=\"0 0 64 64\" stroke=\"#161021\" stroke-width=\"2.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\" aria-hidden=\"true\"><circle cx=\"32\" cy=\"32\" r=\"19\" fill=\"#C7A6FF\"></circle><g stroke=\"none\" fill=\"#161021\"><circle cx=\"26\" cy=\"27\" r=\"2.6\"></circle><circle cx=\"38\" cy=\"27\" r=\"2.6\"></circle><path d=\"M27 32q5 6 10 0\" fill=\"none\" stroke=\"#161021\" stroke-width=\"2.6\"></path></g><path fill=\"none\" stroke=\"#FF2DB8\" stroke-width=\"5\" d=\"M14 36C2 42 3 48 16 46c14-1 36-10 43-18 4-6-2-8-9-6\"></path></svg>","floppy":"<svg viewBox=\"0 0 64 64\" stroke=\"#161021\" stroke-width=\"2.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\" aria-hidden=\"true\"><path fill=\"#2B2BD6\" d=\"M8 8h42l6 6v42H8z\"></path><rect x=\"18\" y=\"8\" width=\"26\" height=\"17\" fill=\"#fff\"></rect><rect x=\"33\" y=\"11\" width=\"7\" height=\"11\" fill=\"#2B2BD6\"></rect><rect x=\"15\" y=\"33\" width=\"34\" height=\"23\" fill=\"#fff\"></rect><path d=\"M20 41h24M20 48h18\" fill=\"none\"></path></svg>","cuore":"<svg viewBox=\"0 0 64 64\" stroke=\"#161021\" stroke-width=\"2.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\" aria-hidden=\"true\"><path fill=\"#FF2D75\" d=\"M8 16h6v-6h12v6h6v4h0v-4h6v-6h12v6h6v18h-6v6h-6v6h-6v6h-4v6h-4v-6h-4v-6h-6v-6H14v-6H8z\"></path><path fill=\"#fff\" stroke=\"none\" d=\"M15 17h7v5h-5v6h-2z\"></path></svg>","wow":"<svg viewBox=\"0 0 64 64\" stroke=\"#161021\" stroke-width=\"2.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\" aria-hidden=\"true\"><path fill=\"#45E6EC\" d=\"M32 4l7 8 10-3 1 11 11 4-6 9 6 9-11 4-1 11-10-3-7 8-7-8-10 3-1-11-11-4 6-9-6-9 11-4 1-11 10 3z\"></path><text x=\"32\" y=\"37.666666666666664\" text-anchor=\"middle\" font-family=\"ui-monospace,Menlo,monospace\" font-weight=\"700\" font-size=\"17\" fill=\"#161021\" stroke=\"none\">WOW</text></svg>"}; // gli stessi di src/looks/retroStickers.jsx
(function () {
    var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
    var caso = function (a) { return a[Math.floor(Math.random() * a.length)]; };
    function quando(el, fn, soglia) {
        if (!('IntersectionObserver' in window)) return fn(true);
        new IntersectionObserver(function (e) { fn(e[0].isIntersecting); }, { threshold: soglia || 0.25 }).observe(el);
    }
    function scambia(img, src) {
        if (img.getAttribute('src') === src) return;
        var pre = new Image();
        pre.onload = function () { img.src = src; if (!calm) img.animate([{ opacity: 0.25, transform: 'scale(1.02)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'ease-out' }); };
        pre.src = src;
    }
    function premi(btns, b) { btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }

    // ---- Retrò: sfondi, sticker e post-it da trascinare ----
    var retro = $('#retro');
    var schermo = $('.r-win img', retro), sfondi = $$('[data-sfondo]', retro);
    sfondi.forEach(function (b) {
        b.onclick = function () {
            premi(sfondi, b);
            retro.style.setProperty('--tile', 'url("img/aspetti/retro-sfondo-' + b.dataset.sfondo + '.svg")');
            scambia(schermo, 'img/aspetti/retro-' + b.dataset.sfondo + '.jpg');
        };
    });
    var banco = $('.r-banco', retro), sopra = 5;
    function attacca(el, x, y, r) {
        el.style.left = x + '%'; el.style.top = y + '%'; el.style.setProperty('--r', r + 'deg');
        el.addEventListener('pointerdown', function (e) {
            if (e.target.isContentEditable) return;
            e.preventDefault();
            var b = banco.getBoundingClientRect(), o = el.getBoundingClientRect(), dx = e.clientX - (o.left + o.width / 2), dy = e.clientY - (o.top + o.height / 2);
            el.style.zIndex = ++sopra; el.classList.add('preso'); el.setPointerCapture(e.pointerId);
            el.onpointermove = function (m) {
                el.style.left = Math.min(98, Math.max(2, (m.clientX - dx - b.left) / b.width * 100)) + '%';
                el.style.top = Math.min(99, Math.max(1, (m.clientY - dy - b.top) / b.height * 100)) + '%';
            };
            el.onpointerup = el.onpointercancel = function () { el.onpointermove = null; el.classList.remove('preso'); };
        });
        banco.appendChild(el);
    }
    function sticker(k, x, y, r) {
        var el = document.createElement('div');
        el.className = 'r-stk'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = STICKER[k];
        attacca(el, x, y, r);
        return el;
    }
    function postit(testo, colore, x, y, r) {
        var el = document.createElement('div');
        el.className = 'r-note'; el.style.background = colore;
        el.innerHTML = '<i></i><p contenteditable="true" spellcheck="false" aria-label="Post-it"></p>';
        el.lastChild.textContent = testo;
        attacca(el, x, y, r);
    }
    var largo = innerWidth > 900;
    [['stella', 3, 8, -14], ['arcobaleno', 1, 36, 8], ['cassetta', 4, 82, -8], ['ciliegie', 97, 10, 10], ['pianeta', 98, 40, -10], ['floppy', 95, 85, 12], ['cuore', 77, 97, -10], ['wow', 26, 2, 9]]
        .forEach(function (s) { if (largo || s[2] < 15 || s[2] > 80) sticker(s[0], s[1], s[2], s[3]); });
    if (largo) {
        postit('Richiamare Giulia alle 15', '#FFF27A', 3, 60, -5);
        postit('Un bicchiere d’acqua anche per te', '#A8F3F6', 97, 66, 6);
    }
    $('.r-piu', retro).onclick = function () {
        var r = banco.getBoundingClientRect(), alto = Math.max(0, -r.top), giu = Math.min(r.height, innerHeight - r.top);
        var el = sticker(caso(Object.keys(STICKER)), 6 + Math.random() * 88, (alto + (giu - alto) * (0.15 + Math.random() * 0.7)) / r.height * 100, Math.random() * 30 - 15);
        el.style.zIndex = ++sopra;
        if (!calm) el.animate([{ scale: '0' }, { scale: '1.35' }, { scale: '1' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1.5)' });
    };
    if (!calm) retro.addEventListener('pointerdown', function (e) {
        for (var i = 0; i < 7; i++) {
            var p = document.body.appendChild(document.createElement('i'));
            p.className = 'r-scintilla';
            p.style.cssText = 'left:' + e.clientX + 'px;top:' + e.clientY + 'px;background:' + caso(['#FF77D4', '#45E6EC', '#E2F83C', '#FFE81F', '#2B2BD6']);
            var a = i / 7 * 6.283, d = 24 + Math.random() * 26;
            p.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: 'translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px) scale(0) rotate(180deg)' }], { duration: 480, easing: 'ease-out' }).onfinish = p.remove.bind(p);
        }
    });

    // ---- Hacker mode: un terminale che scrive da solo, poi è tuo ----
    var term = $('#terminale');
    var out = $('.t-out', term), form = $('.t-riga', term), campo = $('input', form), prompt = $('.t-prompt', form);
    var TAB = function (righe) {
        return '<table>' + righe.map(function (r, i) { var c = i ? 'td' : 'th'; return '<tr>' + r.map(function (x) { return '<' + c + '>' + x + '</' + c + '>'; }).join('') + '</tr>'; }).join('') + '</table>';
    };
    var COMANDI = {
        'apri citosi': '<b>Pino Citosi · ultima visita 6 ott 2026, 84,6 kg</b>',
        'quanto ha perso': '<b>Pino Citosi, dalla prima all’ultima misura</b>' + TAB([['MISURA', '10 FEB', '6 OTT', 'DIFFERENZA'], ['peso', '94,5', '84,6', '−9,9 kg'], ['vita', '104', '93', '−11 cm'], ['fianchi', '109', '102', '−7 cm'], ['massa grassa', '23,6', '13,6', '−10 punti'], ['massa magra', '72,2', '73,1', '+0,9 kg']]),
        'visite': '<b>Pino Citosi · 3 visite</b>' + TAB([['DATA', 'PESO', 'BMI', 'VITA', 'PRESSIONE'], ['6 ott 2026', '84,6', '26,1', '93', '122/78'], ['16 giu 2026', '87,8', '27,1', '97', '126/82'], ['10 feb 2026', '94,5', '29,2', '104', '138/90']]),
        'peso 81,2 vita 88': '<b>[ OK ]</b><br>Scritto nella visita di oggi di Pino Citosi: peso 81,2 kg, vita 88 cm<br><em>annulla  per tornare indietro</em>',
        'annulla': '<b>[ OK ]</b><br>Annullato: misure',
        'allergie': ': Intolleranza al lattosio lieve (tollera yogurt e formaggi stagionati).'
    };
    var cartella = '~', coda = Promise.resolve(), mio = false, partito = false, inVista = false, giro = 0;
    var aspetta = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
    function esegui(cmd) {
        var k = cmd.toLowerCase().replace(/\s+/g, ' ').trim();
        if (!k) return;
        var riga = document.createElement('div');
        riga.className = 't-blocco';
        riga.innerHTML = '<div class="t-cmd"><span></span> <b></b></div><div></div>';
        riga.querySelector('span').textContent = 'urbios:' + cartella + '$';
        riga.querySelector('b').textContent = k;
        riga.lastChild.innerHTML = COMANDI[k] || '<b>[ ERR ]</b><br>Qui ci sono solo alcuni comandi di prova: ' + Object.keys(COMANDI).join(' · ');
        if (COMANDI[k] && k !== 'annulla') cartella = '~/pino-citosi';
        prompt.textContent = 'urbios:' + cartella + '$';
        out.appendChild(riga);
        while (out.children.length > 8) out.firstChild.remove();
        out.scrollTop = out.scrollHeight;
    }
    function scrivi(cmd, g) {
        var i = 0;
        campo.value = '';
        return new Promise(function (ok) {
            (function lettera() {
                if (g !== giro) return ok();
                if (i < cmd.length) { campo.value = cmd.slice(0, ++i); return setTimeout(lettera, 55 + Math.random() * 60); }
                setTimeout(function () { if (g === giro) { campo.value = ''; esegui(cmd); } ok(); }, 280);
            })();
        });
    }
    function demo() {
        var g = ++giro;
        ['apri citosi', 'quanto ha perso', 'peso 81,2 vita 88', 'annulla', 'visite'].reduce(function (p, c) {
            return p.then(function () { return g === giro ? scrivi(c, g).then(function () { return aspetta(1500); }) : null; });
        }, Promise.resolve());
    }
    function presoIo() { if (!mio) { mio = true; giro++; campo.value = ''; } }
    form.onsubmit = function (e) { e.preventDefault(); presoIo(); esegui(campo.value); campo.value = ''; };
    campo.addEventListener('focus', presoIo);
    $$('[data-cmd]', term).forEach(function (b) { b.onclick = function () { presoIo(); esegui(b.dataset.cmd); }; });
    var fosfori = $$('[data-fosforo]', term);
    fosfori.forEach(function (b) { b.onclick = function () { premi(fosfori, b); term.style.setProperty('--f', b.dataset.fosforo); }; });
    quando(term, function (si) {
        inVista = si;
        if (si && !partito) {
            partito = true;
            if (calm) { ['apri citosi', 'quanto ha perso'].forEach(esegui); } else demo();
        }
    });
    // pioggia di caratteri, leggera, solo mentre si guarda
    var tela = $('.t-pioggia', term), cx = tela.getContext('2d'), col = [];
    if (!calm) setInterval(function () {
        if (!inVista || document.hidden) return;
        if (tela.width !== term.clientWidth || tela.height !== term.clientHeight) { tela.width = term.clientWidth; tela.height = term.clientHeight; col = []; }
        cx.globalCompositeOperation = 'destination-out'; cx.fillStyle = 'rgba(0,0,0,.14)'; cx.fillRect(0, 0, tela.width, tela.height);
        cx.globalCompositeOperation = 'source-over'; cx.fillStyle = getComputedStyle(term).getPropertyValue('--f'); cx.font = '15px ui-monospace,Menlo,monospace';
        for (var i = 0; i < tela.width / 22; i++) {
            if (col[i] === undefined) col[i] = Math.random() * -60;
            if (col[i] > 0) cx.fillText(caso('urbios0123456789~$/:>_'), i * 22, col[i] * 18);
            col[i] = col[i] * 18 > tela.height && Math.random() > 0.97 ? 0 : col[i] + 1;
        }
    }, 75);

    // ---- Rotta: il + sul grafico ----
    var rotta = $('#rotta'), foto = $('.o-foto', rotta), stati = $$('[data-stato]', rotta), auto = 0;
    function stato(si) {
        foto.classList.toggle('dopo', si);
        stati.forEach(function (b) { b.setAttribute('aria-pressed', (b.dataset.stato === '1') === si); });
    }
    function fermo() { clearInterval(auto); auto = -1; }
    $('.o-piu', foto).onclick = function () { fermo(); stato(true); };
    stati.forEach(function (b) { b.onclick = function () { fermo(); stato(b.dataset.stato === '1'); }; });
    if (!calm) quando(foto, function (si) {
        if (auto === -1) return;
        clearInterval(auto);
        if (si) auto = setInterval(function () { stato(!foto.classList.contains('dopo')); }, 2600);
    }, 0.5);

    // ---- Il solito gestionale: il colore ----
    var gest = $('#gestionale'), gImg = $('.g-win img', gest), campioni = $$('[data-colore]', gest), scelto = false, gIn = false, n = 1;
    function colora(b) {
        premi(campioni, b);
        var c = b.dataset.colore;
        gest.style.setProperty('--c', c);
        gest.style.setProperty('--su', parseInt(c.slice(1, 3), 16) * 0.3 + parseInt(c.slice(3, 5), 16) * 0.59 + parseInt(c.slice(5, 7), 16) * 0.11 < 140 ? '#fff' : '#111820');
        $('.g-nome', gest).textContent = b.dataset.nome;
        $('.g-motto', gest).textContent = b.dataset.motto;
        $('.g-dietro', gest).textContent = b.dataset.nome;
        scambia(gImg, 'img/aspetti/nuovo-' + b.dataset.img + '.jpg');
    }
    campioni.forEach(function (b, i) { b.onclick = function () { scelto = true; n = i; colora(b); }; });
    quando(gest, function (si) { gIn = si; });
    if (!calm) setInterval(function () { if (gIn && !scelto && !document.hidden) { n = (n + 1) % campioni.length; colora(campioni[n]); } }, 2400);

    // ---- Vetro: la lastra segue il puntatore ----
    var vetro = $('#vetro');
    if (!calm) {
        vetro.addEventListener('pointermove', function (e) {
            var r = vetro.getBoundingClientRect();
            vetro.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
            vetro.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
        });
        vetro.addEventListener('pointerleave', function () { vetro.style.setProperty('--mx', 0); vetro.style.setProperty('--my', 0); });
    }

    // ---- la pastiglia in basso dice dove sei ----
    var dove = $('.dove'), voci = $$('a', dove), mondi = $$('.mondo'), attesa = 0;
    function segna() {
        attesa = 0;
        var mezzo = innerHeight * 0.5, qui = -1;
        mondi.forEach(function (m, i) { var r = m.getBoundingClientRect(); if (r.top < mezzo && r.bottom > mezzo) qui = i; });
        dove.classList.toggle('su', qui >= 0);
        voci.forEach(function (a, i) {
            a.toggleAttribute('aria-current', i === qui);
            if (i === qui && dove.scrollWidth > dove.clientWidth) dove.scrollLeft = a.offsetLeft - (dove.clientWidth - a.offsetWidth) / 2;
        });
    }
    addEventListener('scroll', function () { if (!attesa) attesa = requestAnimationFrame(segna); }, { passive: true });
    segna();
})();
