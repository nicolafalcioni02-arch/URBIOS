// Sceglie il trasporto dall'indirizzo: https:// ⇒ cassetta HTTP (relayClient); wss:// ⇒ broker MQTT (mqttRelay);
// più wss:// separati da spazio ⇒ tutti insieme (multiRelay).
// Stessa interfaccia: put(topic, bytes) / fetchNew(topic, after) / health(). Il resto del sistema non sa quale sia.
import { b64u } from '../crypto/bytes.js';
import { randomBytes } from '../crypto/random.js';
import { createRelayClient } from './relayClient.js';
import { createMqttRelay } from './mqtt/mqttRelay.js';
import { createMultiRelay } from './multiRelay.js';
import { splitRelay, hostOf, isRelayUrl } from './urls.js';
import { maxMessageOf } from './services.js';

export { isRelayUrl };

export const createTransport = ({ url, fetchImpl, WebSocketImpl, now }) => {
    const urls = splitRelay(url);
    const one = (u) => (u.startsWith('wss://') ? createMqttRelay({ url: u, WebSocketImpl, now, maxMessageBytes: maxMessageOf(u) }) : createRelayClient({ baseUrl: u, fetchImpl }));
    if (urls.length > 1) return createMultiRelay(urls.map((u) => ({ host: hostOf(u), relay: one(u) })), { now });
    const relay = one(urls[0]);
    // prova reale: scrive e rilegge (broker), oppure interroga un argomento a caso (cassetta HTTP)
    const probe = () => (relay.check ? relay.check() : relay.fetchNew(b64u.enc(randomBytes(32))));
    return Object.assign(relay, { health: async () => [{ host: hostOf(urls[0]), ok: await probe().then(() => true, () => false) }] });
};
