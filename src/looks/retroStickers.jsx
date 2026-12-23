// Gli sticker di Retrò, disegnati qui (nessuna immagine esterna). Riquadro 64×64, contorno nero;
// il bordo bianco "ritagliato" lo aggiunge il CSS (retro-desk.css, .rd-art).
import React from 'react';

const INK = '#161021';
const PIXEL = "'Pixelify Sans', ui-monospace, monospace";

// due occhi e un sorriso: rendono vivo qualunque oggetto
const Face = ({ x = 32, y = 32, w = 8 }) => (
    <g stroke="none" fill={INK}>
        <circle cx={x - w} cy={y} r="2.6" />
        <circle cx={x + w} cy={y} r="2.6" />
        <path d={`M${x - 5} ${y + 5}q5 6 10 0`} fill="none" stroke={INK} strokeWidth="2.6" />
    </g>
);

const Badge = ({ fill, text, size = 17 }) => (
    <>
        <path fill={fill} d="M32 4l7 8 10-3 1 11 11 4-6 9 6 9-11 4-1 11-10-3-7 8-7-8-10 3-1-11-11-4 6-9-6-9 11-4 1-11 10 3z" />
        <text x="32" y={32 + size / 3} textAnchor="middle" fontFamily={PIXEL} fontWeight="700" fontSize={size} fill={INK} stroke="none">{text}</text>
    </>
);

const petals = (cx, cy, r, d) => [0, 72, 144, 216, 288].map((a) => <circle key={a} cx={cx + d * Math.sin((a * Math.PI) / 180)} cy={cy - d * Math.cos((a * Math.PI) / 180)} r={r} fill="#FF77D4" />);

export const STICKERS = {
    computer: { name: 'Computer', art: <><rect x="7" y="6" width="50" height="40" rx="6" fill="#D9D6F5" /><rect x="13" y="12" width="38" height="26" rx="3" fill="#45E6EC" /><Face x={32} y={22} w={8} /><path fill="#D9D6F5" d="M24 46h16l3 8H21z" /><rect x="14" y="54" width="36" height="6" rx="2" fill="#D9D6F5" /></> },
    floppy: { name: 'Dischetto', art: <><path fill="#2B2BD6" d="M8 8h42l6 6v42H8z" /><rect x="18" y="8" width="26" height="17" fill="#fff" /><rect x="33" y="11" width="7" height="11" fill="#2B2BD6" /><rect x="15" y="33" width="34" height="23" fill="#fff" /><path d="M20 41h24M20 48h18" fill="none" /></> },
    cassetta: { name: 'Cassetta', art: <><rect x="4" y="13" width="56" height="39" rx="5" fill="#FF77D4" /><rect x="10" y="19" width="44" height="21" rx="4" fill="#fff" /><circle cx="22" cy="29" r="5.5" fill="#FFE81F" /><circle cx="42" cy="29" r="5.5" fill="#FFE81F" /><path d="M28 29h8" fill="none" /><path fill="#45E6EC" d="M17 52l4-8h22l4 8z" /></> },
    cd: { name: 'CD', art: <><circle cx="32" cy="32" r="27" fill="#45E6EC" /><path fill="#FF77D4" stroke="none" d="M32 32 52 15a26 26 0 0 1 7 14z" /><path fill="#E2F83C" stroke="none" d="M32 32 12 49a26 26 0 0 1-7-14z" /><circle cx="32" cy="32" r="8" fill="#fff" /><circle cx="32" cy="32" r="27" fill="none" /></> },
    joystick: { name: 'Joypad', art: <><path fill="#7A8CFF" d="M14 18h36c10 0 14 30 8 32-5 2-9-8-13-10H19c-4 2-8 12-13 10-6-2-2-32 8-32z" /><path fill={INK} stroke="none" d="M16 24h5v5h5v5h-5v5h-5v-5h-5v-5h5z" /><circle cx="44" cy="27" r="3.5" fill="#FFE81F" /><circle cx="50" cy="34" r="3.5" fill="#FF2D75" /></> },
    cuore: { name: 'Cuore pixel', art: <><path fill="#FF2D75" d="M8 16h6v-6h12v6h6v4h0v-4h6v-6h12v6h6v18h-6v6h-6v6h-6v6h-4v6h-4v-6h-4v-6h-6v-6H14v-6H8z" /><path fill="#fff" stroke="none" d="M15 17h7v5h-5v6h-2z" /></> },
    stella: { name: 'Stella', art: <><path fill="#FFE81F" d="M32 4l8 17 19 3-14 13 4 19-17-9-17 9 4-19L5 24l19-3z" /><Face x={32} y={30} w={7} /></> },
    arcobaleno: { name: 'Arcobaleno', art: <><path fill="#FF4F6D" d="M4 50a28 28 0 0 1 56 0h-8a20 20 0 0 0-40 0z" /><path fill="#FFE81F" d="M12 50a20 20 0 0 1 40 0h-8a12 12 0 0 0-24 0z" /><path fill="#45E6EC" d="M20 50a12 12 0 0 1 24 0h-7a5 5 0 0 0-10 0z" /><path fill="#fff" d="M3 56a6 6 0 0 1 3-11 8 8 0 0 1 14 2 5 5 0 0 1-1 9zM45 56a5 5 0 0 1-1-9 8 8 0 0 1 14-2 6 6 0 0 1 3 11z" /></> },
    fulmine: { name: 'Fulmine', art: <path fill="#E2F83C" d="M36 3 12 36h15l-4 25 29-36H36l6-22z" /> },
    pianeta: { name: 'Pianeta', art: <><circle cx="32" cy="32" r="19" fill="#C7A6FF" /><Face x={32} y={27} w={6} /><path fill="none" stroke="#FF2DB8" strokeWidth="5" d="M14 36C2 42 3 48 16 46c14-1 36-10 43-18 4-6-2-8-9-6" /></> },
    fiore: { name: 'Fiore', art: <>{petals(32, 32, 12, 15)}<circle cx="32" cy="32" r="13" fill="#FFE81F" /><Face x={32} y={29} w={5} /></> },
    nuvola: { name: 'Nuvola', art: <><path fill="#fff" d="M14 50a12 12 0 0 1 1-24 17 17 0 0 1 32-4 14 14 0 0 1 3 28z" /><Face x={32} y={36} w={8} /></> },
    tramonto: { name: 'Tramonto', art: <><circle cx="32" cy="32" r="27" fill="#5B1690" /><path fill="#FFE81F" d="M14 34a18 18 0 0 1 36 0z" /><path fill="none" stroke="#FF4FD8" d="M7 40h50M10 46h44M16 52h32M26 40l-9 16M38 40l9 16M32 40v19" /></> },
    palma: { name: 'Palma', art: <><path fill="#B9783F" d="M28 60c3-14 3-24 0-34h7c4 10 4 22 2 34z" /><path fill="#35C97A" d="M31 25C22 14 10 16 5 28c10-6 18-4 26-3zM32 25c8-13 22-12 27 2-10-7-19-5-27-2zM31 24C24 16 22 8 27 3c6 4 7 12 4 21zM33 24c2-12 9-18 18-16-1 10-8 14-18 16z" /></> },
    avocado: { name: 'Avocado', art: <><path fill="#3F8F3A" d="M32 4c10 0 12 14 16 22 14 26-4 34-16 34S2 52 16 26c4-8 6-22 16-22z" /><path fill="#D8F08A" stroke="none" d="M32 10c7 0 8 12 12 20 10 20-3 24-12 24s-22-4-12-24c4-8 5-20 12-20z" /><circle cx="32" cy="40" r="11" fill="#B9783F" /><Face x={32} y={38} w={4} /></> },
    anguria: { name: 'Anguria', art: <><path fill="#35C97A" d="M3 22h58c0 20-13 34-29 34S3 42 3 22z" /><path fill="#FF4F6D" d="M10 22h44c0 15-10 26-22 26S10 37 10 22z" /><path fill={INK} stroke="none" d="M20 29l2 5h-4zM32 37l2 5h-4zM44 29l2 5h-4zM32 26l2 5h-4z" /></> },
    ciliegie: { name: 'Ciliegie', art: <><path fill="none" d="M20 40C22 24 30 14 46 6M44 44C36 28 38 18 46 6" /><path fill="#7BE04A" d="M46 6c10-4 16 2 15 8-8 3-14-1-15-8z" /><circle cx="19" cy="47" r="13" fill="#FF2D75" /><circle cx="45" cy="50" r="12" fill="#FF2D75" /><path fill="none" stroke="#fff" d="M12 44q2-5 7-5M39 47q2-4 6-4" /></> },
    carota: { name: 'Carota', art: <><path fill="#35C97A" d="M40 24c-4-12 0-20 6-21 3 7 2 14-2 18 4-6 12-9 18-5-4 9-12 11-19 11z" /><path fill="#FF8A3D" d="M40 20c8 3 9 10 5 15L8 60c-4 2-6-1-4-5l24-35c3-4 8-3 12 0z" /><path fill="none" d="M27 30l6 4M19 43l5 3" /></> },
    manubrio: { name: 'Manubrio', art: <><rect x="14" y="28" width="36" height="8" fill="#D9D6F5" /><rect x="8" y="16" width="10" height="32" rx="3" fill="#2B2BD6" /><rect x="46" y="16" width="10" height="32" rx="3" fill="#2B2BD6" /><rect x="2" y="23" width="6" height="18" rx="2" fill="#45E6EC" /><rect x="56" y="23" width="6" height="18" rx="2" fill="#45E6EC" /></> },
    occhiali: { name: 'Occhiali', art: <><path fill="#FF2DB8" d="M3 22h58v7c-4 0-4 18-15 18-9 0-10-13-14-13s-5 13-14 13C7 47 7 29 3 29z" /><path fill="#2A0C5C" d="M10 28h18c-1 8-4 14-9 14s-9-6-9-14zM36 28h18c0 8-4 14-9 14s-8-6-9-14z" /><path fill="none" stroke="#fff" d="M14 32l5-1M40 32l5-1" /></> },
    top: { name: 'TOP!', art: <Badge fill="#FFE81F" text="TOP!" /> },
    wow: { name: 'WOW', art: <Badge fill="#45E6EC" text="WOW" /> },
    bravo: { name: 'BRAVO', art: <Badge fill="#FF77D4" text="BRAVO" size={13} /> },
    ok: { name: 'OK', art: <Badge fill="#E2F83C" text="OK" size={20} /> },
};

export const StickerArt = ({ kind }) => (
    <svg className="rd-art" viewBox="0 0 64 64" width="100%" height="100%" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
        {STICKERS[kind]?.art}
    </svg>
);
