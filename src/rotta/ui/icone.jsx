import React from 'react';

const S = ({ children, size = 20 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>
);
export const Piu = (p) => <S {...p}><path d="M12 5v14M5 12h14" /></S>;
export const Chiudi = (p) => <S {...p}><path d="M6 6l12 12M18 6L6 18" /></S>;
export const Altro = (p) => <S {...p}><path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="2.8" /></S>;
export const Indietro = (p) => <S {...p}><path d="M19 12H5M11 6l-6 6 6 6" /></S>;
export const Unisci = (p) => <S {...p}><path d="M12 19V6M7 11l5-5 5 5M5 3h14" /></S>;
export const Lente = (p) => <S {...p}><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" /></S>;
export const Avanti = (p) => <S {...p}><path d="M9 6l6 6-6 6" /></S>;
