import React from 'react';

// Icone «da scrivania» dell'aspetto retrò: contorno nero e tinte piatte, come gli sticker del programma.
const ART = {
    eat: <><circle cx="19" cy="17" r="11" fill="#fff" /><circle cx="19" cy="17" r="5.5" fill="#E2F83C" /><path d="M3 4v7a2.5 2.5 0 0 0 5 0V4M5.5 4v24" fill="none" /></>,
    weight: <><rect x="4" y="5" width="24" height="23" rx="4" fill="#45E6EC" /><rect x="9" y="9" width="14" height="8" rx="2" fill="#fff" /><path d="M16 16l3-5" fill="none" /></>,
    visit: <><rect x="4" y="6" width="24" height="22" rx="2" fill="#fff" /><path d="M4 8a2 2 0 0 1 2-2h20a2 2 0 0 1 2 2v5H4z" fill="#FF77D4" /><path d="M10 3v6M22 3v6" fill="none" /><rect x="17" y="18" width="6" height="5" fill="#2B2BD6" /></>,
    shop: <><path d="M8 9h21l-3 12H11z" fill="#FFE81F" /><path d="M2 4h4l5 17" fill="none" /><circle cx="13" cy="26" r="2.6" fill="#fff" /><circle cx="24" cy="26" r="2.6" fill="#fff" /></>,
    notes: <><rect x="6" y="5" width="20" height="23" rx="2" fill="#fff" /><path d="M6 5h20v5H6z" fill="#FFE81F" /><path d="M10 15h12M10 19h12M10 23h7" fill="none" /></>,
    link: <><rect x="3" y="11" width="15" height="10" rx="5" fill="#E2F83C" /><rect x="14" y="11" width="15" height="10" rx="5" fill="#45E6EC" /><path d="M13 16h6" fill="none" /></>,
    doc: <><path d="M7 3h13l6 6v20H7z" fill="#fff" /><path d="M20 3v6h6" fill="#C5BDEF" /><path d="M11 14h11M11 18h11M11 22h7" fill="none" /></>,
    refresh: <><rect x="4" y="4" width="24" height="24" rx="5" fill="#E2F83C" /><path d="M23 16a7 7 0 1 1-2.5-5.400M22 7v5h-5" fill="none" /></>,
    qr: <><rect x="4" y="4" width="24" height="24" fill="#fff" /><path d="M7 7h7v7H7zM18 7h7v7h-7zM7 18h7v7H7z" fill="#2B2BD6" /><path d="M18 18h3v3h-3zM22 22h3v3h-3z" fill="#161021" /></>,
    eye: <><rect x="3" y="5" width="26" height="18" rx="3" fill="#C5BDEF" /><rect x="7" y="9" width="18" height="10" fill="#45E6EC" /><path d="M12 28h8M16 23v5" fill="none" /></>,
    lock: <><path d="M10 14v-4a6 6 0 0 1 12 0v4" fill="none" /><rect x="6" y="14" width="20" height="14" rx="3" fill="#FFE81F" /><path d="M16 19v4" fill="none" /></>,
    urbios: <><rect x="4" y="3" width="24" height="20" rx="3" fill="#D9D6F5" /><rect x="8" y="7" width="16" height="12" rx="1.500" fill="#2B2BD6" /><path d="M8 29h16l-2-6H10z" fill="#fff" /></>,
    trash: <><path d="M8 10h16l-2 19H10z" fill="#FF77D4" /><path d="M5 10h22M12 10V5h8v5M13 15v9M19 15v9" fill="none" /></>,
};

export const RetroIcon = ({ name, size = 32 }) => (
    <svg className="rt-svg" width={Math.max(size, 32)} height={Math.max(size, 32)} viewBox="0 0 32 32" stroke="#161021" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">{ART[name]}</svg>
);
