// I macro dell'obiettivo (`diet_targets`) sono PERCENTUALI dell'energia: questi sono i grammi corrispondenti.
export const macroGrams = (kcal, pct) => ({
    c: Math.round((kcal * pct.c) / 100 / 4),
    p: Math.round((kcal * pct.p) / 100 / 4),
    f: Math.round((kcal * pct.f) / 100 / 9),
});
