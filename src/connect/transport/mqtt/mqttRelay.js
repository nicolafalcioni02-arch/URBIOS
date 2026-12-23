// Relay su BROKER MQTT PUBBLICO (gratuito, non fidato) con la stessa interfaccia di relayClient: put(topic, bytes) / fetchNew(topic, after).
//  - ogni messaggio è un PUBLISH *retained* su `urbios/v1/<topic>/<id>`: il broker lo tiene finché può (nessuna garanzia: se sparisce,
//    l'outbox del medico lo rimanda). Il topic è opaco (HMAC), il contenuto è già cifrato e firmato.
//  - fetchNew/fetchMany: si connette, si iscrive a `urbios/v1/<topic>/+`, raccoglie i messaggi conservati, poi li CANCELLA dal
//    broker (retained vuoto) così non restano lì e non si rileggono. Una connessione per operazione: semplice e senza stato.
import { b64u } from '../../crypto/bytes.js';
import { randomBytes } from '../../crypto/random.js';
import { TOPIC_RE } from '../topics.js';
import { encode, createReader } from './packets.js';

const ID_RE = /^\d{15}-[0-9A-Za-z_-]{1,32}$/;
const PREFIX = 'urbios/v1/';
const PER_CONNECTION = 30;          // iscrizioni per connessione: con molti pazienti se ne apre più d'una

export const createMqttRelay = ({ url, WebSocketImpl = globalThis.WebSocket, now = () => Date.now(), timeoutMs = 30000, fallbackMs = 6000, graceMs = 150, maxMessageBytes = 96 * 1024, maxItems = 50 }) => {
    if (!WebSocketImpl) throw new Error('WebSocket non disponibile');
    if (!/^wss:\/\//.test(url)) throw new Error('serve un indirizzo wss://');
    // «wss://utente:parola@host» ⇒ le credenziali vanno nel CONNECT, non nell'indirizzo del WebSocket
    const [, user = null, pass = null, rest] = /^wss:\/\/(?:([^:@/]+):([^@/]+)@)?(.*)$/.exec(url);
    const address = `wss://${rest}`;

    // Esegue `job(session)` su una connessione nuova; chiude sempre. Errore/timeout ⇒ eccezione (non fatale per il chiamante).
    const withConnection = (job) => new Promise((resolve, reject) => {
        let ws, done = false, pid = 0;
        const waiters = [];                                    // { match, resolve }
        const reader = createReader();
        const events = [];
        const finish = (err, val) => {
            if (done) return; done = true; clearTimeout(timer);
            try { ws && ws.readyState === 1 && ws.send(encode.disconnect()); } catch { /* si chiude comunque */ }
            try { ws && ws.close(); } catch { /* idem */ }
            err ? reject(err) : resolve(val);
        };
        const timer = setTimeout(() => finish(new Error('broker non risponde')), timeoutMs);
        const dispatch = (p) => {
            events.push(p);
            for (let i = 0; i < waiters.length; i++) if (waiters[i].match(p)) { const [w] = waiters.splice(i, 1); w.resolve(p); break; }
        };
        const wait = (match) => new Promise((res) => { const hit = events.find(match); if (hit) return res(hit); waiters.push({ match, resolve: res }); });
        const send = (b) => ws.send(b);
        try { ws = new WebSocketImpl(address, 'mqtt'); } catch (e) { clearTimeout(timer); return reject(e); }
        ws.binaryType = 'arraybuffer';
        ws.onerror = () => finish(new Error('connessione al broker fallita'));
        ws.onclose = () => finish(new Error('connessione chiusa'));
        ws.onmessage = (ev) => {
            try { if (typeof ev.data === 'string') throw new Error('dati non validi'); for (const p of reader.push(new Uint8Array(ev.data))) dispatch(p); } catch (e) { finish(e); }
        };
        ws.onopen = async () => {
            try {
                send(encode.connect({ clientId: 'u' + b64u.enc(randomBytes(12)), user, pass }));
                const ack = await wait((p) => p.type === 'connack');
                if (ack.rc !== 0) throw new Error('broker ha rifiutato la connessione');
                const val = await job({
                    send, wait, events, nextId: () => (pid = (pid % 65535) + 1),
                    // solo ciò che arriva DOPO la chiamata e rispetta il prefisso
                    drain: () => events.splice(0, events.length),
                });
                finish(null, val);
            } catch (e) { finish(e); }
        };
    });

    const mqttTopic = (topic, id) => `${PREFIX}${topic}/${id}`;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    // Legge (e toglie dal broker) i messaggi conservati di `topics`, mettendoli in `out`.
    const readSome = async (topics, out) => {
        let collected = false;
        const run = withConnection(async (s) => {
            const subs = topics.map((t) => ({ n: s.nextId(), t }));
            for (const { n, t } of subs) s.send(encode.subscribe({ id: n, topic: `${PREFIX}${t}/+` }));
            for (const { n } of subs) if ((await s.wait((p) => p.type === 'suback' && p.id === n)).rc === 0x80) throw new Error('iscrizione rifiutata');
            // il broker consegna per primi i messaggi conservati. Per sapere quando ha finito si pubblica un segnale (non conservato) su uno dei
            // propri prefissi: il broker lo rimanda a chi è iscritto, e arriva dopo i conservati. Senza eco: si attende al massimo `fallbackMs`.
            // solo lettere, cifre, `-` e `_`: shiftr.io chiude la connessione su altri caratteri (visto con `~`)
            const marker = `${PREFIX}${topics[0]}/eco-${b64u.enc(randomBytes(6))}`;
            s.send(encode.publish({ topic: marker, payload: Uint8Array.of(1), qos: 0 }));
            await Promise.race([s.wait((p) => p.type === 'publish' && p.topic === marker), sleep(fallbackMs)]);
            await sleep(graceMs);
            const found = new Map(topics.map((t) => [t, new Map()]));
            for (const p of s.drain()) {
                if (p.type !== 'publish' || !p.topic.startsWith(PREFIX) || p.payload.length === 0) continue;
                const [t, id, extra] = p.topic.slice(PREFIX.length).split('/'), box = found.get(t);
                if (!box || extra !== undefined || !ID_RE.test(id) || p.payload.length > maxMessageBytes) continue;
                if (box.size < maxItems && !box.has(id)) box.set(id, p.payload);
            }
            for (const [t, box] of found) out.set(t, [...box].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([id, data]) => ({ id, data })));
            collected = true;                               // da qui in poi un errore di pulizia NON deve far perdere ciò che è stato letto
            // pulizia dal broker: retained vuoto (QoS 1, con conferma). Se non riesce, il messaggio si rilegge e si scarta (dedup).
            await Promise.all(topics.flatMap((t) => out.get(t).map(({ id }) => {
                const k = s.nextId();
                s.send(encode.publish({ topic: mqttTopic(t, id), payload: new Uint8Array(0), qos: 1, retain: true, id: k }));
                return Promise.race([s.wait((p) => p.type === 'puback' && p.id === k), sleep(2500)]);
            })));
        });
        try { await run; } catch (e) { if (!collected) throw e; }
    };

    const relay = {
        async put(topic, bytes) {
            if (!TOPIC_RE.test(topic)) throw new Error('topic non valido');
            if (bytes.length === 0 || bytes.length > maxMessageBytes) throw new Error('messaggio fuori limiti');
            const id = `${String(now()).padStart(15, '0')}-${b64u.enc(randomBytes(6))}`;
            await withConnection(async (s) => {
                const n = s.nextId();
                s.send(encode.publish({ topic: mqttTopic(topic, id), payload: bytes, qos: 1, retain: true, id: n }));
                await s.wait((p) => p.type === 'puback' && p.id === n);
            });
            return id;
        },
        // Niente cursore: ciò che si legge si cancella dal broker, e scartare gli id «vecchi» perderebbe i messaggi
        // di un mittente il cui orologio è stato corretto all'indietro. I doppioni li scartano casella e anti-replay.
        async fetchNew(topic) { return (await relay.fetchMany([topic])).get(topic); },
        // Più argomenti con UNA connessione (meno attese e meno traffico verso il broker): Map argomento -> [{id, data}].
        async fetchMany(topics) {
            if (!topics.every((t) => TOPIC_RE.test(t))) throw new Error('topic non valido');
            const out = new Map(topics.map((t) => [t, []]));
            for (let i = 0; i < topics.length; i += PER_CONNECTION) await readSome(topics.slice(i, i + PER_CONNECTION), out);
            return out;
        },
        // Il servizio CONSERVA i messaggi? Un broker pubblico può smettere di farlo pur confermando ogni invio (visto con EMQX):
        // allora nulla arriverebbe mai. Si prova con un messaggio a perdere, su un argomento casuale.
        async check() {
            const topic = b64u.enc(randomBytes(32));
            await relay.put(topic, randomBytes(8));
            if (!(await relay.fetchNew(topic)).length) {
                throw new Error('Il servizio di scambio non conserva i messaggi, quindi non arriverebbero mai al paziente.');
            }
        },
    };
    return relay;
};
