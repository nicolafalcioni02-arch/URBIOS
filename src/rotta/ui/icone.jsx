import React from 'react';

const S = ({ children, size = 18 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
export const Chiudi = (p) => <S {...p}><path d="M6 6l12 12M18 6L6 18" /></S>;
export const Altro = (p) => <S {...p}><path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="2.6" /></S>;
export const Cerca = (p) => <S {...p}><circle cx="11" cy="11" r="6" /><path d="M20 20l-4.5-4.5" /></S>;
export const Indietro = (p) => <S {...p}><path d="M19 12H5M11 6l-6 6 6 6" /></S>;
export const Piu = (p) => <S {...p}><path d="M12 5v14M5 12h14" /></S>;
export const Scambio = (p) => <S {...p}><path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4" /></S>;
