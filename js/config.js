/* NOKK Avatar - configurazione.
 *
 * Cambia qui il nome, la personalità, il modello e il fondale.
 * Questo file viene letto da js/app.js: non serve compilare nulla.
 */
window.NOKK_CONFIG = {
  // Nome mostrato nel sito e usato nei messaggi di stato.
  nome: 'NOKK',

  // Personalità inviata a NOKK come messaggio di sistema.
  personalita:
    'Sei NOKK, un assistente italiano simpatico e sintetico. ' +
    'Rispondi in italiano, con frasi brevi e chiare, adatte alla voce. ' +
    'Non usare elenchi lunghi né markdown: chi ti ascolta deve capire subito.',

  // Percorso dell'avatar VRM. Puoi sostituire il file con il tuo.
  avatar: 'assets/nokk.vrm',

  // Inquadratura: 'mezzo-busto' (dalla testa alla vita) o 'figura-intera'.
  inquadratura: 'mezzo-busto',

  // Fondale: nero, aurora, notte, tramonto, chiaro (vedi css/style.css).
  fondale: 'nero',

  // Voce del browser (sintesi vocale, nessuna chiave esterna).
  voce: {
    lingua: 'it-IT',
    velocita: 1,
    tonalita: 1.05,
  },

  // Frase usata dal pulsante "Fai parlare NOKK" e in modalità demo.
  fraseDemo:
    'Ciao! Sono NOKK. Il server non risponde, quindi ti parlo in modalità demo: ' +
    'guarda la mia bocca muoversi mentre parlo!',
};
