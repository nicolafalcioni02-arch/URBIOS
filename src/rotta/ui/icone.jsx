import React from 'react';

const S = ({ children, size = 18 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>
);
export const Chiudi = (p) => <S {...p}><path d="M6 6l12 12M18 6L6 18" /></S>;
export const Altro = (p) => <S {...p}><path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="2.6" /></S>;
export const Cerca = (p) => <S {...p}><circle cx="11" cy="11" r="6" /><path d="M20 20l-4.5-4.5" /></S>;
export const Indietro = (p) => <S {...p}><path d="M19 12H5M11 6l-6 6 6 6" /></S>;
export const Piu = (p) => <S {...p}><path d="M12 5v14M5 12h14" /></S>;
export const Scambio = (p) => <S {...p}><path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4" /></S>;
export const Giu = (p) => <S {...p}><path d="M7 10l5 5 5-5" /></S>;
export const Su = (p) => <S {...p}><path d="M7 14l5-5 5 5" /></S>;
export const Stampa = (p) => <S {...p}><path d="M7 9V4h10v5M7 18H4v-9h16v9h-3M7 14h10v6H7z" /></S>;
export const Calcola = (p) => <S {...p}><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8.5 7.5h7M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01" /></S>;
export const Spunta = (p) => <S {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></S>;
export const Testo = (p) => <S {...p}><path d="M5 6h14M5 11h14M5 16h8" /></S>;
export const Linea = (p) => <S {...p}><path d="M4 17l5-6 4 3 7-8" /></S>;
export const Piatto = (p) => <S {...p}><path d="M7 3v7a2 2 0 004 0V3M9 12v9M17 3c-2 1.5-2.5 4-2.5 7H17zM17 10v11" /></S>;
export const Peso = (p) => <S {...p}><path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10" /></S>;
export const Unisci = (p) => <S {...p}><path d="M12 19V6M7 11l5-5 5 5M5 3h14" /></S>;
