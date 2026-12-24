# crypto/
**Fa:** involucri sottili su librerie auditate: `aead.js` (AES-256-GCM, nonce casuale a 96 bit), `kdf.js` (HKDF-SHA256 con scopo obbligatorio),
`kem.js` (**X-Wing** = X25519 + ML-KEM-768, combiner analizzato della libreria; anche coppia ricavata da un seme),
`pwkdf.js` (PBKDF2-SHA256, 600.000 iterazioni), `padding.js`, `random.js`, `bytes.js`, `canonical.js`.
**Non fa:** non implementa algoritmi; non importa altri moduli; non salva chiavi. Req: SEC-10..19.
**Test:** vettori RFC 5869, 7748 e NIST AES-GCM; X-Wing e padding con casi negativi.
**Mancano:** vettori ACVP completi FIPS 203, Argon2id, fuzz.
**Rischio noto:** `@noble/post-quantum` è 0.x e la sua `hybrid.js` si dichiara in evoluzione ⇒ versione fissata esatta.
