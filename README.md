# NOKK Avatar 3D

Avatar anime in 3D nel browser che parla con te: si muove, muove la bocca e cambia
espressione mentre risponde con la voce del browser. Il cervello è **NOKK**: il sito
usa le rotte API esistenti del server NOKK e non modifica il server.

Il sito è statico: solo HTML, CSS e JavaScript, nessun build. Si pubblica su GitHub
Pages così com'è.

## Cosa fa

- Avatar **VRM** disegnato con [three.js](https://threejs.org) e
  [@pixiv/three-vrm](https://github.com/pixiv/three-vrm) da CDN.
- Trascina per ruotare, rotellina o pizzico per lo zoom, tasto destro o due dita
  per spostare la telecamera.
- Quattro inquadrature con un clic: **Testa**, **Testa e spalle**, **Mezzo busto**,
  **Figura intera**. Dopo puoi spostare e zoomare come vuoi.
- Pannello **Impostazioni** con indirizzo del server NOKK e chiave API, salvati in
  `localStorage`.
- Chat con NOKK: scrivi, oppure **tieni premuto il microfono** e parla in italiano
  (riconoscimento vocale del browser).
- La risposta compare in un fumetto, viene letta dalla sintesi vocale italiana del
  browser e la bocca si muove con l'espressione che cambia.
- **Fai parlare NOKK**: frase di prova, per vedere il lipsync anche senza server.
- Avatar personale: carica un tuo `.vrm` dalle impostazioni. Resta salvato sul
  dispositivo (IndexedDB).
- Aspetto personalizzabile: colore accento dell’interfaccia, tinta dell’avatar,
  accessori (cappello, occhiali) e rotazione automatica, salvati in locale.
- Fondale nero (predefinito) e animazioni: respiro, testa, braccia e gesti
  mentre parla, oltre a bocca, sguardo ed espressioni. Poses morbide per saluto,
  pensiero, ascolto e parola, con transizioni fluide anche su modelli esterni.
  I movimenti hanno inerzia e non si ripetono uguali; gli occhi seguono la
  telecamera.
- Responsive: cellulare e desktop.

## Avvio locale

Il sito usa moduli JavaScript (`js/app.js`), quindi va aperto da un server HTTP: un
doppio clic su `index.html` non basta.

```bash
git clone https://github.com/MrFranz2010/nokk-avatar.git
cd nokk-avatar
python3 -m http.server 8000
```

Apri <http://127.0.0.1:8000>.

Il file `assets/nokk.vrm` pesa circa 11 MB: la prima apertura richiede qualche
secondo.

## Collegare NOKK

1. Premi **Impostazioni** in alto a destra.
2. Scrivi l'indirizzo del server, per esempio `http://127.0.0.1:8000` per un NOKK
   locale o `https://nokk.example.com` per uno pubblico.
3. Se il server richiede una chiave API, incollala nel campo **Chiave API**.
4. Premi **Salva**.

Come funziona la richiesta (uguale al client `nokk-cli`):

- **Con chiave API**: `POST /api/v1/chat` con intestazione `X-API-Key`, poi
  `GET /api/v1/jobs/<id>` finché lo stato è `complete`.
- **Senza chiave**: `POST /api/chat` e `GET /api/jobs/<id>`, comodo su un NOKK
  locale.
- Il corpo della richiesta è `{ "messages": [{ "role": "system" | "user" | "assistant", "content": "..." }] }`.
  Il campo `personalita` di `js/config.js` viene mandato come messaggio `system`.
- La risposta arriva nel campo `reply` del job.

Se il server non risponde, il sito passa alla **modalità demo** e usa la frase di
prova, così il lipsync si vede lo stesso.

### CORS

La pagina parla con il server da un altro indirizzo. Se il browser blocca la
richiesta, il server NOKK deve permettere la tua origine. Il server NOKK non va
modificato per questo progetto: usa un server che esponga già `Access-Control-Allow-Origin`
(o un proxy). In locale, con chiave vuota e stesso host, non c'è problema.

## Personalizzare

Tutto in `js/config.js`:

| Campo | Cosa fa |
|---|---|
| `nome` | Nome mostrato nel sito. |
| `personalita` | Testo mandato a NOKK come messaggio `system`. |
| `avatar` | Percorso del file `.vrm` predefinito. |
| `inquadratura` | `mezzo-busto` (dalla testa alla vita) o `figura-intera`. |
| `fondale` | `nero` (predefinito), `aurora`, `notte`, `tramonto` o `chiaro`. |
| `voce` | Lingua, velocità e tonalità della sintesi vocale. |
| `fraseDemo` | Frase del pulsante "Fai parlare NOKK". |

Per cambiare il fondale a mano: `css/style.css`, classi `body.fondale-*`.

Per usare un tuo avatar in modo permanente: sostituisci `assets/nokk.vrm`, oppure
carica il file dalla pagina (resta sul dispositivo, non viene toccato il repository).

## Il tuo avatar personale

Puoi usare qualsiasi personaggio anime esportato in `.vrm` (per esempio da
[VRoid Studio](https://vroid.com/studio), gratuito). Il sito non include avatar di
personaggi protetti da copyright: ognuno carica il proprio file.

1. Premi **Impostazioni**.
2. In **Il tuo avatar (.vrm)** scegli il file.
3. Il sito lo carica subito e lo salva nel browser (IndexedDB). Alla prossima
   apertura lo ritrova.
4. **Torna all'avatar predefinito** ripristina il file del repository.

Il file resta sul tuo dispositivo: non viene caricato su nessun server. Funzionano
sia VRM 0.x sia VRM 1.0.

Su iPad il campo non ha un filtro di estensione: scegli il file da **File** o
**iCloud Drive**. Se un file non è un VRM, il sito lo dice e non lo salva.

L'inquadratura iniziale è a mezzo busto (dalla testa alla vita). Per partire dalla
figura intera cambia `inquadratura` in `js/config.js`. Gli altri pulsanti della
pagina funzionano con qualsiasi avatar.

## GitHub Pages

Il sito è già pronto per GitHub Pages sul branch `main`:

1. Repository → **Settings** → **Pages**.
2. **Source**: *Deploy from a branch*; **Branch**: `main`, cartella `/ (root)`.
3. Salva e attendi un minuto. Il sito appare su
   <https://mrfranz2010.github.io/nokk-avatar/>.

Il file `.nojekyll` evita l'elaborazione di Jekyll.

## Verificato

- Avatar visibile, trascinamento e zoom funzionanti.
- Fondale nero, senza bordi tra scena e pagina.
- Bocca, testa e braccia in movimento durante la frase di prova (fotogrammi
  diversi).
- Caricamento di un file `.vrm` dal pannello: l'avatar cambia e resta salvato dopo
  il ricaricamento. Un file che non è un VRM viene rifiutato.
- Pannello impostazioni che si apre e si chiude.
- Nessun errore in console al caricamento.
- Layout desktop (1024×692), tablet (820×1180) e cellulare (390×844).
- Il flusso chat è stato provato con un server NOKK simulato locale (POST chat,
  attesa del job, risposta nel fumetto). Non è stato provato con un server NOKK reale.

## Crediti e licenza

- Progetto ispirato a [riko_project](https://github.com/rayenfeng/riko_project) di
  Rayen (MIT).
- Avatar di esempio: `VRM1_Constraint_Twist_Sample` di [pixiv Inc.](https://github.com/pixiv/three-vrm), licenza MIT.
- three.js (MIT), @pixiv/three-vrm (MIT).
- Codice di questo progetto: [MIT](LICENSE).
