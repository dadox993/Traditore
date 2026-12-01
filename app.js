// ============================================================================
// ---------- I L   T R A D I T O R E ----------
// Logica di gioco sincronizzata con Firebase Realtime Database
// ============================================================================

const FALLBACK_FIREBASE_CONFIG = window.FIREBASE_CONFIG || null;

let db = null;
let rtdbRef = null;
let rtdbSet = null;
let rtdbGet = null;
let rtdbUpdate = null;
let rtdbOnValue = null;

async function initFirebase() {
  if (db) return true;

  try {
    if (window.__TRADITORE_DB__) {
      const mod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js");
      db = window.__TRADITORE_DB__;
      rtdbRef = mod.ref;
      rtdbSet = mod.set;
      rtdbGet = mod.get;
      rtdbUpdate = mod.update;
      rtdbOnValue = mod.onValue;
      return true;
    }

    if (FALLBACK_FIREBASE_CONFIG) {
      const appMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
      const dbMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js");
      const app = appMod.initializeApp(FALLBACK_FIREBASE_CONFIG);
      db = dbMod.getDatabase(app);
      rtdbRef = dbMod.ref;
      rtdbSet = dbMod.set;
      rtdbGet = dbMod.get;
      rtdbUpdate = dbMod.update;
      rtdbOnValue = dbMod.onValue;
      return true;
    }

    if (window.firebase && window.firebase.apps) {
      const compatApp = window.firebase.apps.length ? window.firebase.app() : null;
      if (compatApp) {
        const compatDb = compatApp.database();
        db = compatDb;
        rtdbRef = (database, path) => database.ref(path);
        rtdbSet = (refObj, val) => refObj.set(val);
        rtdbGet = (refObj) => refObj.get();
        rtdbUpdate = (refObj, val) => refObj.update(val);
        rtdbOnValue = (refObj, cb) => {
          const handler = (snap) => cb(snap);
          refObj.on("value", handler);
          return () => refObj.off("value", handler);
        };
        return true;
      }
    }
  } catch (err) {
    console.error("Errore inizializzazione Firebase:", err);
  }
  return false;
}

// ----------------------------------------------------------------------------
// PERSONAGGI (16 personaggi — Giustiziere escluso perché legato alle missioni)
// ----------------------------------------------------------------------------
const CHARACTER_ROSTER = [
  { id: "boia", name: "Boia", img: "boia.jpg", emoji: "🪓" },
  { id: "cacciatore", name: "Cacciatore", img: "cacciatore.jpeg", emoji: "🏹" },
  { id: "cantastorie", name: "Cantastorie", img: "cantastorie.jpg", emoji: "🎵" },
  { id: "cavaliere", name: "Cavaliere", img: "cavaliere.jpeg", emoji: "⚔️" },
  { id: "contadino", name: "Contadino", img: "contadino.jpeg", emoji: "🌾" },
  { id: "giudice", name: "Giudice", img: "giudice.jpeg", emoji: "⚖️" },
  { id: "giullare", name: "Giullare", img: "giullare.jpg", emoji: "🃏" },
  { id: "guardia", name: "Guardia", img: "guardia.jpg", emoji: "🛡️" },
  { id: "maestra", name: "Maestra", img: "maestra.jpeg", emoji: "📚" },
  { id: "mercante", name: "Mercante", img: "mercante.jpg", emoji: "🪙" },
  { id: "meretrice", name: "Meretrice", img: "meretrice.jpeg", emoji: "🍷" },
  { id: "oracolo", name: "Oracolo", img: "oracolo.jpg", emoji: "✨" },
  { id: "prete", name: "Prete", img: "prete.jpeg", emoji: "✝️" },
  { id: "re", name: "Re", img: "re.jpeg", emoji: "👑" },
  { id: "regina", name: "Regina", img: "regina.jpeg", emoji: "👸" },
  { id: "strega", name: "Strega", img: "strega.jpg", emoji: "🔮" }
];

// ----------------------------------------------------------------------------
// OGGETTI SEGRETI (nomi file esatti dal repository GitHub)
// ----------------------------------------------------------------------------
const SECRET_ITEMS = [
  { id: "amuleto", name: "Amuleto", img: "amuleto.jpg", emoji: "📿", desc: "Protegge il possessore da un singolo attacco notturno." },
  { id: "anello_reale", name: "Anello Reale", img: "anello_reale.jpg", emoji: "💍", desc: "Simbolo di potere a corte che rafforza la parola in consiglio." },
  { id: "calamaio", name: "Calamaio", img: "calamaio.jpg", emoji: "🖋️", desc: "Permette di annotare sospetti o lasciare una traccia scritta." },
  { id: "calice", name: "Calice", img: "calice.jpg", emoji: "🏆", desc: "Coppa cerimoniale avvolta da un segreto di corte." },
  { id: "candelabro", name: "Candelabro", img: "candelabro.jpg", emoji: "🕯️", desc: "La fiamma trema quando un Traditore compie una mossa notturna." },
  { id: "cannocchiale", name: "Cannocchiale", img: "cannocchiale.jpg", emoji: "🔭", desc: "Consente di osservare più da vicino chi si muove nell'ombra." },
  { id: "chiave_oro", name: "Chiave d'Oro", img: "chiave_oro.jpg", emoji: "🗝️", desc: "Apre passaggi riservati e custodisce un segreto prezioso." },
  { id: "clessidra", name: "Clessidra", img: "clessidra.jpg", emoji: "⏳", desc: "Scandisce il tempo prima che calino le ombre o arrivi l'alba." },
  { id: "collana_di_perle", name: "Collana di Perle", img: "collana_di_perle.jpg", emoji: "🫧", desc: "Gioiello di corte che attira sguardi e indiscrezioni." },
  { id: "diamante", name: "Diamante", img: "diamante.jpg", emoji: "💎", desc: "Gemma rara e ambita che accende alleanze e rivalità." },
  { id: "lanterna", name: "Lanterna", img: "lanterna.jpg", emoji: "🏮", desc: "Illumina i vicoli bui durante le ore più incerte." },
  { id: "libro_antico", name: "Libro Antico", img: "libro_antico.jpg", emoji: "📖", desc: "Custodisce un indizio sul ruolo o sull'allineamento di un giocatore." },
  { id: "monocolo_catena", name: "Monocolo", img: "monocolo_catena.jpg", emoji: "🧐", desc: "Rivela dettagli nascosti dietro le maschere dei presenti." },
  { id: "pergamena", name: "Pergamena", img: "pergamena.jpg", emoji: "📜", desc: "Consente di inviare un messaggio segreto o verificare un voto." },
  { id: "pozione", name: "Pozione", img: "pozione.jpg", emoji: "🧪", desc: "Permette di salvare o alterare l'esito di una notte." },
  { id: "scettro", name: "Scettro", img: "scettro.jpg", emoji: "👑", desc: "Conferisce autorità durante il consiglio e pesa sulle decisioni." },
  { id: "shield_3d", name: "Scudo", img: "shield_3d.jpg", emoji: "🛡️", desc: "Difesa solida contro chi colpisce nel buio." },
  { id: "sigillo_reale", name: "Sigillo Reale", img: "sigillo_reale.jpg", emoji: "🔏", desc: "Timbro ufficiale che convalida o mette in dubbio un verdetto." },
  { id: "stivali", name: "Stivali", img: "stivali.jpg", emoji: "🥾", desc: "Permettono di muoversi silenziosamente e senza lasciare impronte." }
];

// Arma sempre assegnata al Traditore
const TRAITOR_KNIFE_ITEM = {
  id: "coltello",
  name: "Coltello",
  img: "coltello.jpg",
  emoji: "🗡️",
  desc: "L'arma del Traditore: letale nell'ombra e sempre nella tua dotazione."
};

const ROUND_TABLE_BG_CANDIDATES = [
  "tavola_rotonda.jpg",
  "tavola_rotonda.png",
  "tavola_rotonda.jpeg",
  "tavola.jpg",
  "tavola.png",
  "sfondo_tavola.jpg",
  "sfondo_tavola.png"
];

// ----------------------------------------------------------------------------
// AZIONI SEGRETE & QUIZ DEL REGNO
// ----------------------------------------------------------------------------
const DAWN_ACTION_TYPES = [
  {
    id: "steal",
    label: "Furto",
    badge: "🕵️",
    title: "Furto nell'Ombra",
    instruction: "Scegli un giocatore vivo per rubare il suo oggetto principale e prenderlo con te."
  },
  {
    id: "swap",
    label: "Scambio",
    badge: "🔄",
    title: "Scambio Segreto",
    instruction: "Scegli un giocatore vivo per scambiare il tuo oggetto principale con il suo."
  },
  {
    id: "shuffle",
    label: "Rimescolamento",
    badge: "🎲",
    title: "Rimescolamento del Regno",
    instruction: "Conferma per mescolare di nascosto gli oggetti principali tra tutti i giocatori vivi."
  },
  {
    id: "spy",
    label: "Spionaggio",
    badge: "🔭",
    title: "Spionaggio",
    instruction: "Scegli un giocatore vivo: scoprirai solo se ha compiuto un'azione (e quale) oppure solo l'oggetto che ha in mano."
  }
];

const DAWN_QUIZ_QUESTIONS = [
  "Chi tra i presenti si farebbe impiccare per una battuta detta male?",
  "Chi sembra avere più segreti nascosti sotto il mantello?",
  "Chi difenderebbe la propria innocenza anche con l'acqua alla gola?",
  "Chi farebbe un patto nell'ombra pur di salvarsi al prossimo voto?"
];

// ----------------------------------------------------------------------------
// EFFETTI SONORI & VISIVI
// ----------------------------------------------------------------------------
let audioCtx = null;

function playTone(freq = 440, duration = 0.14, type = "triangle", gainPeak = 0.08, delay = 0) {
  if (!state.soundEnabled) return;
  try {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    const startAt = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startAt);
    gain.gain.setValueAtTime(0.001, startAt);
    gain.gain.exponentialRampToValueAtTime(gainPeak, startAt + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(startAt);
    osc.stop(startAt + duration + 0.02);
  } catch {
    // ignora errori audio su browser bloccati
  }
}

const SFX = {
  click: () => playTone(520, 0.08, "triangle", 0.05),
  join: () => {
    playTone(440, 0.1, "triangle", 0.06, 0);
    playTone(587, 0.14, "triangle", 0.06, 0.09);
  },
  reveal: () => {
    playTone(392, 0.14, "sine", 0.07, 0);
    playTone(523.25, 0.16, "sine", 0.07, 0.11);
    playTone(659.25, 0.22, "sine", 0.07, 0.22);
  },
  startGame: () => {
    playTone(293.66, 0.18, "sawtooth", 0.05, 0);
    playTone(369.99, 0.18, "sawtooth", 0.05, 0.14);
    playTone(440, 0.28, "sawtooth", 0.06, 0.28);
  },
  vote: () => playTone(466.16, 0.12, "triangle", 0.06),
  nightHit: () => {
    playTone(220, 0.22, "sawtooth", 0.07, 0);
    playTone(164.81, 0.28, "sawtooth", 0.07, 0.15);
  },
  dawn: () => {
    playTone(523.25, 0.16, "sine", 0.06, 0);
    playTone(659.25, 0.18, "sine", 0.06, 0.14);
    playTone(783.99, 0.26, "sine", 0.07, 0.28);
  },
  preludeEnd: () => {
    playTone(392.0, 0.16, "sine", 0.065, 0);
    playTone(493.88, 0.18, "triangle", 0.065, 0.12);
    playTone(587.33, 0.28, "sine", 0.075, 0.24);
  },
  exile: () => {
    playTone(311.13, 0.18, "sawtooth", 0.06, 0);
    playTone(233.08, 0.26, "sawtooth", 0.06, 0.16);
  },
  victory: () => {
    playTone(523.25, 0.16, "triangle", 0.08, 0);
    playTone(659.25, 0.16, "triangle", 0.08, 0.13);
    playTone(783.99, 0.2, "triangle", 0.09, 0.26);
    playTone(1046.5, 0.36, "sine", 0.09, 0.42);
  },
  chat: () => playTone(680, 0.06, "sine", 0.03)
};

function triggerVisualEffect(targetEl, className, duration = 900) {
  if (!targetEl) return;
  targetEl.classList.remove(className);
  void targetEl.offsetWidth;
  targetEl.classList.add(className);
  clearTimeout(targetEl._fxTimer);
  targetEl._fxTimer = setTimeout(() => {
    targetEl.classList.remove(className);
  }, duration);
}

function injectRoundTableStyles() {
  if (document.getElementById("traditore-round-table-style")) return;
  const style = document.createElement("style");
  style.id = "traditore-round-table-style";
  style.textContent = `
    .screen:not(.active) {
      display: none !important;
    }

    .round-table-arena {
      position: relative;
      width: 100%;
      max-width: 440px;
      height: 360px;
      margin: 12px auto 16px;
      border-radius: 24px;
      overflow: hidden;
      background:
        radial-gradient(circle at center, rgba(212, 168, 67, 0.18), rgba(16, 12, 24, 0.94) 72%);
      border: 1px solid rgba(242, 196, 78, 0.28);
      box-shadow: inset 0 0 40px rgba(0, 0, 0, 0.65), 0 12px 28px rgba(0, 0, 0, 0.35);
    }

    .round-table-bg-layer {
      position: absolute;
      inset: 0;
      background-position: center;
      background-size: cover;
      background-repeat: no-repeat;
      opacity: 0.42;
      pointer-events: none;
      z-index: 0;
    }

    .round-table-center-disc {
      position: absolute;
      left: 50%;
      top: 50%;
      width: 146px;
      height: 146px;
      transform: translate(-50%, -50%);
      border-radius: 50%;
      background:
        radial-gradient(circle at 35% 30%, rgba(122, 74, 34, 0.72), rgba(44, 24, 14, 0.92) 75%);
      border: 2px solid rgba(242, 196, 78, 0.42);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55), inset 0 0 18px rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 12px;
      z-index: 1;
      pointer-events: none;
    }

    .round-table-center-label {
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #f6dca0;
      line-height: 1.3;
    }

    .round-table-seat {
      position: absolute !important;
      left: var(--seat-x, 50%);
      top: var(--seat-y, 50%);
      transform: translate(-50%, -50%) !important;
      width: auto !important;
      min-width: 78px;
      max-width: 112px;
      padding: 6px 8px !important;
      margin: 0 !important;
      border-radius: 14px !important;
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 4px !important;
      text-align: center;
      background: rgba(20, 15, 30, 0.9) !important;
      border: 1px solid rgba(255, 255, 255, 0.16) !important;
      box-shadow: 0 6px 14px rgba(0, 0, 0, 0.45);
      z-index: 2;
      transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
    }

    .round-table-seat.selected {
      border-color: #ffd166 !important;
      box-shadow: 0 0 16px rgba(255, 209, 102, 0.55);
      transform: translate(-50%, -50%) scale(1.06) !important;
    }

    .round-table-seat.dead {
      opacity: 0.45;
      filter: grayscale(0.75);
    }

    .round-table-seat .player-avatar-slot {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      overflow: hidden;
      flex-shrink: 0;
    }

    .round-table-seat .seat-name {
      font-size: 0.72rem;
      font-weight: 600;
      line-height: 1.15;
      max-width: 98px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      color: #fff8eb;
    }

    .round-table-seat .pill {
      font-size: 0.62rem !important;
      padding: 2px 6px !important;
      line-height: 1.1;
    }

    #screen-gameover.fullscreen-victory {
      position: fixed !important;
      inset: 0 !important;
      z-index: 95 !important;
      width: 100vw !important;
      height: 100vh !important;
      max-width: 100% !important;
      margin: 0 !important;
      padding: 24px 16px 40px !important;
      overflow-y: auto !important;
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: flex-start !important;
      background: radial-gradient(circle at top, rgba(212, 168, 67, 0.22), rgba(14, 11, 20, 0.97) 62%) !important;
      animation: victoryScreenEnter 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }

    #screen-gameover.fullscreen-victory.victory-traitors {
      background: radial-gradient(circle at top, rgba(190, 32, 56, 0.34), rgba(12, 8, 16, 0.98) 65%) !important;
    }

    #screen-gameover.fullscreen-victory.victory-faithful {
      background: radial-gradient(circle at top, rgba(242, 196, 78, 0.32), rgba(14, 14, 24, 0.98) 65%) !important;
    }

    #screen-gameover.fullscreen-victory > * {
      width: 100%;
      max-width: 520px;
      position: relative;
      z-index: 2;
    }

    #screen-gameover.fullscreen-victory #winnerHeadline,
    #screen-gameover.fullscreen-victory .winner-headline {
      animation: victoryTitlePop 0.7s cubic-bezier(0.18, 1.35, 0.35, 1) both;
      text-shadow: 0 0 24px rgba(242, 196, 78, 0.45);
    }

    #screen-gameover.fullscreen-victory.victory-traitors #winnerHeadline,
    #screen-gameover.fullscreen-victory.victory-traitors .winner-headline {
      color: #ff6b81;
      text-shadow: 0 0 26px rgba(255, 71, 102, 0.65);
    }

    .victory-fx-layer {
      position: fixed !important;
      inset: 0 !important;
      pointer-events: none !important;
      z-index: 1 !important;
      overflow: hidden !important;
    }

    .victory-spark {
      position: absolute;
      top: -12%;
      border-radius: 999px;
      opacity: 0;
      animation: victorySparkFall var(--fall-dur, 2.8s) linear var(--fall-delay, 0s) infinite;
    }

    .calm-prelude-card {
      text-align: center;
      padding: 32px 22px;
      border-radius: 18px;
      background: rgba(24, 18, 34, 0.78);
      border: 1px solid rgba(242, 196, 78, 0.24);
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.38);
      opacity: 1;
      transform: translateY(0) scale(1);
      transition: opacity 0.65s ease, transform 0.65s ease;
      animation: calmPreludeFadeIn 0.8s ease forwards;
    }

    .calm-prelude-card.fading-out {
      opacity: 0;
      transform: translateY(-8px) scale(0.98);
      pointer-events: none;
    }

    .calm-prelude-quote {
      font-size: 1.18rem;
      line-height: 1.65;
      color: #f6efe2;
      font-style: italic;
      margin: 14px 0 24px;
    }

    @keyframes calmPreludeFadeIn {
      from {
        opacity: 0;
        transform: translateY(10px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @keyframes victoryScreenEnter {
      0% {
        opacity: 0;
        transform: scale(0.94);
      }
      100% {
        opacity: 1;
        transform: scale(1);
      }
    }

    @keyframes victoryTitlePop {
      0% {
        opacity: 0;
        transform: scale(0.72) translateY(14px);
      }
      100% {
        opacity: 1;
        transform: scale(1) translateY(0);
      }
    }

    @keyframes victorySparkFall {
      0% {
        transform: translateY(-10vh) translateX(0) rotate(0deg) scale(0.7);
        opacity: 0;
      }
      15% {
        opacity: 0.95;
      }
      85% {
        opacity: 0.85;
      }
      100% {
        transform: translateY(105vh) translateX(var(--drift-x, 24px)) rotate(320deg) scale(1.15);
        opacity: 0;
      }
    }
  `;
  document.head.appendChild(style);
}

function applyRoundTableBackground(arenaEl) {
  if (!arenaEl) return;
  let bgLayer = arenaEl.querySelector(".round-table-bg-layer");
  if (!bgLayer) {
    bgLayer = document.createElement("div");
    bgLayer.className = "round-table-bg-layer";
    arenaEl.prepend(bgLayer);
  }

  let idx = 0;
  const tryNextCandidate = () => {
    if (idx >= ROUND_TABLE_BG_CANDIDATES.length) return;
    const candidateUrl = ROUND_TABLE_BG_CANDIDATES[idx++];
    const probe = new Image();
    probe.onload = () => {
      bgLayer.style.backgroundImage = `url("${candidateUrl}")`;
    };
    probe.onerror = tryNextCandidate;
    probe.src = candidateUrl;
  };
  tryNextCandidate();
}

function renderVictorySparks(isTraitorsWin) {
  if (!el.gameOverCard) return;
  let layer = el.gameOverCard.querySelector(".victory-fx-layer");
  if (!layer) {
    layer = document.createElement("div");
    layer.className = "victory-fx-layer";
    el.gameOverCard.prepend(layer);
  }
  layer.innerHTML = "";

  const palette = isTraitorsWin
    ? ["#ff4d6d", "#c9184a", "#ff8fa3", "#e0aaff"]
    : ["#ffd166", "#f4a261", "#ffe66d", "#ffffff"];

  for (let i = 0; i < 24; i++) {
    const spark = document.createElement("span");
    spark.className = "victory-spark";
    const size = 6 + (i % 7);
    spark.style.width = `${size}px`;
    spark.style.height = `${size * (i % 2 === 0 ? 1.4 : 1)}px`;
    spark.style.left = `${(i * 4.3) % 98}%`;
    spark.style.background = palette[i % palette.length];
    spark.style.boxShadow = `0 0 10px ${palette[i % palette.length]}`;
    spark.style.setProperty("--fall-dur", `${2.1 + (i % 5) * 0.45}s`);
    spark.style.setProperty("--fall-delay", `${(i % 8) * 0.22}s`);
    spark.style.setProperty("--drift-x", `${(i % 2 === 0 ? 1 : -1) * (14 + (i % 5) * 8)}px`);
    layer.appendChild(spark);
  }
}

// ----------------------------------------------------------------------------
// STATO LOCALE & ELEMENTI DOM
// ----------------------------------------------------------------------------
const state = {
  playerId: getOrCreatePlayerId(),
  playerName: localStorage.getItem("traditore_name") || "",
  roomCode: null,
  roomData: null,
  soundEnabled: true,
  identityRevealed: false,
  unsubscribeRoom: null,
  lastPhaseKey: null,
  victorySoundPlayed: false,
  selectedVoteId: null,
  dawnPreludeDoneRound: null,
  dawnPreludeStartedAt: null,
  dawnPreludeInterval: null,
  dawnPreludeTransitioning: false,
  dawnSelectedTargetId: null,
  dawnActionDoneRound: null,
  dawnSpyResult: null,
  dawnQuizChoiceId: null,
  dawnQuizSubmittedRound: null,
  dawnTimerInterval: null,
  dawnAdvancing: false
};

const el = {
  homeScreen: document.getElementById("screen-home") || document.getElementById("homeScreen"),
  lobbyScreen: document.getElementById("screen-lobby") || document.getElementById("lobbyScreen"),
  gameScreen: document.getElementById("screen-voting") || document.getElementById("gameScreen"),
  dawnScreen: document.getElementById("screen-dawn-actions"),
  roomBadge: document.getElementById("roomBadge"),
  exitRoomBtn: document.getElementById("leaveBtn") || document.getElementById("exitRoomBtn"),
  soundToggleBtn: document.getElementById("soundToggleBtn"),
  playerNameInput: document.getElementById("playerNameInput"),
  createRoomBtn: document.getElementById("createRoomBtn"),
  joinCodeInput: document.getElementById("roomCodeInput") || document.getElementById("joinCodeInput"),
  joinRoomBtn: document.getElementById("joinRoomBtn"),
  homeError: document.getElementById("homeError"),
  lobbyCodeDisplay: document.getElementById("lobbyCodeDisplay"),
  copyCodeBtn: document.getElementById("copyInviteBtn") || document.getElementById("copyCodeBtn"),
  shareInviteBtn: document.getElementById("shareInviteBtn"),
  traitorCountSelect: document.getElementById("traitorCountSelect"),
  playerCountLabel: document.getElementById("playerCount") || document.getElementById("playerCountLabel"),
  hostBadge: document.getElementById("hostBadge"),
  lobbyPlayersList: document.getElementById("lobbyPlayerList") || document.getElementById("lobbyPlayersList"),
  lobbyError: document.getElementById("lobbyError"),
  startGameBtn: document.getElementById("startGameBtn"),
  waitingHostMsg: document.getElementById("guestLobbyWait") || document.getElementById("waitingHostMsg"),
  phaseBanner: document.getElementById("phaseBanner"),
  phaseKicker: document.getElementById("phaseKicker"),
  phaseTitle: document.getElementById("phaseTitle"),
  aliveCounter: document.getElementById("aliveCounter"),
  briefingCard: document.getElementById("screen-role") || document.getElementById("briefingCard"),
  revealCover: document.getElementById("revealCover") || document.querySelector("#secretRoleCard .secret-card-front"),
  revealIdentityBtn: document.getElementById("revealIdentityBtn"),
  identityRevealedBox: document.getElementById("secretRoleBack") || document.getElementById("identityRevealedBox"),
  myCharacterImg: document.getElementById("myCharacterImg"),
  myCharacterEmoji: document.getElementById("myCharacterEmoji"),
  myCharacterName: document.getElementById("rolePersonaLabel") || document.getElementById("myCharacterName"),
  myFactionBadge: document.getElementById("roleBadgeType") || document.getElementById("myFactionBadge"),
  myFactionHeading: document.getElementById("roleTitle") || document.getElementById("myFactionHeading"),
  myFactionDesc: document.getElementById("roleDescription") || document.getElementById("myFactionDesc"),
  myItemsContainer: document.getElementById("myItemsContainer"),
  readyNextPhaseBtn: document.getElementById("confirmRoleBtn") || document.getElementById("readyNextPhaseBtn"),
  readyStatusText: document.getElementById("roleReadyCounter") || document.getElementById("readyStatusText"),
  gameplayCard: document.getElementById("gameplayCard"),
  tableStage: document.getElementById("tableStage"),
  tablePlayersGrid: document.getElementById("votingGrid") || document.getElementById("tablePlayersGrid"),
  confirmVoteBtn: document.getElementById("confirmVoteBtn"),
  voteProgressText: document.getElementById("voteProgressText"),
  actionPanel: document.getElementById("actionPanel"),
  chatMessages: document.getElementById("generalChatMessages") || document.getElementById("chatMessages"),
  chatForm: document.getElementById("chatForm"),
  chatInput: document.getElementById("generalChatInput") || document.getElementById("chatInput"),
  gameOverCard: document.getElementById("screen-gameover") || document.getElementById("gameOverCard"),
  winnerTitle: document.getElementById("winnerHeadline") || document.getElementById("winnerTitle"),
  winnerSubtitle: document.getElementById("winnerSummary") || document.getElementById("winnerSubtitle"),
  finalRosterList: document.getElementById("finalRolesList") || document.getElementById("finalRosterList"),
  playAgainBtn: document.getElementById("playAgainBtn"),
  toastBanner: document.getElementById("toast") || document.getElementById("toastBanner"),
  slashOverlay: document.getElementById("assassinationSlashOverlay"),
  slashHeadline: document.getElementById("assassinationHeadline"),
  dawnStepEyebrow: document.getElementById("dawnStepEyebrow"),
  dawnStepTitle: document.getElementById("dawnStepTitle"),
  dawnTimerText: document.getElementById("dawnTimerText"),
  dawnTimerFill: document.getElementById("dawnTimerFill"),
  dawnActiveActorView: document.getElementById("dawnActiveActorView"),
  dawnActorBadge: document.getElementById("dawnActorBadge"),
  dawnActorHeadline: document.getElementById("dawnActorHeadline"),
  dawnActorInstruction: document.getElementById("dawnActorInstruction"),
  dawnTargetGrid: document.getElementById("dawnTargetGrid"),
  dawnResultCard: document.getElementById("dawnResultCard"),
  dawnResultIconBox: document.getElementById("dawnResultIconBox"),
  dawnResultTitle: document.getElementById("dawnResultTitle"),
  dawnResultDesc: document.getElementById("dawnResultDesc"),
  dawnPrimaryActionBtn: document.getElementById("dawnPrimaryActionBtn"),
  dawnGroupQuizView: document.getElementById("dawnGroupQuizView"),
  dawnQuizQuestion: document.getElementById("dawnQuizQuestion"),
  dawnQuizGrid: document.getElementById("dawnQuizGrid"),
  dawnConfirmQuizBtn: document.getElementById("dawnConfirmQuizBtn"),
  dawnQuizFeedback: document.getElementById("dawnQuizFeedback"),
  hostDawnForceBox: document.getElementById("hostDawnForceBox"),
  forceNextDawnStepBtn: document.getElementById("forceNextDawnStepBtn")
};

function hideOverlay() {
  if (el.slashOverlay) {
    el.slashOverlay.classList.add("hidden");
  }
}

function stopDawnPrelude() {
  if (state.dawnPreludeInterval) {
    clearInterval(state.dawnPreludeInterval);
    state.dawnPreludeInterval = null;
  }
}

function stopDawnTimer() {
  if (state.dawnTimerInterval) {
    clearInterval(state.dawnTimerInterval);
    state.dawnTimerInterval = null;
  }
}

function removeCalmPreludeView() {
  stopDawnPrelude();
  state.dawnPreludeTransitioning = false;
  const preludeEl = document.getElementById("dawnCalmPreludeBox");
  if (preludeEl) {
    preludeEl.remove();
  }
}

function resetGameOverFullscreen() {
  state.victorySoundPlayed = false;
  if (el.gameOverCard) {
    el.gameOverCard.classList.remove("active", "fullscreen-victory", "victory-traitors", "victory-faithful");
    el.gameOverCard.classList.add("hidden");
    const layer = el.gameOverCard.querySelector(".victory-fx-layer");
    if (layer) layer.innerHTML = "";
  }
}

function hideRoundTableScreen() {
  if (el.gameScreen) {
    el.gameScreen.classList.remove("active");
    el.gameScreen.classList.add("hidden");
  }
  if (el.gameplayCard) {
    el.gameplayCard.classList.add("hidden");
  }
}

function getOrCreatePlayerId() {
  let id = sessionStorage.getItem("traditore_pid");
  if (!id) {
    id = "p_" + Math.random().toString(36).slice(2, 10);
    sessionStorage.setItem("traditore_pid", id);
  }
  return id;
}

function showToast(msg) {
  if (!el.toastBanner) return;
  el.toastBanner.textContent = msg;
  el.toastBanner.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.toastBanner.classList.add("hidden"), 2400);
}

function showError(targetEl, msg) {
  if (!targetEl) {
    showToast(msg);
    return;
  }
  targetEl.textContent = msg;
  targetEl.classList.remove("hidden");
}

function hideError(targetEl) {
  if (!targetEl) return;
  targetEl.textContent = "";
  targetEl.classList.add("hidden");
}

function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function getCharacterById(charId) {
  return CHARACTER_ROSTER.find((c) => c.id === charId) || CHARACTER_ROSTER[0];
}

function getLobbyAvatarForPlayer(seedStr, existingPlayersMap = {}) {
  const usedImgs = new Set(
    Object.values(existingPlayersMap || {})
      .map((p) => p?.lobbyAvatarImg)
      .filter(Boolean)
  );
  const candidates = CHARACTER_ROSTER.map((c) => c.img);
  const unused = candidates.filter((img) => !usedImgs.has(img));
  const pool = unused.length > 0 ? unused : candidates;

  let hash = 0;
  const s = String(seedStr || "");
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  return pool[hash % pool.length];
}

function getPlayerRealAvatar(player) {
  if (!player) return CHARACTER_ROSTER[0].img;
  if (!player.characterId) {
    return player.lobbyAvatarImg || getLobbyAvatarForPlayer(player.id);
  }
  if (player.id === state.playerId && !state.identityRevealed && player.lobbyAvatarImg) {
    return player.lobbyAvatarImg;
  }
  return player.avatarImg || getCharacterById(player.characterId).img;
}

function getDawnConfigForRound(roundNum, alivePlayers) {
  const r = Math.max(1, Number(roundNum) || 1);
  const actionType = DAWN_ACTION_TYPES[(r - 1) % DAWN_ACTION_TYPES.length];
  const actor = alivePlayers.length > 0 ? alivePlayers[(r - 1) % alivePlayers.length] : null;
  const quizQuestion = DAWN_QUIZ_QUESTIONS[(r - 1) % DAWN_QUIZ_QUESTIONS.length];
  return { actionType, actor, quizQuestion };
}

// ----------------------------------------------------------------------------
// ASSEGNAZIONE RANDOM PERSONAGGI & OGGETTI
// Traditore: sempre Coltello come oggetto assegnato + oggetto random come alibi
// ----------------------------------------------------------------------------
function assignRolesAndItems(playersMap, traitorCount) {
  const playerIds = Object.keys(playersMap);
  const shuffledIds = shuffleArray(playerIds);
  const actualTraitors = Math.min(Math.max(1, Number(traitorCount) || 1), Math.max(1, playerIds.length - 1));

  const charPool = [];
  while (charPool.length < playerIds.length) {
    charPool.push(...shuffleArray(CHARACTER_ROSTER));
  }

  const itemPool = [];
  while (itemPool.length < playerIds.length * 2) {
    itemPool.push(...shuffleArray(SECRET_ITEMS));
  }

  const updatedPlayers = { ...playersMap };

  shuffledIds.forEach((pid, idx) => {
    const isTraitor = idx < actualTraitors;
    const assignedChar = charPool[idx];
    const randomItem = itemPool[idx];

    const items = isTraitor
      ? [{ ...TRAITOR_KNIFE_ITEM }, { ...randomItem }]
      : [{ ...randomItem }];

    updatedPlayers[pid] = {
      ...updatedPlayers[pid],
      role: isTraitor ? "traditore" : "fedele",
      characterId: assignedChar.id,
      characterName: assignedChar.name,
      characterImg: assignedChar.img,
      avatarImg: assignedChar.img,
      items,
      alive: true,
      readyForDay: false,
      votedFor: null,
      nightTarget: null
    };
  });

  return updatedPlayers;
}

// ----------------------------------------------------------------------------
// NAVIGAZIONE & RENDERING
// ----------------------------------------------------------------------------
function switchScreen(screenName) {
  document.querySelectorAll(".screen").forEach((s) => {
    s.classList.remove("active");
    s.classList.add("hidden");
  });

  const target =
    screenName === "home" ? el.homeScreen :
    screenName === "lobby" ? el.lobbyScreen :
    screenName === "briefing" ? el.briefingCard :
    screenName === "dawn" ? el.dawnScreen :
    screenName === "voting" ? el.gameScreen :
    screenName === "gameover" ? el.gameOverCard :
    null;

  if (target) {
    target.classList.remove("hidden");
    target.classList.add("active");
  }
}

function renderRoom() {
  const room = state.roomData;
  if (!room) {
    stopDawnTimer();
    removeCalmPreludeView();
    resetGameOverFullscreen();
    hideRoundTableScreen();
    state.lastPhaseKey = null;
    if (el.roomBadge) el.roomBadge.classList.add("hidden");
    if (el.exitRoomBtn) el.exitRoomBtn.classList.add("hidden");
    switchScreen("home");
    return;
  }

  if (el.roomBadge) {
    el.roomBadge.textContent = `STANZA: ${room.code}`;
    el.roomBadge.classList.remove("hidden");
  }
  if (el.exitRoomBtn) {
    el.exitRoomBtn.classList.remove("hidden");
  }

  if (room.status === "lobby") {
    stopDawnTimer();
    removeCalmPreludeView();
    resetGameOverFullscreen();
    hideRoundTableScreen();
    state.lastPhaseKey = "lobby";
    switchScreen("lobby");
    renderLobby(room);
  } else if (room.status === "finished" || room.phase === "gameover") {
    stopDawnTimer();
    removeCalmPreludeView();
    hideRoundTableScreen();
    injectRoundTableStyles();
    switchScreen("gameover");
    if (el.gameOverCard) {
      el.gameOverCard.classList.remove("hidden");
      el.gameOverCard.classList.add("active", "fullscreen-victory");
    }
    const players = Object.values(room.players || {});
    renderGameOver(room, players);
  } else if (room.status === "playing" && room.phase === "briefing") {
    stopDawnTimer();
    removeCalmPreludeView();
    resetGameOverFullscreen();
    hideRoundTableScreen();
    switchScreen("briefing");
    renderBriefing(room.players?.[state.playerId], Object.values(room.players || {}));
  } else if (room.status === "playing" && room.phase === "dawn") {
    resetGameOverFullscreen();
    hideRoundTableScreen();
    switchScreen("dawn");
    renderDawnActions(room);
  } else if (room.status === "playing") {
    stopDawnTimer();
    removeCalmPreludeView();
    resetGameOverFullscreen();
    switchScreen("voting");
    renderGame(room);
  }
}

function renderLobby(room) {
  const players = Object.values(room.players || {});
  const isHost = room.hostId === state.playerId;

  if (el.lobbyCodeDisplay) el.lobbyCodeDisplay.textContent = room.code;
  if (el.playerCountLabel) el.playerCountLabel.textContent = String(players.length);
  if (el.hostBadge) el.hostBadge.textContent = isHost ? "Sei l'organizzatore" : "In sala";
  if (el.traitorCountSelect) {
    el.traitorCountSelect.value = String(room.traitorCount || 1);
    el.traitorCountSelect.disabled = !isHost;
  }

  if (el.lobbyPlayersList) {
    el.lobbyPlayersList.innerHTML = "";
    players.forEach((p) => {
      const li = document.createElement("li");
      li.className = "player-item";
      const avatarSrc = getPlayerRealAvatar(p);
      li.innerHTML = `
        <span class="player-left">
          <span class="player-avatar-slot">
            <img src="${escapeAttr(avatarSrc)}" alt="${escapeAttr(p.name)}" class="avatar-img" onerror="this.style.display='none';" />
          </span>
          <span>${escapeHtml(p.name)}${p.id === state.playerId ? " (Tu)" : ""}</span>
        </span>
        <span class="pill">${p.id === room.hostId ? "Host" : "Pronto"}</span>
      `;
      el.lobbyPlayersList.appendChild(li);
    });
  }

  const hostControls = document.getElementById("hostLobbyControls");
  if (hostControls) {
    hostControls.classList.toggle("hidden", !isHost);
  }

  if (isHost) {
    if (el.startGameBtn) {
      el.startGameBtn.classList.remove("hidden");
      el.startGameBtn.disabled = players.length < 3;
      el.startGameBtn.textContent = players.length < 3 ? "Servono almeno 3 giocatori" : "Avvia Partita";
    }
    if (el.waitingHostMsg) el.waitingHostMsg.classList.add("hidden");
  } else {
    if (el.startGameBtn) el.startGameBtn.classList.add("hidden");
    if (el.waitingHostMsg) el.waitingHostMsg.classList.remove("hidden");
  }
}

function renderGame(room) {
  const players = Object.values(room.players || {});
  const alivePlayers = players.filter((p) => p.alive !== false);
  const me = room.players?.[state.playerId];

  if (el.aliveCounter) el.aliveCounter.textContent = `Vivi: ${alivePlayers.length}/${players.length}`;

  const phaseKey = `${room.status}:${room.round || 1}:${room.phase || "day"}`;
  if (state.lastPhaseKey && state.lastPhaseKey !== phaseKey) {
    state.selectedVoteId = null;
    triggerVisualEffect(el.phaseBanner, "phase-flash", 1400);
    if (room.phase === "night") {
      SFX.nightHit();
      triggerVisualEffect(el.tableStage, "stage-shake", 460);
    } else if (room.phase === "day") {
      SFX.dawn();
    }
  }
  state.lastPhaseKey = phaseKey;

  const isNight = room.phase === "night";
  if (el.phaseBanner) el.phaseBanner.classList.toggle("night-mode", isNight);

  if (el.gameplayCard) el.gameplayCard.classList.remove("hidden");
  if (el.gameScreen) {
    el.gameScreen.classList.remove("hidden");
    el.gameScreen.classList.add("active");
  }

  document.querySelectorAll(".round-num").forEach((node) => {
    node.textContent = String(room.round || 1);
  });

  if (el.phaseKicker) el.phaseKicker.textContent = `TURNO ${room.round || 1} • ${isNight ? "NOTTE" : "GIORNO"}`;
  if (el.phaseTitle) el.phaseTitle.textContent = isNight ? "Ombre sul Conclave" : "Tavola Rotonda";

  renderTableSeats(room, players, alivePlayers, me, isNight);
  renderActionPanel(room, me, alivePlayers, isNight);
  renderChat(room.messages || []);
}

// ----------------------------------------------------------------------------
// SCHERMATA D'ATTESA NEUTRA PRIMA DELLE AZIONI (40s, NO BARRA, DISSOLVENZA + AUDIO)
// ----------------------------------------------------------------------------
function completeDawnPrelude(room, roundNum) {
  if (state.dawnPreludeTransitioning) return;
  state.dawnPreludeTransitioning = true;
  stopDawnPrelude();
  SFX.preludeEnd();

  const preludeBox = document.getElementById("dawnCalmPreludeBox");
  const finalizeTransition = () => {
    state.dawnPreludeDoneRound = roundNum;
    state.dawnPreludeStartedAt = null;
    state.dawnPreludeTransitioning = false;
    removeCalmPreludeView();
    if (room) {
      renderDawnActions(room);
    }
  };

  if (preludeBox) {
    preludeBox.classList.add("fading-out");
    setTimeout(finalizeTransition, 650);
  } else {
    finalizeTransition();
  }
}

function renderDawnCalmPrelude(room, roundNum) {
  injectRoundTableStyles();
  stopDawnTimer();

  if (el.dawnActiveActorView) el.dawnActiveActorView.classList.add("hidden");
  if (el.dawnGroupQuizView) el.dawnGroupQuizView.classList.add("hidden");
  if (el.hostDawnForceBox) el.hostDawnForceBox.classList.add("hidden");

  if (el.dawnStepEyebrow) {
    el.dawnStepEyebrow.textContent = `ROUND ${roundNum} • SOGLIA DELLA NOTTE`;
  }
  if (el.dawnStepTitle) {
    el.dawnStepTitle.textContent = "Un attimo di silenzio...";
  }
  if (el.dawnTimerText) {
    el.dawnTimerText.textContent = "";
  }
  if (el.dawnTimerFill) {
    el.dawnTimerFill.style.width = "0%";
  }

  const hostScreen = el.dawnScreen || document.getElementById("screen-dawn-actions");
  if (!hostScreen) return;

  let preludeBox = document.getElementById("dawnCalmPreludeBox");
  if (!preludeBox) {
    preludeBox = document.createElement("div");
    preludeBox.id = "dawnCalmPreludeBox";
    preludeBox.className = "calm-prelude-card";
    preludeBox.innerHTML = `
      <div class="eyebrow">SILENZIO DEL REGNO</div>
      <p class="calm-prelude-quote">“È il momento prima della notte, dove tutto può accadere. Tieni gli occhi aperti”</p>
      <button id="skipDawnPreludeBtn" type="button" class="btn btn-outline btn-sm">Prosegui</button>
    `;
    hostScreen.appendChild(preludeBox);

    const skipBtn = document.getElementById("skipDawnPreludeBtn");
    if (skipBtn) {
      skipBtn.addEventListener("click", () => {
        SFX.click();
        completeDawnPrelude(state.roomData || room, roundNum);
      });
    }
  }

  if (!state.dawnPreludeStartedAt) {
    state.dawnPreludeStartedAt = Date.now();
  }

  const preludeDurationMs = 40000;
  stopDawnPrelude();
  state.dawnPreludeInterval = setInterval(() => {
    if (state.dawnPreludeTransitioning) return;
    const elapsed = Date.now() - state.dawnPreludeStartedAt;
    if (elapsed >= preludeDurationMs) {
      completeDawnPrelude(state.roomData || room, roundNum);
    }
  }, 150);
}

// ----------------------------------------------------------------------------
// AZIONI SEGRETE (#screen-dawn-actions) — COMPLETAMENTE ANONIME
// ----------------------------------------------------------------------------
function renderDawnActions(room) {
  const players = Object.values(room.players || {});
  const alivePlayers = players.filter((p) => p.alive !== false);
  const me = room.players?.[state.playerId];
  const roundNum = room.round || 1;
  const isHost = room.hostId === state.playerId;

  const phaseKey = `${room.status}:${roundNum}:dawn`;
  if (state.lastPhaseKey !== phaseKey) {
    state.lastPhaseKey = phaseKey;
    state.dawnSelectedTargetId = null;
    state.dawnSpyResult = null;
    state.dawnQuizChoiceId = null;
    state.dawnAdvancing = false;
    state.dawnPreludeTransitioning = false;
    state.dawnPreludeStartedAt = Date.now();
    SFX.dawn();
  }

  if (state.dawnPreludeDoneRound !== roundNum) {
    renderDawnCalmPrelude(room, roundNum);
    return;
  }

  removeCalmPreludeView();

  const { actionType, actor, quizQuestion } = getDawnConfigForRound(roundNum, alivePlayers);
  const isActor = Boolean(actor && me && me.alive !== false && actor.id === state.playerId);
  const actionAlreadyDone = state.dawnActionDoneRound === roundNum;

  if (el.dawnStepEyebrow) {
    el.dawnStepEyebrow.textContent = `ROUND ${roundNum} • IN ATTESA DELL'ALBA`;
  }
  if (el.dawnStepTitle) {
    el.dawnStepTitle.textContent = "Qualcuno compie una mossa nell'ombra...";
  }

  startDawnTimer(room, roundNum, isHost);

  if (el.hostDawnForceBox) {
    el.hostDawnForceBox.classList.toggle("hidden", !isHost);
  }

  if (isActor) {
    if (el.dawnActiveActorView) el.dawnActiveActorView.classList.remove("hidden");
    if (el.dawnGroupQuizView) el.dawnGroupQuizView.classList.add("hidden");

    if (el.dawnActorBadge) el.dawnActorBadge.textContent = actionType.badge;
    if (el.dawnActorHeadline) el.dawnActorHeadline.textContent = actionType.title;
    if (el.dawnActorInstruction) el.dawnActorInstruction.textContent = actionType.instruction;

    if (el.dawnTargetGrid) {
      el.dawnTargetGrid.innerHTML = "";
      const needsTarget = actionType.id !== "shuffle";
      const targets = alivePlayers.filter((p) => p.id !== state.playerId);

      if (needsTarget && !actionAlreadyDone) {
        targets.forEach((t) => {
          const btn = document.createElement("button");
          btn.type = "button";
          const selected = state.dawnSelectedTargetId === t.id;
          btn.className = `btn ${selected ? "btn-primary" : "btn-outline"} btn-sm`;
          btn.style.width = "100%";
          btn.style.marginBottom = "8px";
          btn.textContent = `${t.name} ${selected ? "✓ Selezionato" : ""}`;
          btn.addEventListener("click", () => {
            SFX.click();
            state.dawnSelectedTargetId = t.id;
            renderDawnActions(room);
          });
          el.dawnTargetGrid.appendChild(btn);
        });
      }
    }

    if (el.dawnResultCard) {
      if (state.dawnSpyResult) {
        el.dawnResultCard.classList.remove("hidden");
        if (el.dawnResultIconBox) {
          if (state.dawnSpyResult.img) {
            el.dawnResultIconBox.innerHTML = `<img src="${escapeAttr(state.dawnSpyResult.img)}" alt="${escapeAttr(state.dawnSpyResult.name)}" class="avatar-img" onerror="this.style.display='none';" />`;
          } else {
            el.dawnResultIconBox.innerHTML = `<span>${escapeHtml(state.dawnSpyResult.emoji || "🔭")}</span>`;
          }
        }
        if (el.dawnResultTitle) el.dawnResultTitle.textContent = state.dawnSpyResult.title;
        if (el.dawnResultDesc) el.dawnResultDesc.textContent = state.dawnSpyResult.desc;
      } else {
        el.dawnResultCard.classList.add("hidden");
      }
    }

    if (el.dawnPrimaryActionBtn) {
      const canConfirm =
        !actionAlreadyDone &&
        (actionType.id === "shuffle" || Boolean(state.dawnSelectedTargetId));
      el.dawnPrimaryActionBtn.disabled = !canConfirm;
      el.dawnPrimaryActionBtn.textContent = actionAlreadyDone
        ? "Mossa compiuta in silenzio..."
        : "Conferma Mossa Segreta";
    }
  } else {
    if (el.dawnActiveActorView) el.dawnActiveActorView.classList.add("hidden");
    if (el.dawnGroupQuizView) el.dawnGroupQuizView.classList.remove("hidden");

    if (el.dawnQuizQuestion) el.dawnQuizQuestion.textContent = quizQuestion;

    const quizSubmitted = state.dawnQuizSubmittedRound === roundNum;
    if (el.dawnQuizGrid) {
      el.dawnQuizGrid.innerHTML = "";
      alivePlayers
        .filter((p) => p.id !== state.playerId)
        .forEach((p) => {
          const btn = document.createElement("button");
          btn.type = "button";
          const picked = state.dawnQuizChoiceId === p.id;
          btn.className = `btn ${picked ? "btn-primary" : "btn-outline"} btn-sm`;
          btn.style.width = "100%";
          btn.style.marginBottom = "8px";
          btn.disabled = quizSubmitted;
          btn.textContent = `${p.name} ${picked ? "✓ Scelto" : ""}`;
          btn.addEventListener("click", () => {
            SFX.click();
            state.dawnQuizChoiceId = p.id;
            renderDawnActions(room);
          });
          el.dawnQuizGrid.appendChild(btn);
        });
    }

    if (el.dawnConfirmQuizBtn) {
      el.dawnConfirmQuizBtn.disabled = quizSubmitted || !state.dawnQuizChoiceId;
      el.dawnConfirmQuizBtn.textContent = quizSubmitted ? "Risposta registrata" : "Conferma";
    }

    if (el.dawnQuizFeedback) {
      if (quizSubmitted) {
        el.dawnQuizFeedback.textContent = "La tua risposta è stata annotata.";
        el.dawnQuizFeedback.classList.remove("hidden");
      } else {
        el.dawnQuizFeedback.classList.add("hidden");
      }
    }
  }
}

function startDawnTimer(room, roundNum, isHost) {
  stopDawnTimer();
  const durationSec = 25;
  const startedAt = room.dawnStartedAt || Date.now();

  const updateTick = async () => {
    const elapsedSec = Math.floor((Date.now() - startedAt) / 1000);
    const remaining = Math.max(0, durationSec - elapsedSec);
    const pct = Math.max(0, Math.min(100, (remaining / durationSec) * 100));

    if (el.dawnTimerText) {
      el.dawnTimerText.textContent = `${remaining}s`;
      el.dawnTimerText.classList.toggle("urgent", remaining <= 6);
    }
    if (el.dawnTimerFill) {
      el.dawnTimerFill.style.width = `${pct}%`;
      el.dawnTimerFill.classList.toggle("urgent", remaining <= 6);
    }

    if (remaining <= 0 && isHost && !state.dawnAdvancing) {
      state.dawnAdvancing = true;
      stopDawnTimer();
      await finishDawnPhase(room, roundNum);
    }
  };

  updateTick();
  state.dawnTimerInterval = setInterval(updateTick, 250);
}

function buildSpyExclusiveClue(targetPlayer, roundNum, room) {
  const clueMode = Math.random() < 0.5 ? "action" : "item";
  const roundActions = room.dawnActionsLog?.[roundNum] || {};
  const recordedAction = roundActions[targetPlayer.id] || null;

  if (clueMode === "action") {
    if (recordedAction) {
      const typeMeta = DAWN_ACTION_TYPES.find((t) => t.id === recordedAction.typeId);
      const actionLabel = typeMeta ? typeMeta.label : recordedAction.typeId;
      return {
        emoji: typeMeta ? typeMeta.badge : "🕵️",
        img: null,
        name: targetPlayer.name,
        title: `Azione rilevata su ${targetPlayer.name}`,
        desc: `${targetPlayer.name} ha compiuto un'azione: ${actionLabel}.`
      };
    }
    return {
      emoji: "🤫",
      img: null,
      name: targetPlayer.name,
      title: `Nessuna azione su ${targetPlayer.name}`,
      desc: `${targetPlayer.name} non ha compiuto alcuna azione finora.`
    };
  }

  const targetItems = Array.isArray(targetPlayer.items) && targetPlayer.items.length > 0
    ? targetPlayer.items
    : [SECRET_ITEMS[0]];
  const heldItem = targetItems[0];

  return {
    emoji: heldItem.emoji || "🎒",
    img: heldItem.img || null,
    name: targetPlayer.name,
    title: `Oggetto in mano a ${targetPlayer.name}`,
    desc: `${targetPlayer.name} ha in mano: ${heldItem.name}.`
  };
}

async function confirmDawnSecretAction() {
  const room = state.roomData;
  if (!room || room.phase !== "dawn") return;
  const roundNum = room.round || 1;
  if (state.dawnActionDoneRound === roundNum) return;

  const players = Object.values(room.players || {});
  const alivePlayers = players.filter((p) => p.alive !== false);
  const { actionType, actor } = getDawnConfigForRound(roundNum, alivePlayers);
  if (!actor || actor.id !== state.playerId) return;

  SFX.reveal();
  const playersMap = { ...(room.players || {}) };
  const actorPlayer = playersMap[state.playerId];
  if (!actorPlayer) return;

  const actorItems = Array.isArray(actorPlayer.items) && actorPlayer.items.length > 0
    ? [...actorPlayer.items]
    : [{ ...SECRET_ITEMS[0] }];

  const targetId = state.dawnSelectedTargetId;
  const targetPlayer = targetId ? playersMap[targetId] : null;

  if (actionType.id === "steal" && targetPlayer) {
    const targetItems = Array.isArray(targetPlayer.items) && targetPlayer.items.length > 0
      ? [...targetPlayer.items]
      : [{ ...SECRET_ITEMS[0] }];
    const stolenItem = targetItems.shift();
    actorItems.unshift(stolenItem);
    playersMap[targetId] = { ...targetPlayer, items: targetItems };
    playersMap[state.playerId] = { ...actorPlayer, items: actorItems };
  } else if (actionType.id === "swap" && targetPlayer) {
    const targetItems = Array.isArray(targetPlayer.items) && targetPlayer.items.length > 0
      ? [...targetPlayer.items]
      : [{ ...SECRET_ITEMS[0] }];
    const myFirst = actorItems[0];
    const theirFirst = targetItems[0];
    actorItems[0] = theirFirst;
    targetItems[0] = myFirst;
    playersMap[targetId] = { ...targetPlayer, items: targetItems };
    playersMap[state.playerId] = { ...actorPlayer, items: actorItems };
  } else if (actionType.id === "shuffle") {
    const aliveIds = alivePlayers.map((p) => p.id);
    const primaryPool = shuffleArray(
      aliveIds.map((id) => {
        const list = playersMap[id]?.items || [];
        return list[0] || { ...SECRET_ITEMS[0] };
      })
    );
    aliveIds.forEach((id, idx) => {
      const list = Array.isArray(playersMap[id]?.items) ? [...playersMap[id].items] : [];
      list[0] = primaryPool[idx];
      playersMap[id] = { ...playersMap[id], items: list };
    });
  } else if (actionType.id === "spy" && targetPlayer) {
    state.dawnSpyResult = buildSpyExclusiveClue(targetPlayer, roundNum, room);
  }

  state.dawnActionDoneRound = roundNum;

  const prevLog = room.dawnActionsLog || {};
  const prevRoundLog = prevLog[roundNum] || {};
  const updatedDawnLog = {
    ...prevLog,
    [roundNum]: {
      ...prevRoundLog,
      [state.playerId]: {
        typeId: actionType.id,
        targetId: targetId || null,
        ts: Date.now()
      }
    }
  };

  await rtdbUpdate(rtdbRef(db, `rooms/${room.code}`), {
    players: playersMap,
    dawnActionsLog: updatedDawnLog
  });
  showToast("Mossa compiuta in segreto.");
  renderDawnActions(room);
}

async function confirmDawnQuizAnswer() {
  const room = state.roomData;
  if (!room || room.phase !== "dawn" || !state.dawnQuizChoiceId) return;
  const roundNum = room.round || 1;
  if (state.dawnQuizSubmittedRound === roundNum) return;

  SFX.vote();
  state.dawnQuizSubmittedRound = roundNum;
  showToast("Risposta del quiz registrata.");
  renderDawnActions(room);
}

async function finishDawnPhase(room, roundNum) {
  const latestRoom = state.roomData || room;
  if (!latestRoom || latestRoom.hostId !== state.playerId) return;

  SFX.dawn();
  await rtdbUpdate(rtdbRef(db, `rooms/${latestRoom.code}`), {
    phase: "day",
    round: roundNum || latestRoom.round || 1,
    dawnStartedAt: null
  });
}

function renderBriefing(me, players) {
  if (!me) return;

  const frontEl = el.revealCover || document.querySelector("#secretRoleCard .secret-card-front");
  const cardEl = document.getElementById("secretRoleCard");

  if (!state.identityRevealed) {
    if (frontEl) frontEl.classList.remove("hidden");
    if (el.identityRevealedBox) el.identityRevealedBox.classList.add("hidden");
    if (el.readyNextPhaseBtn) el.readyNextPhaseBtn.classList.add("hidden");
    if (cardEl) cardEl.classList.remove("revealed-faithful", "revealed-traitor");
    return;
  }

  if (frontEl) frontEl.classList.add("hidden");
  if (el.identityRevealedBox) el.identityRevealedBox.classList.remove("hidden");
  if (el.readyNextPhaseBtn) el.readyNextPhaseBtn.classList.remove("hidden");

  const charInfo = getCharacterById(me.characterId);
  const avatarBox = document.getElementById("roleAvatarBox");
  if (avatarBox) {
    avatarBox.innerHTML = `<img src="${escapeAttr(getPlayerRealAvatar(me))}" alt="${escapeAttr(charInfo.name)}" class="avatar-img" onerror="this.style.display='none';" />`;
  }

  const isTraitor = me.role === "traditore";
  if (cardEl) {
    cardEl.classList.remove("revealed-faithful", "revealed-traitor");
    cardEl.classList.add(isTraitor ? "revealed-traitor" : "revealed-faithful");
  }

  if (el.myCharacterName) el.myCharacterName.textContent = charInfo.name;
  if (el.myFactionBadge) {
    el.myFactionBadge.textContent = isTraitor ? "TRADITORE" : "FEDELE";
    el.myFactionBadge.className = `role-pill ${isTraitor ? "traditore" : "fedele"}`;
  }

  if (el.myFactionHeading) el.myFactionHeading.textContent = isTraitor ? "SEI UN TRADITORE" : "SEI UN FEDELE";
  if (el.myFactionDesc) {
    el.myFactionDesc.textContent = isTraitor
      ? "Elimina i Fedeli senza farti scoprire. Hai il Coltello e un oggetto di depistaggio."
      : "Indaga, confrontati con gli altri giocatori e vota per esiliare i Traditori.";
  }

  const items = Array.isArray(me.items) && me.items.length > 0 ? me.items : [SECRET_ITEMS[0]];
  const primaryItem = isTraitor ? { ...TRAITOR_KNIFE_ITEM } : items[0];
  const alibiItem = isTraitor ? (items[1] || items[0]) : null;

  const itemImgBox = document.getElementById("initialItemImgBox");
  const itemNameEl = document.getElementById("initialItemName");
  const itemNoteEl = document.getElementById("initialItemNote");

  if (itemImgBox && primaryItem) {
    itemImgBox.innerHTML = `<img src="${escapeAttr(primaryItem.img)}" alt="${escapeAttr(primaryItem.name)}" class="avatar-img" onerror="this.style.display='none';" />`;
  }
  if (itemNameEl && primaryItem) {
    itemNameEl.textContent = primaryItem.name;
  }
  if (itemNoteEl && primaryItem) {
    itemNoteEl.textContent = primaryItem.desc;
  }

  const coverBox = document.getElementById("coverItemBox");
  const coverImgBox = document.getElementById("coverItemImgBox");
  const coverNameEl = document.getElementById("coverItemName");

  if (coverBox) {
    if (isTraitor && alibiItem) {
      coverBox.classList.remove("hidden");
      if (coverImgBox) {
        coverImgBox.innerHTML = `<img src="${escapeAttr(alibiItem.img)}" alt="${escapeAttr(alibiItem.name)}" class="avatar-img" onerror="this.style.display='none';" />`;
      }
      if (coverNameEl) {
        coverNameEl.textContent = alibiItem.name;
      }
    } else {
      coverBox.classList.add("hidden");
    }
  }

  const readyCount = players.filter((p) => p.readyForDay).length;
  if (el.readyStatusText) el.readyStatusText.textContent = `Giocatori pronti: ${readyCount}/${players.length}`;
  if (el.readyNextPhaseBtn) {
    el.readyNextPhaseBtn.disabled = Boolean(me.readyForDay);
    el.readyNextPhaseBtn.textContent = me.readyForDay ? "In attesa degli altri..." : "Ho memorizzato tutto — Pronto!";
  }
}

function renderTableSeats(room, players, alivePlayers, me, isNight) {
  if (!el.tablePlayersGrid) return;
  injectRoundTableStyles();

  const arena = el.tableStage || el.tablePlayersGrid.parentElement;
  if (arena) {
    arena.classList.add("round-table-arena");
    applyRoundTableBackground(arena);

    let centerDisc = arena.querySelector(".round-table-center-disc");
    if (!centerDisc) {
      centerDisc = document.createElement("div");
      centerDisc.className = "round-table-center-disc";
      arena.appendChild(centerDisc);
    }
    centerDisc.innerHTML = `
      <span class="round-table-center-label">
        ${isNight ? "NOTTE<br>SULLA CORTE" : "TAVOLA<br>ROTONDA"}
      </span>
    `;
  }

  el.tablePlayersGrid.innerHTML = "";
  el.tablePlayersGrid.style.position = "static";
  el.tablePlayersGrid.style.width = "100%";
  el.tablePlayersGrid.style.height = "100%";

  const alreadyVoted = Boolean(me?.votedFor);
  const canVote = Boolean(!isNight && me && me.alive !== false && !alreadyVoted);
  const totalSeats = Math.max(1, players.length);
  const radiusX = 36;
  const radiusY = 34;

  players.forEach((p, idx) => {
    const angle = (2 * Math.PI * idx) / totalSeats - Math.PI / 2;
    const seatX = 50 + radiusX * Math.cos(angle);
    const seatY = 50 + radiusY * Math.sin(angle);

    const avatarSrc = getPlayerRealAvatar(p);
    const isSelf = p.id === state.playerId;
    const isDead = p.alive === false;
    const isSelectable = Boolean(canVote && !isSelf && !isDead);
    const isSelected = state.selectedVoteId === p.id;
    const wasVotedByMe = me?.votedFor === p.id;

    const card = document.createElement("div");
    card.className = `player-item round-table-seat${isDead ? " dead" : ""}${isSelf ? " me" : ""}${isSelected ? " selected" : ""}`;
    card.style.setProperty("--seat-x", `${seatX.toFixed(1)}%`);
    card.style.setProperty("--seat-y", `${seatY.toFixed(1)}%`);
    if (isSelectable) {
      card.style.cursor = "pointer";
    }

    let badgeText = "In attesa";
    if (isDead) {
      badgeText = "Eliminato";
    } else if (isNight) {
      badgeText = "Notte";
    } else if (wasVotedByMe || isSelected) {
      badgeText = "✓ Scelto";
    } else if (isSelectable) {
      badgeText = "Vota";
    }

    card.innerHTML = `
      <span class="player-avatar-slot">
        <img src="${escapeAttr(avatarSrc)}" alt="${escapeAttr(p.name)}" class="avatar-img" onerror="this.style.display='none';" />
      </span>
      <span class="seat-name">${escapeHtml(p.name)}${isSelf ? " (Tu)" : ""}</span>
      <span class="pill">${escapeHtml(badgeText)}</span>
    `;

    if (isSelectable) {
      card.addEventListener("click", () => {
        SFX.click();
        state.selectedVoteId = p.id;
        renderTableSeats(room, players, alivePlayers, me, isNight);
        renderActionPanel(room, me, alivePlayers, isNight);
      });
    }

    el.tablePlayersGrid.appendChild(card);
  });

  if (el.voteProgressText) {
    const totalVoters = alivePlayers.length;
    const votesCast = alivePlayers.filter((p) => Boolean(p.votedFor)).length;
    el.voteProgressText.textContent = `Voti registrati: ${votesCast}/${totalVoters}`;
  }

  if (el.confirmVoteBtn) {
    if (!isNight && me && me.alive !== false) {
      el.confirmVoteBtn.classList.remove("hidden");
      if (alreadyVoted) {
        el.confirmVoteBtn.disabled = true;
        el.confirmVoteBtn.textContent = "Voto Confermato";
      } else {
        el.confirmVoteBtn.disabled = !state.selectedVoteId;
        el.confirmVoteBtn.textContent = state.selectedVoteId ? "Conferma Voto" : "Seleziona un giocatore";
      }
    } else {
      el.confirmVoteBtn.disabled = true;
    }
  }
}

function renderActionPanel(room, me, alivePlayers, isNight) {
  const isHost = room.hostId === state.playerId;

  if (el.actionPanel) {
    el.actionPanel.innerHTML = "";
    if (!me || me.alive === false) {
      el.actionPanel.innerHTML = `<p class="wait-note">Sei fuori dal gioco: puoi osservare l'andamento e scrivere in chat.</p>`;
    } else if (isNight) {
      if (me.role === "traditore") {
        const title = document.createElement("div");
        title.className = "eyebrow";
        title.textContent = me.nightTarget ? "Bersaglio notturno scelto" : "Scegli un bersaglio nella notte";
        el.actionPanel.appendChild(title);

        alivePlayers
          .filter((p) => p.id !== state.playerId && p.role !== "traditore")
          .forEach((target) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn btn-danger btn-sm";
            btn.style.width = "100%";
            btn.style.marginTop = "8px";
            btn.disabled = Boolean(me.nightTarget);
            btn.textContent = `${target.name} ${me.nightTarget === target.id ? "🗡️ Colpito" : "• Colpisci"}`;
            btn.addEventListener("click", () => selectNightTarget(target.id));
            el.actionPanel.appendChild(btn);
          });
      } else {
        el.actionPanel.innerHTML = `<p class="wait-note">È notte: resta in silenzio mentre il Traditore agisce nell'ombra...</p>`;
      }
    }
  }

  const votingCard = document.querySelector("#screen-voting .glass-panel");
  if (!votingCard) return;

  let hostControlBox = document.getElementById("hostPhaseAdvanceBox");
  if (!hostControlBox) {
    hostControlBox = document.createElement("div");
    hostControlBox.id = "hostPhaseAdvanceBox";
    hostControlBox.style.marginTop = "12px";
    const chatBox = votingCard.querySelector(".general-chat-box");
    if (chatBox) {
      votingCard.insertBefore(hostControlBox, chatBox);
    } else {
      votingCard.appendChild(hostControlBox);
    }
  }

  hostControlBox.innerHTML = "";
  if (!isHost) {
    hostControlBox.classList.add("hidden");
    return;
  }

  hostControlBox.classList.remove("hidden");
  const advBtn = document.createElement("button");
  advBtn.type = "button";
  advBtn.className = "btn btn-secondary btn-sm";
  advBtn.style.width = "100%";
  if (!isNight) {
    advBtn.textContent = "Chiudi Votazione e Passa alla Notte";
    advBtn.addEventListener("click", () => resolveDayVotes());
  } else {
    advBtn.textContent = "Svela l'Alba e Avvia Azioni";
    advBtn.addEventListener("click", () => resolveNightAction());
  }
  hostControlBox.appendChild(advBtn);
}

function renderChat(messagesList) {
  if (!el.chatMessages) return;
  const msgs = Array.isArray(messagesList) ? messagesList : Object.values(messagesList || {});
  el.chatMessages.innerHTML = "";
  msgs.slice(-40).forEach((m) => {
    const div = document.createElement("div");
    div.className = `player-item${m.system ? " system" : ""}`;
    div.textContent = m.system ? m.text : `${m.sender}: ${m.text}`;
    el.chatMessages.appendChild(div);
  });
  el.chatMessages.scrollTop = el.chatMessages.scrollHeight;
}

function renderGameOver(room, players) {
  const traitorsAlive = players.filter((p) => p.alive !== false && p.role === "traditore").length;
  const isTraitorsWin = traitorsAlive > 0;

  if (!state.victorySoundPlayed) {
    state.victorySoundPlayed = true;
    SFX.victory();
  }

  if (el.gameOverCard) {
    el.gameOverCard.classList.toggle("victory-traitors", isTraitorsWin);
    el.gameOverCard.classList.toggle("victory-faithful", !isTraitorsWin);
    el.gameOverCard.scrollTop = 0;
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
  renderVictorySparks(isTraitorsWin);

  if (el.winnerTitle && el.winnerSubtitle) {
    if (isTraitorsWin) {
      el.winnerTitle.textContent = "VINCONO I TRADITORI";
      el.winnerSubtitle.textContent = "L'ombra ha prevalso sul Conclave.";
    } else {
      el.winnerTitle.textContent = "VINCONO I FEDELI";
      el.winnerSubtitle.textContent = "Tutti i Traditori sono stati smascherati.";
    }
  }

  if (!el.finalRosterList) return;
  el.finalRosterList.innerHTML = "";
  players.forEach((p) => {
    const charInfo = getCharacterById(p.characterId);
    const avatarSrc = p.avatarImg || charInfo.img;
    const row = document.createElement("li");
    row.className = "player-item";
    row.innerHTML = `
      <span class="player-left">
        <span class="player-avatar-slot">
          <img src="${escapeAttr(avatarSrc)}" alt="${escapeAttr(p.name)}" class="avatar-img" onerror="this.style.display='none';" />
        </span>
        <span>${escapeHtml(p.name)} — ${escapeHtml(charInfo.name)}</span>
      </span>
      <span class="pill">${p.role === "traditore" ? "Traditore" : "Fedele"}</span>
    `;
    el.finalRosterList.appendChild(row);
  });
}

// ----------------------------------------------------------------------------
// AZIONI STANZA & TURNI
// ----------------------------------------------------------------------------
async function createRoom() {
  SFX.click();
  hideError(el.homeError);
  const name = el.playerNameInput ? el.playerNameInput.value.trim() : "";
  if (!name) {
    showError(el.homeError, "Inserisci il tuo nick prima di creare una stanza.");
    return;
  }

  const ok = await initFirebase();
  if (!ok) {
    showError(el.homeError, "Firebase non è configurato o non è raggiungibile.");
    return;
  }

  state.playerName = name;
  localStorage.setItem("traditore_name", name);
  state.identityRevealed = false;
  state.selectedVoteId = null;
  state.dawnPreludeDoneRound = null;
  state.dawnPreludeStartedAt = null;
  state.dawnPreludeTransitioning = false;
  state.dawnActionDoneRound = null;
  state.dawnQuizSubmittedRound = null;

  const code = generateRoomCode();
  const lobbyAvatarImg = getLobbyAvatarForPlayer(state.playerId, {});
  const roomPayload = {
    code,
    hostId: state.playerId,
    status: "lobby",
    phase: "briefing",
    round: 1,
    traitorCount: 1,
    createdAt: Date.now(),
    players: {
      [state.playerId]: {
        id: state.playerId,
        name,
        lobbyAvatarImg,
        joinedAt: Date.now(),
        alive: true
      }
    },
    messages: [
      { text: `${name} ha aperto una nuova stanza.`, system: true, ts: Date.now() }
    ]
  };

  await rtdbSet(rtdbRef(db, `rooms/${code}`), roomPayload);
  SFX.join();
  subscribeToRoom(code);
}

async function joinRoom() {
  SFX.click();
  hideError(el.homeError);
  const name = el.playerNameInput ? el.playerNameInput.value.trim() : "";
  const code = el.joinCodeInput ? el.joinCodeInput.value.trim().toUpperCase() : "";

  if (!name) {
    showError(el.homeError, "Inserisci il tuo nick per entrare.");
    return;
  }
  if (!code) {
    showError(el.homeError, "Inserisci il codice stanza.");
    return;
  }

  const ok = await initFirebase();
  if (!ok) {
    showError(el.homeError, "Firebase non è configurato o non è raggiungibile.");
    return;
  }

  const snap = await rtdbGet(rtdbRef(db, `rooms/${code}`));
  if (!snap.exists()) {
    showError(el.homeError, `La stanza ${code} non esiste.`);
    return;
  }

  state.playerName = name;
  localStorage.setItem("traditore_name", name);
  state.identityRevealed = false;
  state.selectedVoteId = null;
  state.dawnPreludeDoneRound = null;
  state.dawnPreludeStartedAt = null;
  state.dawnPreludeTransitioning = false;
  state.dawnActionDoneRound = null;
  state.dawnQuizSubmittedRound = null;

  const existingRoom = snap.val() || {};
  const lobbyAvatarImg = getLobbyAvatarForPlayer(state.playerId, existingRoom.players || {});

  await rtdbSet(rtdbRef(db, `rooms/${code}/players/${state.playerId}`), {
    id: state.playerId,
    name,
    lobbyAvatarImg,
    joinedAt: Date.now(),
    alive: true
  });

  SFX.join();
  subscribeToRoom(code);
}

function subscribeToRoom(code) {
  if (state.unsubscribeRoom) {
    state.unsubscribeRoom();
    state.unsubscribeRoom = null;
  }
  state.roomCode = code;
  const roomRef = rtdbRef(db, `rooms/${code}`);
  state.unsubscribeRoom = rtdbOnValue(roomRef, (snapshot) => {
    if (!snapshot.exists()) {
      state.roomCode = null;
      state.roomData = null;
      renderRoom();
      return;
    }
    state.roomData = snapshot.val();
    renderRoom();
  });
}

async function startGame() {
  SFX.startGame();
  const room = state.roomData;
  if (!room || room.hostId !== state.playerId) return;

  const players = Object.values(room.players || {});
  if (players.length < 3) {
    showError(el.lobbyError, "Servono almeno 3 giocatori per iniziare.");
    return;
  }

  hideError(el.lobbyError);
  state.identityRevealed = false;
  state.selectedVoteId = null;
  state.dawnPreludeDoneRound = null;
  state.dawnPreludeStartedAt = null;
  state.dawnPreludeTransitioning = false;
  state.dawnActionDoneRound = null;
  state.dawnQuizSubmittedRound = null;
  resetGameOverFullscreen();

  const traitorCount = el.traitorCountSelect ? (Number(el.traitorCountSelect.value) || 1) : 1;
  const assignedPlayers = assignRolesAndItems(room.players, traitorCount);

  await rtdbUpdate(rtdbRef(db, `rooms/${room.code}`), {
    status: "playing",
    phase: "briefing",
    round: 1,
    traitorCount,
    dawnActionsLog: {},
    players: assignedPlayers,
    messages: [
      ...(Array.isArray(room.messages) ? room.messages : Object.values(room.messages || {})),
      {
        text: "La partita è iniziata! Scopri la tua identità e i tuoi oggetti.",
        system: true,
        ts: Date.now()
      }
    ]
  });
}

async function markReadyForDay() {
  SFX.click();
  const room = state.roomData;
  if (!room || !room.players?.[state.playerId]) return;

  await rtdbUpdate(rtdbRef(db, `rooms/${room.code}/players/${state.playerId}`), {
    readyForDay: true
  });

  const updatedSnap = await rtdbGet(rtdbRef(db, `rooms/${room.code}`));
  const latestRoom = updatedSnap.val();
  if (!latestRoom) return;

  const allPlayers = Object.values(latestRoom.players || {});
  const allReady = allPlayers.length > 0 && allPlayers.every((p) => p.readyForDay);

  if (allReady && latestRoom.phase === "briefing") {
    SFX.dawn();
    await rtdbUpdate(rtdbRef(db, `rooms/${room.code}`), {
      phase: "dawn",
      dawnStartedAt: Date.now()
    });
  }
}

async function castDayVote(targetId) {
  const room = state.roomData;
  if (!room || room.phase !== "day" || !targetId) return;

  SFX.vote();
  await rtdbUpdate(rtdbRef(db, `rooms/${room.code}/players/${state.playerId}`), {
    votedFor: targetId
  });
  state.selectedVoteId = null;
  showToast("Voto registrato.");
}

async function resolveDayVotes() {
  SFX.exile();
  triggerVisualEffect(el.tableStage, "stage-shake", 460);
  const room = state.roomData;
  if (!room || room.hostId !== state.playerId) return;

  const playersMap = { ...(room.players || {}) };
  const tally = {};
  Object.values(playersMap).forEach((p) => {
    if (p.alive !== false && p.votedFor) {
      tally[p.votedFor] = (tally[p.votedFor] || 0) + 1;
    }
  });

  let exiledId = null;
  let maxVotes = 0;
  Object.entries(tally).forEach(([pid, count]) => {
    if (count > maxVotes) {
      maxVotes = count;
      exiledId = pid;
    }
  });

  const msgs = Array.isArray(room.messages)
    ? [...room.messages]
    : Object.values(room.messages || {});

  if (exiledId && playersMap[exiledId]) {
    playersMap[exiledId] = { ...playersMap[exiledId], alive: false };
    msgs.push({
      text: `${playersMap[exiledId].name} è stato esiliato dal voto del Conclave.`,
      system: true,
      ts: Date.now()
    });
  } else {
    msgs.push({
      text: "Nessun giocatore è stato esiliato oggi.",
      system: true,
      ts: Date.now()
    });
  }

  Object.keys(playersMap).forEach((pid) => {
    playersMap[pid] = { ...playersMap[pid], votedFor: null };
  });

  const nextStatus = checkWinnerStatus(playersMap);
  await rtdbUpdate(rtdbRef(db, `rooms/${room.code}`), {
    players: playersMap,
    phase: nextStatus === "finished" ? "gameover" : "night",
    status: nextStatus,
    messages: msgs
  });
}

async function selectNightTarget(targetId) {
  SFX.nightHit();
  const room = state.roomData;
  if (!room || room.phase !== "night") return;

  await rtdbUpdate(rtdbRef(db, `rooms/${room.code}/players/${state.playerId}`), {
    nightTarget: targetId
  });
  showToast("Scelta notturna confermata.");
}

async function resolveNightAction() {
  SFX.dawn();
  const room = state.roomData;
  if (!room || room.hostId !== state.playerId) return;

  const playersMap = { ...(room.players || {}) };
  const targets = Object.values(playersMap)
    .filter((p) => p.alive !== false && p.role === "traditore" && p.nightTarget)
    .map((p) => p.nightTarget);

  const msgs = Array.isArray(room.messages)
    ? [...room.messages]
    : Object.values(room.messages || {});

  if (targets.length > 0) {
    const victimId = targets[0];
    if (playersMap[victimId]) {
      playersMap[victimId] = { ...playersMap[victimId], alive: false };
      msgs.push({
        text: `All'alba si scopre che ${playersMap[victimId].name} non è sopravvissuto alla notte.`,
        system: true,
        ts: Date.now()
      });
      if (el.slashHeadline) {
        el.slashHeadline.textContent = `${playersMap[victimId].name} è stato assassinato nella notte.`;
      }
      if (el.slashOverlay) {
        el.slashOverlay.classList.remove("hidden");
      }
    }
  } else {
    msgs.push({
      text: "L'alba sorge senza nuove vittime.",
      system: true,
      ts: Date.now()
    });
  }

  Object.keys(playersMap).forEach((pid) => {
    playersMap[pid] = { ...playersMap[pid], nightTarget: null, votedFor: null };
  });

  const nextStatus = checkWinnerStatus(playersMap);
  const nextRound = (room.round || 1) + 1;
  await rtdbUpdate(rtdbRef(db, `rooms/${room.code}`), {
    players: playersMap,
    phase: nextStatus === "finished" ? "gameover" : "dawn",
    round: nextRound,
    status: nextStatus,
    dawnStartedAt: nextStatus === "finished" ? null : Date.now(),
    messages: msgs
  });
}

function checkWinnerStatus(playersMap) {
  const alive = Object.values(playersMap).filter((p) => p.alive !== false);
  const aliveTraitors = alive.filter((p) => p.role === "traditore").length;
  const aliveFaithful = alive.length - aliveTraitors;

  if (aliveTraitors <= 0 || aliveTraitors >= aliveFaithful) {
    return "finished";
  }
  return "playing";
}

async function sendChatMessage(e) {
  if (e && typeof e.preventDefault === "function") e.preventDefault();
  const room = state.roomData;
  const text = el.chatInput ? el.chatInput.value.trim() : "";
  if (!room || !text) return;

  SFX.chat();
  const me = room.players?.[state.playerId];
  const msgs = Array.isArray(room.messages)
    ? [...room.messages]
    : Object.values(room.messages || {});

  msgs.push({
    sender: me?.name || state.playerName || "Giocatore",
    text,
    system: false,
    ts: Date.now()
  });

  if (el.chatInput) el.chatInput.value = "";
  await rtdbUpdate(rtdbRef(db, `rooms/${room.code}`), {
    messages: msgs
  });
}

async function leaveRoom() {
  SFX.click();
  stopDawnTimer();
  removeCalmPreludeView();
  resetGameOverFullscreen();
  hideRoundTableScreen();
  const room = state.roomData;
  const code = state.roomCode;

  if (state.unsubscribeRoom) {
    state.unsubscribeRoom();
    state.unsubscribeRoom = null;
  }

  if (db && code && room?.players?.[state.playerId]) {
    try {
      const remainingPlayers = { ...(room.players || {}) };
      delete remainingPlayers[state.playerId];

      const remIds = Object.keys(remainingPlayers);
      if (remIds.length === 0) {
        await rtdbSet(rtdbRef(db, `rooms/${code}`), null);
      } else {
        const nextHostId = room.hostId === state.playerId ? remIds[0] : room.hostId;
        await rtdbUpdate(rtdbRef(db, `rooms/${code}`), {
          players: remainingPlayers,
          hostId: nextHostId
        });
      }
    } catch {
      // ignora errori di rete in uscita
    }
  }

  state.roomCode = null;
  state.roomData = null;
  state.identityRevealed = false;
  state.selectedVoteId = null;
  renderRoom();
}

function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeAttr(str) {
  return escapeHtml(str);
}

// ----------------------------------------------------------------------------
// EVENT LISTENERS
// ----------------------------------------------------------------------------
hideOverlay();
injectRoundTableStyles();

if (el.playerNameInput) el.playerNameInput.value = state.playerName;
if (el.createRoomBtn) el.createRoomBtn.addEventListener("click", createRoom);
if (el.joinRoomBtn) el.joinRoomBtn.addEventListener("click", joinRoom);
if (el.startGameBtn) el.startGameBtn.addEventListener("click", startGame);
if (el.playAgainBtn) el.playAgainBtn.addEventListener("click", startGame);
if (el.exitRoomBtn) el.exitRoomBtn.addEventListener("click", leaveRoom);

if (el.confirmVoteBtn) {
  el.confirmVoteBtn.addEventListener("click", async () => {
    if (!state.selectedVoteId) return;
    await castDayVote(state.selectedVoteId);
  });
}

if (el.dawnPrimaryActionBtn) {
  el.dawnPrimaryActionBtn.addEventListener("click", confirmDawnSecretAction);
}
if (el.dawnConfirmQuizBtn) {
  el.dawnConfirmQuizBtn.addEventListener("click", confirmDawnQuizAnswer);
}
if (el.forceNextDawnStepBtn) {
  el.forceNextDawnStepBtn.addEventListener("click", async () => {
    const room = state.roomData;
    if (!room || room.hostId !== state.playerId) return;
    SFX.click();
    stopDawnTimer();
    await finishDawnPhase(room, room.round || 1);
  });
}

if (el.slashOverlay) {
  el.slashOverlay.addEventListener("click", () => {
    SFX.click();
    hideOverlay();
  });
}

if (el.traitorCountSelect) {
  el.traitorCountSelect.addEventListener("change", async () => {
    SFX.click();
    const room = state.roomData;
    if (!room || room.hostId !== state.playerId) return;
    await rtdbUpdate(rtdbRef(db, `rooms/${room.code}`), {
      traitorCount: Number(el.traitorCountSelect.value) || 1
    });
  });
}

if (el.copyCodeBtn) {
  el.copyCodeBtn.addEventListener("click", async () => {
    SFX.click();
    if (!state.roomCode) return;
    try {
      await navigator.clipboard.writeText(state.roomCode);
      showToast(`Codice ${state.roomCode} copiato.`);
    } catch {
      showToast(`Codice stanza: ${state.roomCode}`);
    }
  });
}

if (el.shareInviteBtn) {
  el.shareInviteBtn.addEventListener("click", async () => {
    SFX.click();
    const url = `${window.location.origin}${window.location.pathname}`;
    const text = `Unisciti alla mia partita su Il Traditore! Codice stanza: ${state.roomCode || ""} — ${url}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Il Traditore", text, url });
        return;
      } catch {
        // fallback toast
      }
    }
    showToast("Link e codice pronti per la condivisione.");
  });
}

if (el.revealIdentityBtn) {
  el.revealIdentityBtn.addEventListener("click", () => {
    SFX.reveal();
    state.identityRevealed = true;
    renderRoom();
  });
}

const secretCardEl = document.getElementById("secretRoleCard");
if (secretCardEl) {
  secretCardEl.addEventListener("click", () => {
    if (!state.identityRevealed) {
      SFX.reveal();
      state.identityRevealed = true;
      renderRoom();
    }
  });
}

if (el.readyNextPhaseBtn) el.readyNextPhaseBtn.addEventListener("click", markReadyForDay);
if (el.chatForm) el.chatForm.addEventListener("submit", sendChatMessage);

const sendChatBtn = document.getElementById("sendGeneralChatBtn");
if (sendChatBtn) sendChatBtn.addEventListener("click", sendChatMessage);

if (el.soundToggleBtn) {
  el.soundToggleBtn.addEventListener("click", () => {
    state.soundEnabled = !state.soundEnabled;
    el.soundToggleBtn.textContent = state.soundEnabled ? "🔊" : "🔇";
    if (state.soundEnabled) SFX.click();
    showToast(state.soundEnabled ? "Audio attivato" : "Audio disattivato");
  });
}

renderRoom();
