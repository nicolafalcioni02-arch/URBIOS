# persist/
**Fa:** salva e riapre lo stato dell'app paziente (documenti, diario, scambio) **solo cifrato** (AES-256-GCM; AAD = nome + generazione).
**Non fa:** non gestisce passphrase né chiave dati; non decide la UI.
File: `stateBox.js` (blob cifrato con generazione), `persistence.js` (`save`/`load`/`wipe`), `kv.js` (`memoryKv` per i test, `idbKv` per il browser).
Parti salvate da versioni precedenti e non più usate vengono ignorate.
**Limiti:** un ripristino di blob e àncora vecchi insieme non si vede. Azzeramento della memoria best effort.
