/* NOKK Avatar - scena 3D, voce, chat con NOKK.
 *
 * Nessun build: il browser carica questo modulo direttamente.
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';

const CONFIG = Object.assign(
  {
    nome: 'NOKK',
    personalita: '',
    avatar: 'assets/nokk.vrm',
    fondale: 'aurora',
    voce: { lingua: 'it-IT', velocita: 1, tonalita: 1 },
    fraseDemo: 'Ciao! Sono NOKK.',
  },
  window.NOKK_CONFIG || {},
);

const CHIAVE_IMPOSTAZIONI = 'nokk-avatar:impostazioni';
const CHIAVE_ASPETTO = 'nokk-avatar:aspetto';
const DB_NOME = 'nokk-avatar';
const DB_NEGOZIO = 'file';
const DB_VRM = 'vrm';
const ATTESA_JOB_MS = 120000;
const INTERVALLO_JOB_MS = 1200;

const elementoScena = document.getElementById('scena');
const campoTesto = document.getElementById('testo');
const moduloChat = document.getElementById('modulo-chat');
const pulsanteMicrofono = document.getElementById('microfono');
const pulsanteDemo = document.getElementById('demo');
const fumetto = document.getElementById('fumetto');
const fumettoTesto = document.getElementById('fumetto-testo');
const areaStato = document.getElementById('stato');
const impostazioni = document.getElementById('impostazioni');
const campoServer = document.getElementById('server');
const campoChiave = document.getElementById('chiave');
const campoFileVrm = document.getElementById('file-vrm');
const notaVrm = document.getElementById('nota-vrm');
const pulsanteRimuoviVrm = document.getElementById('rimuovi-vrm');
const campoColoreAccento = document.getElementById('colore-accento');
const campoColoreAvatar = document.getElementById('colore-avatar');
const campoAccCappello = document.getElementById('acc-cappello');
const campoAccOcchiali = document.getElementById('acc-occhiali');
const campoRotazioneAuto = document.getElementById('rotazione-auto');

document.getElementById('nome-avatar').textContent = CONFIG.nome;
document.title = `${CONFIG.nome} · Avatar 3D`;
document.body.classList.add(`fondale-${CONFIG.fondale || 'aurora'}`);

/* ── Scena ──────────────────────────────────────────────────────────── */

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(elementoScena.clientWidth, elementoScena.clientHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
elementoScena.appendChild(renderer.domElement);

const scena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  30,
  elementoScena.clientWidth / elementoScena.clientHeight || 1,
  0.1,
  30,
);
camera.position.set(0, 1.35, 2.6);

scena.add(new THREE.HemisphereLight(0xffffff, 0x8899bb, 2.1));

const lucePrincipale = new THREE.DirectionalLight(0xffffff, 2.2);
lucePrincipale.position.set(1.4, 2.6, 2.2);
scena.add(lucePrincipale);

const luceRiempimento = new THREE.DirectionalLight(0xbfd4ff, 0.9);
luceRiempimento.position.set(-2, 1.4, -1.6);
scena.add(luceRiempimento);

const controlli = new OrbitControls(camera, renderer.domElement);
controlli.target.set(0, 1.3, 0);
controlli.enablePan = true;
controlli.screenSpacePanning = true;
controlli.panSpeed = 0.9;
controlli.enableDamping = true;
controlli.dampingFactor = 0.08;
controlli.minDistance = 0.25;
controlli.maxDistance = 8;
controlli.minPolarAngle = 0.2;
controlli.maxPolarAngle = 2.6;
controlli.rotateSpeed = 0.7;
controlli.autoRotateSpeed = 1.2;
controlli.mouseButtons = {
  LEFT: THREE.MOUSE.ROTATE,
  MIDDLE: THREE.MOUSE.DOLLY,
  RIGHT: THREE.MOUSE.PAN,
};
controlli.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
controlli.addEventListener('start', () => {
  transizione = null;
});
controlli.update();

function adattaDimensioni() {
  const larghezza = elementoScena.clientWidth;
  const altezza = elementoScena.clientHeight;
  if (!larghezza || !altezza) return;
  camera.aspect = larghezza / altezza;
  camera.updateProjectionMatrix();
  renderer.setSize(larghezza, altezza);
}

if (typeof ResizeObserver === 'function') {
  new ResizeObserver(adattaDimensioni).observe(elementoScena);
} else {
  window.addEventListener('resize', adattaDimensioni);
}

/* ── Avatar ─────────────────────────────────────────────────────────── */

const caricatore = new GLTFLoader();
caricatore.register((parser) => new VRMLoaderPlugin(parser));

let vrm = null;
let ossa = {};
let basiOssa = {};
let urlAvatarLocale = null;
let scalaAvatar = 1;
let transizione = null;
let vistaAttuale = 'busto';

const pulsantiVista = document.querySelectorAll('[data-vista]');

function aggiornaPulsantiVista() {
  pulsantiVista.forEach((pulsante) => {
    const attivo = pulsante.dataset.vista === vistaAttuale;
    pulsante.classList.toggle('attivo', attivo);
    pulsante.setAttribute('aria-pressed', attivo ? 'true' : 'false');
  });
}

function espressione(nome, valore) {
  const gestore = vrm && vrm.expressionManager;
  if (!gestore) return;
  if (typeof gestore.getExpression === 'function' && !gestore.getExpression(nome)) return;
  gestore.setValue(nome, Math.max(0, Math.min(1, valore)));
}

function puntoOsso(nome, altezzaPredefinita) {
  const osso = ossa[nome];
  const punto = new THREE.Vector3(0, altezzaPredefinita, 0);
  if (osso) osso.getWorldPosition(punto);
  return punto;
}

function calcolaVista(nome) {
  const testa = puntoOsso('head', 1.5);
  const scala = scalaAvatar;

  if (nome === 'testa') {
    return {
      bersaglio: new THREE.Vector3(testa.x, testa.y + 0.04 * scala, testa.z),
      distanza: 0.72 * scala,
    };
  }
  if (nome === 'spalle') {
    return {
      bersaglio: new THREE.Vector3(testa.x, testa.y - 0.1 * scala, testa.z),
      distanza: 1.22 * scala,
    };
  }
  if (nome === 'figura') {
    return {
      bersaglio: new THREE.Vector3(0, testa.y * 0.56, 0),
      distanza: testa.y * 2.45,
    };
  }
  return {
    bersaglio: new THREE.Vector3(0, testa.y * 0.72, 0),
    distanza: testa.y * 1.65,
  };
}

function cameraVerso(vista) {
  return vista.bersaglio.clone().add(new THREE.Vector3(0, 0, vista.distanza));
}

function inquadra(modello) {
  const testa = modello.humanoid.getNormalizedBoneNode('head');
  const punto = new THREE.Vector3();
  if (testa) testa.getWorldPosition(punto);
  const altezzaTesta = punto.y || 1.5;
  scalaAvatar = altezzaTesta / 1.55;

  vistaAttuale = CONFIG.inquadratura === 'figura-intera' ? 'figura' : 'busto';
  const vista = calcolaVista(vistaAttuale);
  camera.position.copy(cameraVerso(vista));
  controlli.target.copy(vista.bersaglio);
  controlli.minDistance = 0.18 * scalaAvatar;
  controlli.maxDistance = altezzaTesta * 4;
  controlli.update();
  aggiornaPulsantiVista();
}

function animaVista(nome) {
  if (!vrm) return;
  const vista = calcolaVista(nome);
  const posizione = cameraVerso(vista);
  transizione = {
    inizio: performance.now(),
    durata: 480,
    daPosizione: camera.position.clone(),
    aPosizione: posizione,
    daBersaglio: controlli.target.clone(),
    aBersaglio: vista.bersaglio,
  };
  vistaAttuale = nome;
  controlli.minDistance = Math.min(vista.distanza * 0.3, controlli.minDistance);
  aggiornaPulsantiVista();
}

function aggiornaTransizione() {
  if (!transizione) return;
  const t = Math.min(1, (performance.now() - transizione.inizio) / transizione.durata);
  const k = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  camera.position.lerpVectors(transizione.daPosizione, transizione.aPosizione, k);
  controlli.target.lerpVectors(transizione.daBersaglio, transizione.aBersaglio, k);
  if (t >= 1) transizione = null;
}

pulsantiVista.forEach((pulsante) => {
  pulsante.addEventListener('click', () => animaVista(pulsante.dataset.vista));
});

async function caricaAvatar(url) {
  const gltf = await caricatore.loadAsync(url);
  const modello = gltf.userData.vrm;
  if (!modello) throw new Error('Il file non è un avatar VRM valido.');

  if (vrm) {
    scena.remove(vrm.scene);
    VRMUtils.deepDispose(vrm.scene);
  }

  VRMUtils.rotateVRM0(modello);
  scena.add(modello.scene);
  vrm = modello;

  if (modello.lookAt) modello.lookAt.target = camera;

  const braccio = modello.meta && modello.meta.metaVersion === '0' ? -1.3 : 1.3;
  ossa = {};
  basiOssa = {};
  rotCorrenti = {};
  esprCorrenti = { happy: 0, surprised: 0, relaxed: 0 };
  const nomiOssa = [
    'hips', 'spine', 'chest', 'neck', 'head',
    'leftShoulder', 'rightShoulder',
    'leftUpperArm', 'rightUpperArm', 'leftLowerArm', 'rightLowerArm',
  ];
  for (const nome of nomiOssa) {
    ossa[nome] = modello.humanoid.getNormalizedBoneNode(nome) || null;
  }
  if (ossa.leftUpperArm) ossa.leftUpperArm.rotation.z = -braccio;
  if (ossa.rightUpperArm) ossa.rightUpperArm.rotation.z = braccio;
  for (const nome of nomiOssa) {
    if (ossa[nome]) basiOssa[nome] = ossa[nome].rotation.clone();
  }

  // Accessori semplici attaccati alla testa (scalati sul modello).
  const accessori = { cappello: null, occhiali: null };
  if (ossa.head) {
    const gruppoCappello = new THREE.Group();
    const falda = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.14, 0.02, 24),
      new THREE.MeshStandardMaterial({ color: 0x3a2a1a }),
    );
    falda.position.y = 0.12 * scalaAvatar;
    const cupola = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x2a1a0a }),
    );
    cupola.position.y = 0.13 * scalaAvatar;
    gruppoCappello.add(falda, cupola);
    gruppoCappello.visible = false;
    ossa.head.add(gruppoCappello);
    accessori.cappello = gruppoCappello;

    const gruppoOcchiali = new THREE.Group();
    const matOcchiali = new THREE.MeshStandardMaterial({ color: 0x111111 });
    const lenteGeo = new THREE.TorusGeometry(0.035, 0.004, 8, 24);
    const lente1 = new THREE.Mesh(lenteGeo, matOcchiali);
    lente1.position.set(-0.04 * scalaAvatar, 0.02 * scalaAvatar, 0.06 * scalaAvatar);
    const lente2 = new THREE.Mesh(lenteGeo, matOcchiali);
    lente2.position.set(0.04 * scalaAvatar, 0.02 * scalaAvatar, 0.06 * scalaAvatar);
    const ponte = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.08, 8), matOcchiali);
    ponte.rotation.z = Math.PI / 2;
    ponte.position.set(0, 0.02 * scalaAvatar, 0.06 * scalaAvatar);
    gruppoOcchiali.add(lente1, lente2, ponte);
    gruppoOcchiali.visible = false;
    ossa.head.add(gruppoOcchiali);
    accessori.occhiali = gruppoOcchiali;
  }
  modello.scene.userData.accessori = accessori;

  inquadra(modello);
}

/* ── Voce e bocca ───────────────────────────────────────────────────── */

const orologio = new THREE.Clock();
const statoVoce = { attivo: false, inizio: 0, durata: 0, fine: 0, feliceFino: 0 };
let bocca = 0;
let timerVoce = 0;
let vociDisponibili = [];

function caricaVoci() {
  if (!('speechSynthesis' in window)) return;
  vociDisponibili = window.speechSynthesis.getVoices() || [];
}

if ('speechSynthesis' in window) {
  caricaVoci();
  window.speechSynthesis.addEventListener('voiceschanged', caricaVoci);
}

function scegliVoce(lingua) {
  const base = (lingua || 'it-IT').split('-')[0];
  return (
    vociDisponibili.find((v) => v.lang === lingua) ||
    vociDisponibili.find((v) => v.lang.replace('_', '-').toLowerCase().startsWith(base)) ||
    null
  );
}

function mostraFumetto(testo) {
  fumettoTesto.textContent = testo;
  fumetto.hidden = false;
}

function fineParlato() {
  if (!statoVoce.attivo) return;
  statoVoce.attivo = false;
  statoVoce.feliceFino = orologio.elapsedTime + 1.6;
  window.clearTimeout(timerVoce);
}

function parla(testo, opzioni = {}) {
  const frase = String(testo || '').trim();
  if (!frase) return;

  fermaVoce();
  mostraFumetto(frase);

  const parole = frase.split(/\s+/).length;
  const velocita = CONFIG.voce.velocita || 1;
  const durata = Math.min(40, Math.max(1.6, parole / (2.7 * velocita)));

  statoVoce.attivo = true;
  statoVoce.inizio = orologio.elapsedTime;
  statoVoce.durata = durata;
  statoVoce.feliceFino = 0;
  statoVoce.espressione = opzioni.espressione || 'auto';

  if ('speechSynthesis' in window) {
    const messaggio = new SpeechSynthesisUtterance(frase);
    const lingua = CONFIG.voce.lingua || 'it-IT';
    messaggio.lang = lingua;
    const voce = scegliVoce(lingua);
    if (voce) messaggio.voice = voce;
    messaggio.rate = velocita;
    messaggio.pitch = CONFIG.voce.tonalita || 1;
    messaggio.volume = 1;
    messaggio.onend = fineParlato;
    messaggio.onerror = fineParlato;
    window.speechSynthesis.speak(messaggio);
  } else {
    mostraStato('La sintesi vocale non è disponibile: l’avatar muove la bocca senza audio.', 'errore');
  }

  timerVoce = window.setTimeout(fineParlato, (durata + 1.5) * 1000);
}

function fermaVoce() {
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch (_) {
      /* ignora */
    }
  }
  statoVoce.attivo = false;
  window.clearTimeout(timerVoce);
}

function aggiornaBocca(dt, tempo) {
  let obiettivo = 0;

  if (statoVoce.attivo && tempo - statoVoce.inizio < statoVoce.durata + 0.6) {
    const onda =
      Math.sin(tempo * 12.7) * 0.5 +
      Math.sin(tempo * 19.3 + 1.1) * 0.3 +
      Math.sin(tempo * 6.4 + 2.2) * 0.2;
    obiettivo = 0.14 + 0.7 * Math.max(0, onda);
  } else if (statoVoce.attivo) {
    fineParlato();
  }

  bocca += (obiettivo - bocca) * Math.min(1, dt * 16);
  espressione('aa', bocca);
  espressione('oh', bocca * 0.22);

  aggiornaBattito(tempo);
}

let gesto = 0;
let rotCorrenti = {};
let esprCorrenti = { happy: 0, surprised: 0, relaxed: 0 };
let prossimoBattito = 1.5;
let inizioBattito = -1;
let finoSaluto = 0;
let statoAnimazione = 'idle';
let microfonoInAscolto = false;

function aggiornaBattito(tempo) {
  if (tempo >= prossimoBattito) {
    inizioBattito = tempo;
    prossimoBattito = tempo + 2 + Math.random() * 4.5;
  }
  const durata = 0.13;
  const fase = tempo - inizioBattito;
  const chiusura = fase >= 0 && fase < durata ? Math.sin((fase / durata) * Math.PI) : 0;
  espressione('blink', chiusura);
}

function onde(tempo, seme) {
  return (
    Math.sin(tempo * 0.63 + seme) * 0.55 +
    Math.sin(tempo * 1.27 + seme * 1.7) * 0.3 +
    Math.sin(tempo * 2.11 + seme * 2.9) * 0.15
  );
}

function calcolaPose(stato, tempo) {
  const ossa = {};
  const espr = { happy: 0, surprised: 0, relaxed: 0 };

  if (stato === 'idle') {
    ossa.neck = { x: Math.sin(tempo * 1.0) * 0.008, y: onde(tempo * 0.6, 1.4) * 0.04, z: onde(tempo * 0.4, 3.1) * 0.02 };
    ossa.head = { x: onde(tempo * 0.5, 6.2) * 0.03, y: onde(tempo * 0.38, 1.9) * 0.1, z: onde(tempo * 0.44, 2.7) * 0.04 };
    espr.happy = 0.05;
    espr.relaxed = 0.25;
  } else if (stato === 'saluto') {
    ossa.rightUpperArm = { x: 0.05, y: 0, z: -1.25 };
    ossa.rightLowerArm = { x: 0.25, y: 0, z: 0 };
    ossa.neck = { x: 0, y: 0.06, z: 0 };
    ossa.head = { x: 0, y: 0.12 * Math.sin(tempo * 3.2), z: 0 };
    espr.happy = 0.8;
    espr.surprised = 0.05;
  } else if (stato === 'pensiero') {
    ossa.head = { x: 0.06, y: 0.14, z: 0.08 };
    ossa.neck = { x: 0.03, y: 0.07, z: 0.04 };
    ossa.rightUpperArm = { x: 0.35, y: 0, z: -0.55 };
    ossa.rightLowerArm = { x: 1.05, y: 0, z: 0 };
    espr.happy = 0;
    espr.relaxed = 0.1;
  } else if (stato === 'ascolto') {
    ossa.head = { x: 0.02, y: -0.06, z: 0.04 };
    ossa.neck = { x: 0.01, y: -0.03, z: 0.02 };
    espr.happy = 0.18;
    espr.surprised = 0.06;
  } else if (stato === 'parla') {
    espr.happy = 0.35 + 0.15 * Math.sin(tempo * 1.6);
    espr.surprised = 0.35 * Math.max(0, Math.sin(tempo * 0.9 - 0.4));
  }
  return { ossa, espr };
}

function ruota(nome, x, y, z, dt, velocita = 6) {
  const osso = ossa[nome];
  const base = basiOssa[nome];
  if (!osso || !base) return;
  const corrente = rotCorrenti[nome] || (rotCorrenti[nome] = { x: 0, y: 0, z: 0 });
  const k = Math.min(1, dt * velocita);
  corrente.x += (x - corrente.x) * k;
  corrente.y += (y - corrente.y) * k;
  corrente.z += (z - corrente.z) * k;
  osso.rotation.set(base.x + corrente.x, base.y + corrente.y, base.z + corrente.z);
}

function aggiornaCorpo(dt, tempo) {
  if (!vrm) return;

  let nuovoStato = 'idle';
  if (statoVoce.attivo) nuovoStato = 'parla';
  else if (occupato) nuovoStato = 'pensiero';
  else if (microfonoInAscolto) nuovoStato = 'ascolto';
  else if (tempo < finoSaluto) nuovoStato = 'saluto';
  statoAnimazione = nuovoStato;

  const bersaglio = statoVoce.attivo ? 1 : 0;
  gesto += (bersaglio - gesto) * Math.min(1, dt * 1.8);

  const enfasi = gesto * (0.45 + bocca * 0.95);
  const pose = calcolaPose(statoAnimazione, tempo);

  const respiro = Math.sin(tempo * 1.25);
  const lento = onde(tempo, 0.4);
  const lento2 = onde(tempo * 0.85, 2.3);
  const micro = onde(tempo * 1.6, 5.1);

  const po = (nome) => (pose.ossa[nome] || {});

  ruota('hips', 0 + (po('hips').x || 0), lento * 0.05 + (po('hips').y || 0), lento2 * 0.02 + (po('hips').z || 0), dt, 3);
  ruota('spine', respiro * 0.012 + micro * 0.008 + (po('spine').x || 0), lento * 0.045 + (po('spine').y || 0), lento2 * 0.02 + (po('spine').z || 0), dt, 4);
  ruota('chest', respiro * 0.02 + micro * 0.008 + (po('chest').x || 0), lento * 0.025 + (po('chest').y || 0), lento2 * 0.012 + (po('chest').z || 0), dt, 5);

  const spallaEnfasi = statoAnimazione === 'parla' ? enfasi : 0;
  ruota('leftShoulder', (po('leftShoulder').x || 0), (po('leftShoulder').y || 0), -spallaEnfasi * 0.05 + (po('leftShoulder').z || 0), dt, 6);
  ruota('rightShoulder', (po('rightShoulder').x || 0), (po('rightShoulder').y || 0), spallaEnfasi * 0.05 + (po('rightShoulder').z || 0), dt, 6);

  ruota(
    'neck',
    respiro * 0.012 + (po('neck').x || 0),
    onde(tempo * 0.6, 1.4) * 0.05 + (po('neck').y || 0),
    onde(tempo * 0.4, 3.1) * 0.025 + (po('neck').z || 0),
    dt,
    5,
  );

  let headX = onde(tempo * 0.5, 6.2) * 0.035 + (po('head').x || 0);
  let headY = onde(tempo * 0.38, 1.9) * 0.12 + (po('head').y || 0);
  let headZ = onde(tempo * 0.44, 2.7) * 0.05 + (po('head').z || 0);
  if (statoAnimazione === 'parla') {
    headX += enfasi * (0.015 + 0.05 * Math.max(0, Math.sin(tempo * 3.3)));
    headY += enfasi * 0.06 * onde(tempo * 0.9, 4.4);
  }
  ruota('head', headX, headY, headZ, dt, 6);

  const braccioEnfasi = statoAnimazione === 'parla' ? enfasi : 0;
  ruota(
    'leftUpperArm',
    0.03 + braccioEnfasi * (0.07 + 0.09 * Math.max(0, onde(tempo * 1.1, 0.9))) + micro * 0.02 + (po('leftUpperArm').x || 0),
    0 + (po('leftUpperArm').y || 0),
    braccioEnfasi * 0.05 * onde(tempo * 0.8, 3.6) + (po('leftUpperArm').z || 0),
    dt,
    5,
  );
  ruota(
    'rightUpperArm',
    0.03 + braccioEnfasi * (0.07 + 0.09 * Math.max(0, onde(tempo * 1.1 + 1.7, 2.2))) + micro * 0.02 + (po('rightUpperArm').x || 0),
    0 + (po('rightUpperArm').y || 0),
    -braccioEnfasi * 0.05 * onde(tempo * 0.8, 4.9) + (po('rightUpperArm').z || 0),
    dt,
    5,
  );
  ruota('leftLowerArm', 0.06 + braccioEnfasi * (0.1 + 0.1 * Math.max(0, onde(tempo * 1.3, 1.2))) + (po('leftLowerArm').x || 0), 0, 0, dt, 6);
  ruota('rightLowerArm', 0.06 + braccioEnfasi * (0.1 + 0.1 * Math.max(0, onde(tempo * 1.3 + 1.1, 3.3))) + (po('rightLowerArm').x || 0), 0, 0, dt, 6);

  // Espressioni morbide con inerzia.
  const k = Math.min(1, dt * 4);
  esprCorrenti.happy += (pose.espr.happy - esprCorrenti.happy) * k;
  esprCorrenti.surprised += (pose.espr.surprised - esprCorrenti.surprised) * k;
  esprCorrenti.relaxed += (pose.espr.relaxed - esprCorrenti.relaxed) * k;

  let happyFinale = esprCorrenti.happy;
  if (!statoVoce.attivo && orologio.elapsedTime < statoVoce.feliceFino) {
    happyFinale = Math.max(happyFinale, 0.55);
  }
  espressione('happy', happyFinale);
  espressione('surprised', esprCorrenti.surprised);
  espressione('relaxed', esprCorrenti.relaxed);
}

renderer.setAnimationLoop(() => {
  const dt = Math.min(orologio.getDelta(), 0.05);
  const tempo = orologio.elapsedTime;
  aggiornaBocca(dt, tempo);
  aggiornaCorpo(dt, tempo);
  if (vrm) vrm.update(dt);
  aggiornaTransizione();
  controlli.update();
  renderer.render(scena, camera);
});

/* ── Stato e messaggi ───────────────────────────────────────────────── */

let timerStato = 0;

function mostraStato(testo, tipo = '') {
  areaStato.textContent = testo || '';
  areaStato.className = typeof tipo === 'string' ? `stato ${tipo}` : 'stato';
  window.clearTimeout(timerStato);
  if (testo && tipo !== 'errore') {
    timerStato = window.setTimeout(() => {
      areaStato.textContent = '';
    }, 6000);
  }
}

/* ── Impostazioni (localStorage) ────────────────────────────────────── */

function leggiImpostazioni() {
  try {
    const dati = JSON.parse(window.localStorage.getItem(CHIAVE_IMPOSTAZIONI) || '{}');
    return dati && typeof dati === 'object' ? dati : {};
  } catch (_) {
    return {};
  }
}

function scriviImpostazioni(valori) {
  try {
    window.localStorage.setItem(CHIAVE_IMPOSTAZIONI, JSON.stringify(valori));
  } catch (_) {
    mostraStato('Impossibile salvare le impostazioni sul dispositivo.', 'errore');
  }
}

/* ── Aspetto (colori, accessori) ────────────────────────────────────── */

function aspettoPredefinito() {
  return { accento: '#8b7dff', avatar: '#ffffff', cappello: false, occhiali: false, rotazioneAuto: false };
}

function leggiAspetto() {
  try {
    const dati = JSON.parse(window.localStorage.getItem(CHIAVE_ASPETTO) || '{}');
    return dati && typeof dati === 'object' ? Object.assign(aspettoPredefinito(), dati) : aspettoPredefinito();
  } catch (_) {
    return aspettoPredefinito();
  }
}

function scriviAspetto(valori) {
  try {
    window.localStorage.setItem(CHIAVE_ASPETTO, JSON.stringify(valori));
  } catch (_) {
    mostraStato('Impossibile salvare l’aspetto sul dispositivo.', 'errore');
  }
}

function scurisciColore(hex, fattore) {
  const c = String(hex || '#000000').replace('#', '');
  const r = Math.round(parseInt(c.slice(0, 2), 16) * fattore);
  const g = Math.round(parseInt(c.slice(2, 4), 16) * fattore);
  const b = Math.round(parseInt(c.slice(4, 6), 16) * fattore);
  const toHex = (n) => n.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function applicaAccento(hex) {
  const colore = hex || '#8b7dff';
  document.documentElement.style.setProperty('--accento', colore);
  document.documentElement.style.setProperty('--accento-scuro', scurisciColore(colore, 0.78));
}

function applicaTintAvatar(hex) {
  if (!vrm) return;
  const tint = new THREE.Color(hex || '#ffffff');
  vrm.scene.traverse((obj) => {
    if (!obj.isMesh) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m) => {
      if (!m || !m.color) return;
      if (!m.userData.baseColor) m.userData.baseColor = m.color.clone();
      m.color.copy(m.userData.baseColor).multiply(tint);
    });
  });
}

function applicaAccessori(aspetto) {
  if (!vrm || !vrm.scene.userData || !vrm.scene.userData.accessori) return;
  const acc = vrm.scene.userData.accessori;
  if (acc.cappello) acc.cappello.visible = !!aspetto.cappello;
  if (acc.occhiali) acc.occhiali.visible = !!aspetto.occhiali;
}

function applicaAspetto(aspetto) {
  const a = Object.assign(aspettoPredefinito(), aspetto || {});
  applicaAccento(a.accento);
  applicaTintAvatar(a.avatar);
  applicaAccessori(a);
  controlli.autoRotate = !!a.rotazioneAuto;
}

/* ── Avatar personale (IndexedDB) ───────────────────────────────────── */

function apriDatabase() {
  return new Promise((risolvi, rifiuta) => {
    const richiesta = window.indexedDB.open(DB_NOME, 1);
    richiesta.onupgradeneeded = () => {
      if (!richiesta.result.objectStoreNames.contains(DB_NEGOZIO)) {
        richiesta.result.createObjectStore(DB_NEGOZIO);
      }
    };
    richiesta.onsuccess = () => risolvi(richiesta.result);
    richiesta.onerror = () => rifiuta(richiesta.error);
  });
}

function conNegozio(modo, azione) {
  return apriDatabase().then(
    (db) =>
      new Promise((risolvi, rifiuta) => {
        const transazione = db.transaction(DB_NEGOZIO, modo);
        const negozio = transazione.objectStore(DB_NEGOZIO);
        const richiesta = azione(negozio);
        transazione.oncomplete = () => risolvi(richiesta && richiesta.result);
        transazione.onerror = () => rifiuta(transazione.error);
      }),
  );
}

const leggiAvatarSalvato = () => conNegozio('readonly', (n) => n.get(DB_VRM));
const salvaAvatarSalvato = (blob) => conNegozio('readwrite', (n) => n.put(blob, DB_VRM));
const cancellaAvatarSalvato = () => conNegozio('readwrite', (n) => n.delete(DB_VRM));

/* ── Client NOKK ────────────────────────────────────────────────────── */

function pulisciUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

async function chiediANokk(testo, impostazioniNokk) {
  const server = pulisciUrl(impostazioniNokk.server);
  const chiave = String(impostazioniNokk.chiave || '').trim();
  if (!server) throw new Error('indirizzo del server mancante');

  const conChiave = Boolean(chiave);
  const intestazioni = { Accept: 'application/json', 'Content-Type': 'application/json' };
  if (conChiave) intestazioni['X-API-Key'] = chiave;

  const messaggi = [];
  if (CONFIG.personalita) messaggi.push({ role: 'system', content: CONFIG.personalita });
  messaggi.push(...storico, { role: 'user', content: testo });

  const percorsoChat = conChiave ? '/api/v1/chat' : '/api/chat';

  let risposta;
  try {
    risposta = await fetch(`${server}${percorsoChat}`, {
      method: 'POST',
      headers: intestazioni,
      body: JSON.stringify({ messages: messaggi }),
      signal: AbortSignal.timeout(25000),
    });
  } catch (errore) {
    throw new Error(`server non raggiungibile (${server})`);
  }

  const avvio = await risposta.json().catch(() => ({}));
  if (!risposta.ok) {
    const dettaglio = avvio && avvio.error ? avvio.error : `HTTP ${risposta.status}`;
    throw new Error(dettaglio);
  }
  const idJob = avvio && avvio.job_id;
  if (typeof idJob !== 'string' || !idJob) throw new Error('il server non ha mandato un job_id');

  const percorsoJob = conChiave
    ? `/api/v1/jobs/${encodeURIComponent(idJob)}`
    : `/api/jobs/${encodeURIComponent(idJob)}`;

  const scadenza = Date.now() + ATTESA_JOB_MS;
  while (Date.now() < scadenza) {
    await pausa(INTERVALLO_JOB_MS);

    let rispostaJob;
    try {
      rispostaJob = await fetch(`${server}${percorsoJob}`, {
        headers: intestazioni,
        signal: AbortSignal.timeout(20000),
      });
    } catch (errore) {
      throw new Error('il server non risponde durante l’attesa');
    }

    const lavoro = await rispostaJob.json().catch(() => ({}));
    if (!rispostaJob.ok) {
      throw new Error(lavoro && lavoro.error ? lavoro.error : `HTTP ${rispostaJob.status}`);
    }

    if (lavoro.status === 'complete') {
      const rispostaTesto = typeof lavoro.reply === 'string' ? lavoro.reply.trim() : '';
      if (!rispostaTesto) throw new Error('risposta vuota');
      return rispostaTesto;
    }
    if (lavoro.status === 'failed' || lavoro.status === 'cancelled') {
      throw new Error(lavoro.error || 'attività interrotta');
    }
    if (lavoro.status === 'awaiting_approval') {
      throw new Error('il server chiede un’approvazione da un altro client');
    }
  }

  throw new Error('tempo scaduto in attesa della risposta');
}

function pausa(ms) {
  return new Promise((risolvi) => window.setTimeout(risolvi, ms));
}

/* ── Conversazione ──────────────────────────────────────────────────── */

let storico = [];
let occupato = false;
let modalitaDemo = false;

function impostaOccupato(valore) {
  occupato = valore;
  document.getElementById('invia').disabled = valore;
  pulsanteDemo.disabled = valore;
  campoTesto.disabled = valore;
}

async function invia(testo) {
  const frase = String(testo || '').trim();
  if (!frase || occupato) return;

  const impostazioniNokk = leggiImpostazioni();
  if (!pulisciUrl(impostazioniNokk.server)) {
    mostraStato('Nessun server NOKK impostato: apro la modalità demo.', 'errore');
    parla(CONFIG.fraseDemo);
    return;
  }

  impostaOccupato(true);
  mostraStato(`${CONFIG.nome} sta pensando…`);

  try {
    const risposta = await chiediANokk(frase, impostazioniNokk);
    storico.push({ role: 'user', content: frase }, { role: 'assistant', content: risposta });
    storico = storico.slice(-12);
    modalitaDemo = false;
    mostraStato('');
    parla(risposta);
  } catch (errore) {
    console.warn('[NOKK] Nessuna risposta:', errore.message);
    modalitaDemo = true;
    mostraStato(`NOKK non risponde (${errore.message}). Modalità demo.`, 'errore');
    parla(CONFIG.fraseDemo, { espressione: 'sorpresa' });
  } finally {
    impostaOccupato(false);
  }
}

moduloChat.addEventListener('submit', (evento) => {
  evento.preventDefault();
  const frase = campoTesto.value;
  campoTesto.value = '';
  invia(frase);
});

pulsanteDemo.addEventListener('click', () => {
  if (!modalitaDemo) mostraStato('Frase di prova. Collega NOKK nelle impostazioni per parlare con lui.', '');
  parla(CONFIG.fraseDemo);
});

/* ── Microfono ──────────────────────────────────────────────────────── */

const Riconoscimento = window.SpeechRecognition || window.webkitSpeechRecognition;

if (Riconoscimento) {
  const riconoscimento = new Riconoscimento();
  riconoscimento.lang = CONFIG.voce.lingua || 'it-IT';
  riconoscimento.continuous = false;
  riconoscimento.interimResults = false;
  riconoscimento.maxAlternatives = 1;

  let inAscolto = false;

  riconoscimento.onstart = () => {
    inAscolto = true;
    microfonoInAscolto = true;
    pulsanteMicrofono.classList.add('attivo');
    mostraStato('Ti ascolto…');
  };
  riconoscimento.onend = () => {
    inAscolto = false;
    microfonoInAscolto = false;
    pulsanteMicrofono.classList.remove('attivo');
    if (areaStato.textContent === 'Ti ascolto…') mostraStato('');
  };
  riconoscimento.onerror = (evento) => {
    inAscolto = false;
    microfonoInAscolto = false;
    pulsanteMicrofono.classList.remove('attivo');
    const messaggio =
      evento.error === 'not-allowed'
        ? 'Permesso del microfono negato.'
        : evento.error === 'no-speech'
          ? 'Non ho sentito nulla.'
          : `Microfono non disponibile (${evento.error}).`;
    mostraStato(messaggio, 'errore');
  };
  riconoscimento.onresult = (evento) => {
    const trascritto = evento.results[0] && evento.results[0][0]
      ? evento.results[0][0].transcript
      : '';
    if (!trascritto) return;
    campoTesto.value = '';
    mostraStato(`Ho sentito: “${trascritto}”`);
    invia(trascritto);
  };

  const avviaAscolto = (evento) => {
    evento.preventDefault();
    if (inAscolto || occupato) return;
    fermaVoce();
    try {
      riconoscimento.start();
    } catch (_) {
      /* già attivo */
    }
  };

  const fermaAscolto = (evento) => {
    if (evento) evento.preventDefault();
    if (!inAscolto) return;
    try {
      riconoscimento.stop();
    } catch (_) {
      /* già fermo */
    }
  };

  pulsanteMicrofono.addEventListener('pointerdown', (evento) => {
    if (pulsanteMicrofono.setPointerCapture) {
      try {
        pulsanteMicrofono.setPointerCapture(evento.pointerId);
      } catch (_) {
        /* ignora */
      }
    }
    avviaAscolto(evento);
  });
  pulsanteMicrofono.addEventListener('pointerup', fermaAscolto);
  pulsanteMicrofono.addEventListener('pointercancel', fermaAscolto);
  pulsanteMicrofono.addEventListener('contextmenu', (evento) => evento.preventDefault());
} else {
  pulsanteMicrofono.disabled = true;
  pulsanteMicrofono.title = 'Il tuo browser non supporta il riconoscimento vocale.';
}

/* ── Pannello impostazioni ──────────────────────────────────────────── */

function controllaImpostazioni() {
  const salvate = leggiImpostazioni();
  campoServer.value = salvate.server || '';
  campoChiave.value = salvate.chiave || '';

  const aspetto = leggiAspetto();
  if (campoColoreAccento) campoColoreAccento.value = aspetto.accento;
  if (campoColoreAvatar) campoColoreAvatar.value = aspetto.avatar;
  if (campoAccCappello) campoAccCappello.checked = !!aspetto.cappello;
  if (campoAccOcchiali) campoAccOcchiali.checked = !!aspetto.occhiali;
  if (campoRotazioneAuto) campoRotazioneAuto.checked = !!aspetto.rotazioneAuto;
}

function apriImpostazioni() {
  controllaImpostazioni();
  if (typeof impostazioni.showModal === 'function') impostazioni.showModal();
  else impostazioni.setAttribute('open', '');
}

document.getElementById('apri-impostazioni').addEventListener('click', apriImpostazioni);
document.getElementById('chiudi').addEventListener('click', () => impostazioni.close());

document.getElementById('modulo-impostazioni').addEventListener('submit', (evento) => {
  evento.preventDefault();
  const impostazioniNokk = {
    server: pulisciUrl(campoServer.value),
    chiave: String(campoChiave.value || '').trim(),
  };
  scriviImpostazioni(impostazioniNokk);
  storico = [];

  const aspetto = {
    accento: campoColoreAccento ? campoColoreAccento.value : '#8b7dff',
    avatar: campoColoreAvatar ? campoColoreAvatar.value : '#ffffff',
    cappello: campoAccCappello ? campoAccCappello.checked : false,
    occhiali: campoAccOcchiali ? campoAccOcchiali.checked : false,
    rotazioneAuto: campoRotazioneAuto ? campoRotazioneAuto.checked : false,
  };
  scriviAspetto(aspetto);
  applicaAspetto(aspetto);

  mostraStato('Impostazioni salvate.');
  if (typeof impostazioni.close === 'function') impostazioni.close();
});

campoFileVrm.addEventListener('change', async () => {
  const file = campoFileVrm.files && campoFileVrm.files[0];
  if (!file) return;
  notaVrm.textContent = `Controllo ${file.name}…`;
  try {
    const intestazione = new Uint8Array(await file.slice(0, 4).arrayBuffer());
    const firma = String.fromCharCode(...intestazione);
    if (firma !== 'glTF') {
      throw new Error('firma glTF mancante');
    }

    const blob = file.slice(0, file.size, 'application/octet-stream');
    await salvaAvatarSalvato(blob);
    if (urlAvatarLocale) URL.revokeObjectURL(urlAvatarLocale);
    urlAvatarLocale = URL.createObjectURL(blob);
    await caricaAvatar(urlAvatarLocale);
    applicaAspetto(leggiAspetto());
    finoSaluto = orologio.elapsedTime + 2.2;
    notaVrm.textContent = `Avatar personale: ${file.name}`;
    mostraStato('Avatar caricato e salvato sul dispositivo.');
  } catch (errore) {
    console.warn('[NOKK] Avatar non caricato:', errore);
    notaVrm.textContent = 'Il file non sembra un VRM valido.';
    mostraStato('Non riesco a caricare questo avatar VRM.', 'errore');
  } finally {
    campoFileVrm.value = '';
  }
});

pulsanteRimuoviVrm.addEventListener('click', async () => {
  try {
    await cancellaAvatarSalvato();
  } catch (_) {
    /* ignora */
  }
  if (urlAvatarLocale) {
    URL.revokeObjectURL(urlAvatarLocale);
    urlAvatarLocale = null;
  }
  notaVrm.textContent = 'Avatar predefinito.';
  mostraStato('Avatar predefinito ripristinato.');
  try {
    await caricaAvatar(CONFIG.avatar);
    applicaAspetto(leggiAspetto());
    finoSaluto = orologio.elapsedTime + 2.2;
  } catch (errore) {
    console.warn('[NOKK] Avatar predefinito non caricato:', errore);
  }
});

/* ── Avvio ──────────────────────────────────────────────────────────── */

async function avvia() {
  controllaImpostazioni();
  mostraStato('Carico l’avatar…');

  let salvato = null;
  try {
    salvato = await leggiAvatarSalvato();
  } catch (errore) {
    console.warn('[NOKK] Archivio avatar non disponibile:', errore);
  }

  if (salvato && salvato.size > 0) {
    urlAvatarLocale = URL.createObjectURL(salvato);
    notaVrm.textContent = 'Avatar personale salvato su questo dispositivo.';
    try {
      await caricaAvatar(urlAvatarLocale);
      applicaAspetto(leggiAspetto());
      finoSaluto = orologio.elapsedTime + 2.2;
      mostraStato('');
      return;
    } catch (errore) {
      console.warn('[NOKK] Avatar salvato non caricato, uso il predefinito:', errore);
    }
  }

  try {
    await caricaAvatar(CONFIG.avatar);
    applicaAspetto(leggiAspetto());
    finoSaluto = orologio.elapsedTime + 2.2;
    mostraStato('');
  } catch (errore) {
    console.error('[NOKK] Avatar non caricato:', errore);
    mostraStato('Avatar non caricato. Controlla il file nel campo "avatar" di js/config.js.', 'errore');
  }
}

// Applica il colore accento salvato anche prima del caricamento dell'avatar.
applicaAccento(leggiAspetto().accento);

avvia();
