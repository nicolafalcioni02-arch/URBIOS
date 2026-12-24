// I piani di un paziente → byte compressi da mettere nei QR o nel messaggio. PURO (nessuna rete, niente scritto in archivio).
// L'identità del piano sul telefono si ricava da paziente + visita/scheda: ristampando, si aggiorna invece di raddoppiare.
import { hkdfSha256 } from '../crypto/kdf.js';
import { b64u, utf8 } from '../crypto/bytes.js';
import { documentoDaPiano } from '../documents/daPiano.js';
import { buildParti } from '../documents/outgoing.js';
import { impacchetta } from './formato.js';
import { vociScambio } from '../scambio/perPiano.js';
import tabella from '../../patient/data/micro.js';

const DI_SERIE = new Map(tabella);
const MAX_PARTE = 60 * 1024;
const sigla = (testo) => 'c1.' + b64u.enc(hkdfSha256(utf8(testo), { purpose: 'offline/docid', length: 16 }));

// `piani` = [{ kind, source }] come in documents/daPiano.js
export const messaggiDi = ({ db, patient, piani, now = Date.now() }) => piani.flatMap(({ kind, source }) => {
    const doc = documentoDaPiano({ db, patient, kind, source });
    // le vitamine degli alimenti di serie le ha già il telefono: nel QR restano solo quelle di ricette e alimenti tuoi
    if (doc.body.micro) {
        const tue = doc.body.micro.filter((x) => DI_SERIE.get(x.n) !== x.v);
        if (tue.length) doc.body.micro = tue; else delete doc.body.micro;
    }
    const chiave = `${patient.id}|${kind}|${kind === 'diet' ? source.visit.id : source.id}`;
    const link = { docId: sigla(chiave), parti: Array.from({ length: 39 }, (_, i) => sigla(`${chiave}|${i + 1}`)) };
    return buildParti({ doc, link, maxBytes: MAX_PARTE, now }).msgs;
});

export const preparaPiani = async (dati) => impacchetta([...messaggiDi(dati), ...(await vociScambio(dati))]);
