// Una figura dello show dentro una schermata dell'app: riempie il palco (nello show l'inquadratura è larga per tutte)
// e sente il tasto da tenere premuto: si stringe e freme finché non scoppia (`pezzi.jsx`, Tasto).
export const stretta = { v: 0 };   // 0..1, quanto è carico il tasto
// largo, alto = mezza misura della figura; giu = quanto è spostato il suo centro
// salta = secondi di figura da saltare all'inizio: qui, inquadrate da vicino, le cadute dall'alto uscirebbero dal palco
export const inApp = (f, { largo = 1.3, alto = 1.3, giu = 0, salta = 0 } = {}) => ({
    ...f, chiave: 'app:' + f.chiave,
    crea: (n) => {
        const forma = f.crea(n), guida = forma.guida, battito = forma.battito, calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        forma.misura = (t, i, q, o) => { o.x = i % 2 ? largo : -largo; o.y = giu + (i % 4 < 2 ? alto : -alto); o.z = 0; };
        if (salta) forma.battito = (...a) => {
            const e = forma.eta; if (e !== undefined) forma.eta = e + salta;
            battito(...a); forma.eta = e;
            if (forma.ombre && e < .9) forma.ombre.forEach((m) => { m.a *= Math.max(0, e / .9); });
        };
        forma.guida = (t, i, p, q, o, vista) => {
            guida(t, i, p, q, o, vista);
            const v = stretta.v; if (!v) return;
            const k = 1 - .42 * v, m = calmo ? 0 : v * .035;
            o.x = o.x * k + Math.sin(t * 47 + i * 1.7) * m; o.y = giu + (o.y - giu) * k + Math.cos(t * 43 + i * 2.3) * m; o.z *= k;
        };
        return forma;
    },
});
