/* ============================================================================
   IL TRADITORE — CLIENT & HOST ENGINE (FIREBASE REALTIME DB)
   ============================================================================ */

const firebaseConfig = {
  databaseURL: "https://il-traditore-default-rtdb.europe-west1.firebasedatabase.app/"
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
const db = firebase.database();

/* ----------------------------- EFFETTI SONORI (WEB AUDIO API) ----------------------------- */
const SoundFX = (() => {
  let ctx = null;
  let enabled = true;

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration = 0.14, type = "triangle", gainVal = 0.12, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    isEnabled: () => enabled,
    toggle: () => {
      enabled = !enabled;
      if (enabled) ensureCtx();
      return enabled;
    },
    click: () => tone(520, 0.07, "sine", 0.08),
    reveal: () => {
      tone(330, 0.18, "triangle", 0.12, 0);
      tone(440, 0.22, "triangle", 0.12, 0.09);
      tone(660, 0.3, "sine", 0.1, 0.18);
    },
    vote: () => tone(240, 0.16, "sawtooth", 0.09),
    correct: () => {
      tone(587.33, 0.12, "triangle", 0.12, 0);
      tone(880, 0.22, "triangle", 0.12, 0.1);
    },
    wrong: () => {
      tone(190, 0.22, "sawtooth", 0.11, 0);
      tone(145, 0.28, "sawtooth", 0.11, 0.12);
    },
    night: () => {
      tone(165, 0.45, "sine", 0.14, 0);
      tone(123.47, 0.55, "triangle", 0.12, 0.2);
    },
    assassination: () => {
      tone(740, 0.09, "sawtooth", 0.16, 0);
      tone(185, 0.28, "sawtooth", 0.18, 0.05);
      tone(110, 0.42, "triangle", 0.18, 0.14);
    },
    morning: () => {
      tone(440, 0.18, "sine", 0.1, 0);
      tone(554.37, 0.18, "sine", 0.1, 0.12);
      tone(659.25, 0.28, "sine", 0.12, 0.24);
    },
    chat: () => tone(680, 0.06, "sine", 0.05)
  };
})();

/* ----------------------------- PERSONAGGI / VOLTI & OGGETTI ----------------------------- */
const CHARACTER_ROSTER = [
  { id: "re", name: "Re", img: "re.jpg", emoji: "👑" },
  { id: "regina", name: "Regina", img: "regina.jpg", emoji: "👸" },
  { id: "prete", name: "Prete", img: "prete.jpg", emoji: "✝️" },
  { id: "giullare", name: "Giullare", img: "giullare.jpg", emoji: "🃏" },
  { id: "boia", name: "Boia", img: "boia.jpg", emoji: "🪓" },
  { id: "strega", name: "Strega", img: "strega.jpg", emoji: "🧙‍♀️" },
  { id: "cavalliere", name: "Cavalliere", img: "cavalliere.jpg", emoji: "⚔️" },
  { id: "dama", name: "Dama", img: "dama.jpg", emoji: "🌹" },
  { id: "guardia", name: "Guardia", img: "guardia.jpg", emoji: "🛡️" },
  { id: "alchimista", name: "Alchimista", img: "alchimista.jpg", emoji: "⚗️" },
  { id: "monaco", name: "Monaco", img: "monaco.jpg", emoji: "🕯️" },
  { id: "bardo", name: "Bardo", img: "bardo.jpg", emoji: "🎻" },
  { id: "inquisitore", name: "Inquisitore", img: "inquisitore.jpg", emoji: "⚖️" },
  { id: "mercatante", name: "Mercatante", img: "mercatante.jpg", emoji: "💰" },
  { id: "oracolo", name: "Oracolo", img: "oracolo.jpg", emoji: "🔮" }
];

const SECRET_ITEMS = [
  { id: "sigillo_reale", name: "Sigillo Reale", img: "sigillo.jpg", emoji: "🔏" },
  { id: "diamante", name: "Diamante", img: "diamante.jpg", emoji: "💎" },
  { id: "chiave_segreta", name: "Chiave Segreta", img: "chiave.jpg", emoji: "🗝️" },
  { id: "amuleto", name: "Amuleto", img: "amuleto.jpg", emoji: "🧿" },
  { id: "pergamena", name: "Pergamena", img: "pergamena.jpg", emoji: "📜" },
  { id: "ampolla", name: "Ampolla", img: "ampolla.jpg", emoji: "🧪" },
  { id: "spada_antica", name: "Spada Antica", img: "spada.jpg", emoji: "🗡️" },
  { id: "corona_spezzata", name: "Corona Spezzata", img: "corona.jpg", emoji: "👑" },
  { id: "anello_ombra", name: "Anello d'Ombra", img: "anello.jpg", emoji: "💍" },
  { id: "lanterna", name: "Lanterna", img: "lanterna.jpg", emoji: "🏮" },
  { id: "calice", name: "Calice", img: "calice.jpg", emoji: "🏆" },
  { id: "medaglione", name: "Medaglione", img: "medaglione.jpg", emoji: " medallions" }
];

/* ----------------------------- RELIQUIE DELLE 3 MISSIONI ----------------------------- */
const RELICS_BY_ROUND = {
  1: {
    id: "scudo",
    name: "Scudo Segreto",
    img: "shield_3d.jpg",
    emoji: "🛡️",
    briefingText: "MISSIONE N°1: VINCI LO SCUDO CHE TI RENDERÀ IMMUNE NELLA NOTTE."
  },
  2: {
    id: "monocolo",
    name: "Monocolo",
    img: "monocolo_catena.jpg",
    emoji: "🔭",
    briefingText: "MISSIONE N°2: VINCI IL MONOCOLO PER SPIARE IN SEGRETO UN GIOCATORE."
  },
  3: {
    id: "giustiziere",
    name: "Giustiziere",
    img: "giustiziere.jpg",
    emoji: "⚔️",
    briefingText: "MISSIONE N°3: VINCI IL POTERE DEL GIUSTIZIERE PER CONDANNARE ALL'ESILIO."
  }
};

/* ----------------------------- BANCA DOMANDE (MISSIONI + QUIZ ALBA) ----------------------------- */
const MISSION_QUESTIONS = [
  {
    category: "CULTURA GENERALE",
    q: "Quale città ospita il Colosseo?",
    options: ["Roma", "Firenze", "Napoli", "Venezia"],
    answer: 0
  },
  {
    category: "STORIA & MITO",
    q: "Chi ha scritto 'La Divina Commedia'?",
    options: ["Francesco Petrarca", "Dante Alighieri", "Giovanni Boccaccio", "Ludovico Ariosto"],
    answer: 1
  },
  {
    category: "GEOGRAFIA",
    q: "Qual è l'isola più grande del Mediterraneo?",
    options: ["Sardegna", "Creta", "Sicilia", "Cipro"],
    answer: 2
  },
  {
    category: "SCIENZA",
    q: "Qual è il pianeta più vicino al Sole?",
    options: ["Venere", "Marte", "Mercurio", "Giove"],
    answer: 2
  },
  {
    category: "CINEMA & SERIE",
    q: "In quale città è ambientata la serie 'Il Trono di Spade'?",
    options: ["Westeros (Approdo del Re)", "Winterfell fittizia", "Braavos", "Valyria"],
    answer: 0
  },
  {
    category: "MUSICA",
    q: "Quanti tasti ha di solito un pianoforte standard completo?",
    options: ["66", "76", "88", "92"],
    answer: 2
  },
  {
    category: "ARTE",
    q: "Chi ha dipinto 'La notte stellata'?",
    options: ["Claude Monet", "Vincent van Gogh", "Pablo Picasso", "Salvador Dalí"],
    answer: 1
  },
  {
    category: "ENIGMA",
    q: "Più ne togli e più diventa grande. Cos'è?",
    options: ["Un'ombra", "Un buco", "Un debito", "Il buio"],
    answer: 1
  }
];

const DAWN_QUIZ_QUESTIONS = [
  "Chi tra i presenti si farebbe impiccare per una battuta detta male?",
  "Chi sembra avere la faccia più innocente ma nasconde il coltello?",
  "Chi si difenderebbe con più foga anche se beccato con le mani nella marmellata?",
  "Chi ha l'aria più sospetta quando cala il silenzio al tavolo?",
  "Chi tradirebbe un amico pur di arrivare alla fine del gioco?"
];

/* ----------------------------- STATO LOCALE ----------------------------- */
const state = {
  playerId: null,
  playerName: "",
  roomCode: null,
  isHost: false,
  roomRef: null,
  roomData: null,
  myRoleRevealed: false,
  selectedVoteTarget: null,
  selectedNightTarget: null,
  selectedMonocleTarget: null,
  selectedDawnTarget: null,
  selectedDawnQuizTarget: null,
  justiciarPublicMode: false,
  missionAnswered: false,
  dawnQuizAnswered: false,
  lastPhase: null,
  lastRound: null,
  lastDawnStepIndex: null,
  lastChatCount: 0,
  lastAssassinationToken: null,
  missionTimerInterval: null,
  dawnTimerInterval: null
};

/* ----------------------------- RIFERIMENTI DOM ----------------------------- */
const $ = (id) => document.getElementById(id);

const dom = {
  roomBadge: $("roomBadge"),
  soundToggleBtn: $("soundToggleBtn"),
  leaveBtn: $("leaveBtn"),
  spectatorBanner: $("spectatorBanner"),
  toast: $("toast"),

  assassinationSlashOverlay: $("assassinationSlashOverlay"),
  assassinationHeadline: $("assassinationHeadline"),

  screens: {
    home: $("screen-home"),
    lobby: $("screen-lobby"),
    role: $("screen-role"),
    missionBriefing: $("screen-mission-briefing"),
    mission: $("screen-mission"),
    monocle: $("screen-monocle"),
    voting: $("screen-voting"),
    exile: $("screen-exile"),
    night: $("screen-night"),
    morning: $("screen-morning"),
    dawnActions: $("screen-dawn-actions"),
    gameover: $("screen-gameover")
  },

  playerNameInput: $("playerNameInput"),
  roomCodeInput: $("roomCodeInput"),
  joinRoomBtn: $("joinRoomBtn"),
  createRoomBtn: $("createRoomBtn"),

  lobbyCodeDisplay: $("lobbyCodeDisplay"),
  copyInviteBtn: $("copyInviteBtn"),
  playerCount: $("playerCount"),
  rolePreviewBadge: $("rolePreviewBadge"),
  lobbyPlayerList: $("lobbyPlayerList"),
  hostLobbyControls: $("hostLobbyControls"),
  startGameBtn: $("startGameBtn"),
  guestLobbyWait: $("guestLobbyWait"),

  secretRoleCard: $("secretRoleCard"),
  secretRoleBack: $("secretRoleBack"),
  roleAvatarBox: $("roleAvatarBox"),
  rolePersonaLabel: $("rolePersonaLabel"),
  roleBadgeType: $("roleBadgeType"),
  roleTitle: $("roleTitle"),
  roleDescription: $("roleDescription"),
  initialItemBox: $("initialItemBox"),
  initialItemImgBox: $("initialItemImgBox"),
  initialItemName: $("initialItemName"),
  initialItemNote: $("initialItemNote"),
  coverItemBox: $("coverItemBox"),
  coverItemImgBox: $("coverItemImgBox"),
  coverItemName: $("coverItemName"),
  fellowTraitorBox: $("fellowTraitorBox"),
  confirmRoleBtn: $("confirmRoleBtn"),
  roleReadyCounter: $("roleReadyCounter"),

  briefingEyebrow: $("briefingEyebrow"),
  briefingRelicImg: $("briefingRelicImg"),
  briefingStatement: $("briefingStatement"),
  briefingContinueBtn: $("briefingContinueBtn"),
  briefingReadyCounter: $("briefingReadyCounter"),

  missionRelicImg: $("missionRelicImg"),
  missionEyebrow: $("missionEyebrow"),
  missionPhaseTitle: $("missionPhaseTitle"),
  missionPhaseSubtitle: $("missionPhaseSubtitle"),
  missionTimerText: $("missionTimerText"),
  missionTimerFill: $("missionTimerFill"),
  missionCategoryTag: $("missionCategoryTag"),
  missionQuestion: $("missionQuestion"),
  missionOptions: $("missionOptions"),
  missionFeedback: $("missionFeedback"),
  hostMissionNext: $("hostMissionNext"),
  advanceToVotingBtn: $("advanceToVotingBtn"),

  monocleWinnerView: $("monocleWinnerView"),
  monocleWaitView: $("monocleWaitView"),
  monocleSelectBox: $("monocleSelectBox"),
  monocleTargetGrid: $("monocleTargetGrid"),
  confirmMonocleBtn: $("confirmMonocleBtn"),
  monocleClueCard: $("monocleClueCard"),
  monocleTargetAvatar: $("monocleTargetAvatar"),
  monocleTargetName: $("monocleTargetName"),
  monocleClueText: $("monocleClueText"),
  proceedFromMonocleBtn: $("proceedFromMonocleBtn"),
  hostForceFromMonocle: $("hostForceFromMonocle"),
  forceVotingFromMonocleBtn: $("forceVotingFromMonocleBtn"),

  votingMainTitle: $("votingMainTitle"),
  missionWinnerBanner: $("missionWinnerBanner"),
  shieldStatusBanner: $("shieldStatusBanner"),
  monocleReminderBanner: $("monocleReminderBanner"),
  monocleReminderText: $("monocleReminderText"),
  justiciarPanel: $("justiciarPanel"),
  justiciarDesc: $("justiciarDesc"),
  toggleJusticiarModeBtn: $("toggleJusticiarModeBtn"),
  votingInstructionText: $("votingInstructionText"),
  votingGrid: $("votingGrid"),
  confirmVoteBtn: $("confirmVoteBtn"),
  voteProgressText: $("voteProgressText"),
  generalChatMessages: $("generalChatMessages"),
  generalChatInput: $("generalChatInput"),
  sendGeneralChatBtn: $("sendGeneralChatBtn"),
  unreadChatBadge: $("unreadChatBadge"),

  exileEyebrow: $("exileEyebrow"),
  exileAvatar: $("exileAvatar"),
  exileAnnouncement: $("exileAnnouncement"),
  exileRoleReveal: $("exileRoleReveal"),
  exileSubtext: $("exileSubtext"),
  hostExileNext: $("hostExileNext"),
  startNightBtn: $("startNightBtn"),
  guestExileWait: $("guestExileWait"),

  nightTraitorView: $("nightTraitorView"),
  nightTraitorTitle: $("nightTraitorTitle"),
  nightTraitorDesc: $("nightTraitorDesc"),
  traitorChatBox: $("traitorChatBox"),
  traitorMessages: $("traitorMessages"),
  traitorChatInput: $("traitorChatInput"),
  sendTraitorChatBtn: $("sendTraitorChatBtn"),
  nightTargetGrid: $("nightTargetGrid"),
  confirmNightKillBtn: $("confirmNightKillBtn"),
  nightFaithfulView: $("nightFaithfulView"),
  decoyOptions: $("decoyOptions"),

  morningIcon: $("morningIcon"),
  morningTitle: $("morningTitle"),
  morningText: $("morningText"),
  morningRoleBadge: $("morningRoleBadge"),
  hostMorningNext: $("hostMorningNext"),
  nextRoundBtn: $("nextRoundBtn"),
  guestMorningWait: $("guestMorningWait"),

  dawnStepEyebrow: $("dawnStepEyebrow"),
  dawnStepTitle: $("dawnStepTitle"),
  dawnTimerText: $("dawnTimerText"),
  dawnTimerFill: $("dawnTimerFill"),
  dawnActiveActorView: $("dawnActiveActorView"),
  dawnActorBadge: $("dawnActorBadge"),
  dawnActorHeadline: $("dawnActorHeadline"),
  dawnActorInstruction: $("dawnActorInstruction"),
  dawnTargetGrid: $("dawnTargetGrid"),
  dawnResultCard: $("dawnResultCard"),
  dawnResultIconBox: $("dawnResultIconBox"),
  dawnResultTitle: $("dawnResultTitle"),
  dawnResultDesc: $("dawnResultDesc"),
  dawnPrimaryActionBtn: $("dawnPrimaryActionBtn"),
  dawnGroupQuizView: $("dawnGroupQuizView"),
  dawnQuizQuestion: $("dawnQuizQuestion"),
  dawnQuizGrid: $("dawnQuizGrid"),
  dawnConfirmQuizBtn: $("dawnConfirmQuizBtn"),
  dawnQuizFeedback: $("dawnQuizFeedback"),
  hostDawnForceBox: $("hostDawnForceBox"),
  forceNextDawnStepBtn: $("forceNextDawnStepBtn"),

  winnerIcon: $("winnerIcon"),
  winnerHeadline: $("winnerHeadline"),
  winnerSummary: $("winnerSummary"),
  finalRolesList: $("finalRolesList"),
  chronicleList: $("chronicleList"),
  hostGameOverControls: $("hostGameOverControls"),
  playAgainBtn: $("playAgainBtn")
};

/* ----------------------------- UTILITY ----------------------------- */
function showToast(msg, ms = 2500) {
  dom.toast.textContent = msg;
  dom.toast.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => dom.toast.classList.add("hidden"), ms);
}

function getOrCreatePlayerId() {
  let id = sessionStorage.getItem("traditore_pid");
  if (!id) {
    id = "p_" + Math.random().toString(36).slice(2, 10) + "_" + Date.now().toString(36);
    sessionStorage.setItem("traditore_pid", id);
  }
  return id;
}

function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function shuffleArray(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getTraitorCount(totalPlayers) {
  if (totalPlayers <= 4) return 1;
  if (totalPlayers <= 8) return 2;
  if (totalPlayers <= 12) return 3;
  return 4;
}

function playersArray(room = state.roomData) {
  if (!room || !room.players) return [];
  return Object.entries(room.players).map(([id, data]) => ({ id, ...data }));
}

function alivePlayers(room = state.roomData) {
  return playersArray(room).filter((p) => p.alive !== false);
}

function me(room = state.roomData) {
  if (!room || !room.players || !state.playerId) return null;
  return room.players[state.playerId] ? { id: state.playerId, ...room.players[state.playerId] } : null;
}

function getCharacterById(charId) {
  return CHARACTER_ROSTER.find((c) => c.id === charId) || CHARACTER_ROSTER[0];
}

function getItemById(itemId) {
  return SECRET_ITEMS.find((it) => it.id === itemId) || SECRET_ITEMS[0];
}

function renderAvatarHtml(player, imgClass = "avatar-img") {
  const ch = getCharacterById(player?.characterId);
  if (ch && ch.img) {
    return `<img src="${ch.img}" alt="${escapeHtml(ch.name)}" class="${imgClass}" onerror="this.style.display='none';this.insertAdjacentText('afterend','${ch.emoji}');" />`;
  }
  return `<span>${ch ? ch.emoji : "🎭"}</span>`;
}

function renderItemThumbHtml(item) {
  if (item && item.img) {
    return `<img src="${item.img}" alt="${escapeHtml(item.name)}" class="avatar-img" onerror="this.style.display='none';this.insertAdjacentText('afterend','${item.emoji || "🎁"}');" />`;
  }
  return `<span>${item ? item.emoji || "🎁" : "🎁"}</span>`;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function clearTimers() {
  if (state.missionTimerInterval) {
    clearInterval(state.missionTimerInterval);
    state.missionTimerInterval = null;
  }
  if (state.dawnTimerInterval) {
    clearInterval(state.dawnTimerInterval);
    state.dawnTimerInterval = null;
  }
}

function showScreen(name) {
  Object.values(dom.screens).forEach((s) => s.classList.remove("active"));
  if (dom.screens[name]) {
    dom.screens[name].classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

function formatRoleLabel(role) {
  return role === "traitor" ? "TRADITORE" : "FEDELE";
}

function formatPersonaAndRole(player) {
  const ch = getCharacterById(player?.characterId);
  const roleTxt = formatRoleLabel(player?.role);
  return `${ch.name} (${roleTxt})`;
}

/* ----------------------------- OVERLAY ASSASSINIO NOTTURNO ----------------------------- */
function triggerAssassinationOverlay(headlineText) {
  if (!dom.assassinationSlashOverlay || !dom.assassinationHeadline) return;
  dom.assassinationHeadline.textContent = headlineText;
  dom.assassinationSlashOverlay.classList.remove("hidden");
  SoundFX.assassination();

  clearTimeout(triggerAssassinationOverlay._autoHide);
  triggerAssassinationOverlay._autoHide = setTimeout(() => {
    hideAssassinationOverlay();
  }, 4200);
}

function hideAssassinationOverlay() {
  clearTimeout(triggerAssassinationOverlay._autoHide);
  if (dom.assassinationSlashOverlay) {
    dom.assassinationSlashOverlay.classList.add("hidden");
  }
}

/* ----------------------------- HOME & LOBBY ACTIONS ----------------------------- */
function initHomeForm() {
  state.playerId = getOrCreatePlayerId();
  const savedName = localStorage.getItem("traditore_name");
  if (savedName) dom.playerNameInput.value = savedName;

  const urlParams = new URLSearchParams(window.location.search);
  const codeFromUrl = urlParams.get("room");
  if (codeFromUrl) {
    dom.roomCodeInput.value = codeFromUrl.toUpperCase().slice(0, 4);
  }
}

function validateName() {
  const name = dom.playerNameInput.value.trim();
  if (!name) {
    showToast("Inserisci prima il tuo nome o nickname!");
    dom.playerNameInput.focus();
    return null;
  }
  localStorage.setItem("traditore_name", name);
  state.playerName = name;
  return name;
}

async function createRoom() {
  const name = validateName();
  if (!name) return;
  SoundFX.click();

  let code = generateRoomCode();
  let snap = await db.ref(`rooms/${code}`).get();
  let tries = 0;
  while (snap.exists() && tries < 8) {
    code = generateRoomCode();
    snap = await db.ref(`rooms/${code}`).get();
    tries++;
  }

  const chosenChar = CHARACTER_ROSTER[Math.floor(Math.random() * CHARACTER_ROSTER.length)];
  const roomRef = db.ref(`rooms/${code}`);
  const initialRoom = {
    code,
    hostId: state.playerId,
    phase: "lobby",
    round: 1,
    createdAt: Date.now(),
    players: {
      [state.playerId]: {
        name,
        characterId: chosenChar.id,
        online: true,
        alive: true,
        role: null,
        itemId: null,
        coverItemId: null,
        readyRole: false,
        readyBriefing: false,
        missionAnswer: null,
        missionTimeMs: null,
        vote: null,
        nightKillTarget: null,
        monocleSpiedId: null,
        dawnActedStep: null
      }
    },
    votes: {},
    traitorChat: {},
    generalChat: {},
    chronicle: []
  };

  await roomRef.set(initialRoom);
  attachRoomListeners(code, true);
}

async function joinRoom() {
  const name = validateName();
  if (!name) return;
  const code = dom.roomCodeInput.value.trim().toUpperCase();
  if (code.length !== 4) {
    showToast("Inserisci un codice stanza di 4 lettere/numeri.");
    dom.roomCodeInput.focus();
    return;
  }
  SoundFX.click();

  const roomRef = db.ref(`rooms/${code}`);
  const snap = await roomRef.get();
  if (!snap.exists()) {
    showToast("Stanza non trovata. Controlla il codice!");
    return;
  }

  const room = snap.val();
  const existingPlayers = room.players || {};
  const isExisting = Boolean(existingPlayers[state.playerId]);

  if (!isExisting && Object.keys(existingPlayers).length >= 15) {
    showToast("La stanza è piena (max 15 giocatori).");
    return;
  }

  if (room.phase !== "lobby" && !isExisting) {
    showToast("La partita è già iniziata.");
    return;
  }

  const usedChars = new Set(Object.values(existingPlayers).map((p) => p.characterId));
  const freeChars = CHARACTER_ROSTER.filter((c) => !usedChars.has(c.id));
  const pickedChar = freeChars.length
    ? freeChars[Math.floor(Math.random() * freeChars.length)]
    : CHARACTER_ROSTER[Math.floor(Math.random() * CHARACTER_ROSTER.length)];

  const playerPayload = isExisting
    ? { name, online: true }
    : {
        name,
        characterId: pickedChar.id,
        online: true,
        alive: true,
        role: null,
        itemId: null,
        coverItemId: null,
        readyRole: false,
        readyBriefing: false,
        missionAnswer: null,
        missionTimeMs: null,
        vote: null,
        nightKillTarget: null,
        monocleSpiedId: null,
        dawnActedStep: null
      };

  await db.ref(`rooms/${code}/players/${state.playerId}`).update(playerPayload);
  attachRoomListeners(code, room.hostId === state.playerId);
}

function attachRoomListeners(code, isHost) {
  if (state.roomRef) {
    state.roomRef.off();
  }
  clearTimers();

  state.roomCode = code;
  state.isHost = isHost;
  state.myRoleRevealed = false;
  state.selectedVoteTarget = null;
  state.selectedNightTarget = null;
  state.selectedMonocleTarget = null;
  state.selectedDawnTarget = null;
  state.selectedDawnQuizTarget = null;
  state.justiciarPublicMode = false;
  state.lastPhase = null;
  state.lastRound = null;
  state.lastDawnStepIndex = null;
  state.lastChatCount = 0;
  state.lastAssassinationToken = null;

  state.roomRef = db.ref(`rooms/${code}`);
  dom.roomBadge.textContent = `STANZA: ${code}`;
  dom.roomBadge.classList.remove("hidden");
  dom.leaveBtn.classList.remove("hidden");

  const connRef = db.ref(".info/connected");
  connRef.off();
  connRef.on("value", (snap) => {
    if (snap.val() === true && state.roomCode && state.playerId) {
      const myPlayerRef = db.ref(`rooms/${state.roomCode}/players/${state.playerId}`);
      myPlayerRef.onDisconnect().update({ online: false });
      myPlayerRef.update({ online: true });
    }
  });

  state.roomRef.on("value", (snap) => {
    if (!snap.exists()) {
      showToast("La stanza è stata chiusa.");
      resetToHomeLocal();
      return;
    }
    const room = snap.val();
    state.roomData = room;
    state.isHost = room.hostId === state.playerId;
    handleRoomUpdate(room);
  });
}

function resetToHomeLocal() {
  clearTimers();
  hideAssassinationOverlay();
  if (state.roomRef) {
    state.roomRef.off();
    state.roomRef = null;
  }
  state.roomCode = null;
  state.roomData = null;
  state.isHost = false;
  state.lastPhase = null;
  state.lastRound = null;
  state.lastDawnStepIndex = null;
  state.lastChatCount = 0;
  state.lastAssassinationToken = null;
  dom.roomBadge.classList.add("hidden");
  dom.leaveBtn.classList.add("hidden");
  dom.spectatorBanner.classList.add("hidden");
  showScreen("home");
}

async function leaveRoom() {
  SoundFX.click();
  if (!state.roomCode || !state.playerId) {
    resetToHomeLocal();
    return;
  }
  const code = state.roomCode;
  const pid = state.playerId;
  const room = state.roomData;

  try {
    if (room && room.phase === "lobby") {
      await db.ref(`rooms/${code}/players/${pid}`).remove();
      const remaining = Object.keys(room.players || {}).filter((id) => id !== pid);
      if (remaining.length === 0) {
        await db.ref(`rooms/${code}`).remove();
      } else if (room.hostId === pid) {
        await db.ref(`rooms/${code}/hostId`).set(remaining[0]);
      }
    } else {
      await db.ref(`rooms/${code}/players/${pid}/online`).set(false);
    }
  } catch (e) {
    console.error(e);
  }
  resetToHomeLocal();
}

/* ----------------------------- AGGIORNAMENTO STATO GLOBALE ----------------------------- */
function handleRoomUpdate(room) {
  const mePlayer = me(room);
  const isSpectator = Boolean(
    mePlayer &&
    mePlayer.alive === false &&
    room.phase !== "lobby" &&
    room.phase !== "gameover"
  );
  dom.spectatorBanner.classList.toggle("hidden", !isSpectator);

  if (room.assassinationAlert && room.assassinationAlert.token && room.assassinationAlert.token !== state.lastAssassinationToken) {
    state.lastAssassinationToken = room.assassinationAlert.token;
    if (room.phase === "morning") {
      triggerAssassinationOverlay(room.assassinationAlert.headline || "Qualcuno è stato assassinato nella notte.");
    }
  }

  const phaseChanged = room.phase !== state.lastPhase || room.round !== state.lastRound;
  if (phaseChanged) {
    state.lastPhase = room.phase;
    state.lastRound = room.round;
    if (room.phase === "role") {
      state.myRoleRevealed = false;
      dom.secretRoleCard.classList.remove("revealed-faithful", "revealed-traitor");
      dom.secretRoleBack.classList.add("hidden");
      dom.secretRoleCard.querySelector(".secret-card-front").classList.remove("hidden");
      dom.confirmRoleBtn.classList.add("hidden");
    }
    if (room.phase === "mission") {
      state.missionAnswered = false;
      dom.missionFeedback.classList.add("hidden");
    }
    if (room.phase === "voting") {
      state.selectedVoteTarget = null;
      state.justiciarPublicMode = false;
    }
    if (room.phase === "night") {
      state.selectedNightTarget = null;
    }
    if (room.phase === "monocle") {
      state.selectedMonocleTarget = null;
    }
    if (room.phase === "dawn_actions") {
      state.selectedDawnQuizTarget = null;
      state.dawnQuizAnswered = false;
    }
  }

  document.querySelectorAll(".round-num").forEach((el) => {
    el.textContent = room.round || 1;
  });

  switch (room.phase) {
    case "lobby":
      showScreen("lobby");
      renderLobby(room);
      break;
    case "role":
      showScreen("role");
      renderRoleScreen(room);
      break;
    case "mission_briefing":
      showScreen("missionBriefing");
      renderMissionBriefing(room);
      break;
    case "mission":
      showScreen("mission");
      renderMissionScreen(room, phaseChanged);
      break;
    case "monocle":
      showScreen("monocle");
      renderMonocleScreen(room);
      break;
    case "voting":
      showScreen("voting");
      renderVotingScreen(room, phaseChanged);
      break;
    case "exile":
      showScreen("exile");
      renderExileScreen(room);
      break;
    case "night":
      showScreen("night");
      renderNightScreen(room);
      break;
    case "morning":
      showScreen("morning");
      renderMorningScreen(room);
      break;
    case "dawn_actions":
      showScreen("dawnActions");
      renderDawnActionsScreen(room);
      break;
    case "gameover":
      showScreen("gameover");
      renderGameOverScreen(room);
      break;
    default:
      showScreen("lobby");
      renderLobby(room);
  }
}

/* ----------------------------- RENDER LOBBY ----------------------------- */
function renderLobby(room) {
  dom.lobbyCodeDisplay.textContent = room.code;
  const list = playersArray(room);
  const count = list.length;
  dom.playerCount.textContent = count;

  const traitors = getTraitorCount(count);
  const faithful = Math.max(0, count - traitors);
  dom.rolePreviewBadge.textContent = count < 3
    ? "Min. 3 giocatori"
    : `${traitors} Traditor${traitors > 1 ? "i" : "e"} • ${faithful} Fedel${faithful > 1 ? "i" : "e"}`;

  dom.lobbyPlayerList.innerHTML = "";
  list.forEach((p) => {
    const li = document.createElement("li");
    li.className = "player-item";
    const isHostBadge = p.id === room.hostId ? ' <span class="pill">HOST</span>' : "";
    const isMeBadge = p.id === state.playerId ? ' <span class="pill">TU</span>' : "";
    li.innerHTML = `
      <div class="player-left">
        <span class="player-avatar-slot">${renderAvatarHtml(p, "avatar-img")}</span>
        <span>${escapeHtml(p.name)}${isHostBadge}${isMeBadge}</span>
      </div>
      <span class="status-dot ${p.online === false ? "offline" : ""}" title="${p.online === false ? "Offline" : "Online"}"></span>
    `;
    dom.lobbyPlayerList.appendChild(li);
  });

  if (state.isHost) {
    dom.hostLobbyControls.classList.remove("hidden");
    dom.guestLobbyWait.classList.add("hidden");
    if (count < 3) {
      dom.startGameBtn.disabled = true;
      dom.startGameBtn.textContent = `Servono almeno 3 giocatori (${count}/3)`;
    } else {
      dom.startGameBtn.disabled = false;
      dom.startGameBtn.textContent = `Avvia Partita (${count} giocatori)`;
    }
  } else {
    dom.hostLobbyControls.classList.add("hidden");
    dom.guestLobbyWait.classList.remove("hidden");
  }
}

/* ----------------------------- AVVIO PARTITA & ASSEGNAZIONE RUOLI/OGGETTI ----------------------------- */
async function startGame() {
  if (!state.isHost || !state.roomData) return;
  const list = playersArray(state.roomData);
  if (list.length < 3) return;
  SoundFX.click();

  const traitorCount = getTraitorCount(list.length);
  const shuffledPlayers = shuffleArray(list);
  const traitorIds = new Set(shuffledPlayers.slice(0, traitorCount).map((p) => p.id));

  const shuffledChars = shuffleArray(CHARACTER_ROSTER);
  const shuffledItems = shuffleArray(SECRET_ITEMS);

  const updates = {};
  list.forEach((p, idx) => {
    const role = traitorIds.has(p.id) ? "traitor" : "faithful";
    const charObj = shuffledChars[idx % shuffledChars.length];
    const realItem = shuffledItems[idx % shuffledItems.length];
    const decoyItem = shuffledItems[(idx + 1) % shuffledItems.length];

    updates[`players/${p.id}/characterId`] = charObj.id;
    updates[`players/${p.id}/role`] = role;
    updates[`players/${p.id}/itemId`] = realItem.id;
    updates[`players/${p.id}/coverItemId`] = role === "traitor" ? decoyItem.id : null;
    updates[`players/${p.id}/alive`] = true;
    updates[`players/${p.id}/readyRole`] = false;
    updates[`players/${p.id}/readyBriefing`] = false;
    updates[`players/${p.id}/missionAnswer`] = null;
    updates[`players/${p.id}/missionTimeMs`] = null;
    updates[`players/${p.id}/vote`] = null;
    updates[`players/${p.id}/nightKillTarget`] = null;
    updates[`players/${p.id}/monocleSpiedId`] = null;
    updates[`players/${p.id}/dawnActedStep`] = null;
  });

  updates["phase"] = "role";
  updates["round"] = 1;
  updates["votes"] = {};
  updates["traitorChat"] = {};
  updates["generalChat"] = {};
  updates["shieldHolderId"] = null;
  updates["monocleHolderId"] = null;
  updates["justiciarHolderId"] = null;
  updates["lastMissionWinnerId"] = null;
  updates["lastMissionRelicName"] = null;
  updates["exileResult"] = null;
  updates["morningResult"] = null;
  updates["assassinationAlert"] = null;
  updates["dawnState"] = null;
  updates["winner"] = null;
  updates["chronicle"] = [
    { round: 1, text: `La partita ha avuto inizio con ${list.length} giocatori (${traitorCount} Traditor${traitorCount > 1 ? "i" : "e"}).` }
  ];

  await state.roomRef.update(updates);
}

/* ----------------------------- RENDER RIVELAZIONE RUOLO & OGGETTO ----------------------------- */
function renderRoleScreen(room) {
  const mePlayer = me(room);
  const all = playersArray(room);
  const readyCount = all.filter((p) => p.readyRole).length;
  dom.roleReadyCounter.textContent = `Giocatori pronti: ${readyCount}/${all.length}`;

  if (!mePlayer) return;

  if (state.myRoleRevealed) {
    dom.secretRoleCard.querySelector(".secret-card-front").classList.add("hidden");
    dom.secretRoleBack.classList.remove("hidden");

    const isTraitor = mePlayer.role === "traitor";
    const ch = getCharacterById(mePlayer.characterId);
    const realItem = getItemById(mePlayer.itemId);
    const coverItem = mePlayer.coverItemId ? getItemById(mePlayer.coverItemId) : null;

    dom.secretRoleCard.classList.toggle("revealed-traitor", isTraitor);
    dom.secretRoleCard.classList.toggle("revealed-faithful", !isTraitor);

    dom.roleAvatarBox.innerHTML = renderAvatarHtml(mePlayer, "avatar-img");
    dom.rolePersonaLabel.textContent = ch.name;
    dom.roleBadgeType.textContent = isTraitor ? "TRADITORE" : "FEDELE";
    dom.roleTitle.textContent = isTraitor ? "SEI UN TRADITORE" : "SEI UN FEDELE";
    dom.roleDescription.textContent = isTraitor
      ? "Elimina i Fedeli nella notte senza farti smascherare durante la Tavola Rotonda."
      : "Scopri chi trama nell'ombra e vota per esiliare tutti i Traditori.";

    dom.initialItemImgBox.innerHTML = renderItemThumbHtml(realItem);
    dom.initialItemName.textContent = realItem.name;
    dom.initialItemNote.textContent = "All'alba gli oggetti possono muoversi senza che tu veda il nuovo.";

    if (isTraitor && coverItem) {
      dom.coverItemBox.classList.remove("hidden");
      dom.coverItemImgBox.innerHTML = renderItemThumbHtml(coverItem);
      dom.coverItemName.textContent = coverItem.name;
    } else {
      dom.coverItemBox.classList.add("hidden");
    }

    if (isTraitor) {
      const allies = all.filter((p) => p.role === "traitor" && p.id !== state.playerId);
      dom.fellowTraitorBox.classList.remove("hidden");
      if (allies.length > 0) {
        dom.fellowTraitorBox.innerHTML = `🤝 I tuoi complici Traditori: <strong>${allies.map((a) => `${escapeHtml(a.name)} (${escapeHtml(getCharacterById(a.characterId).name)})`).join(", ")}</strong>`;
      } else {
        dom.fellowTraitorBox.innerHTML = `🗡️ Sei l'unico Traditore in questa partita. Muoviti con astuzia!`;
      }
    } else {
      dom.fellowTraitorBox.classList.add("hidden");
    }

    dom.confirmRoleBtn.classList.remove("hidden");
    dom.confirmRoleBtn.disabled = Boolean(mePlayer.readyRole);
    dom.confirmRoleBtn.textContent = mePlayer.readyRole
      ? "Pronto! In attesa degli altri..."
      : "Ho memorizzato tutto — Pronto!";
  }

  if (state.isHost && all.length > 0 && readyCount === all.length) {
    startMissionBriefing(room);
  }
}

function revealMyRole() {
  if (state.myRoleRevealed) return;
  state.myRoleRevealed = true;
  SoundFX.reveal();
  renderRoleScreen(state.roomData);
}

async function confirmRoleReady() {
  if (!state.roomCode || !state.playerId) return;
  SoundFX.click();
  await db.ref(`rooms/${state.roomCode}/players/${state.playerId}/readyRole`).set(true);
}

/* ----------------------------- BRIEFING RELIQUIA PRIMA DELLA MISSIONE ----------------------------- */
async function startMissionBriefing(room) {
  if (!state.isHost) return;
  const round = room.round || 1;
  if (round > 3) {
    await startVotingPhase(room);
    return;
  }
  const resets = {};
  playersArray(room).forEach((p) => {
    resets[`players/${p.id}/readyBriefing`] = false;
  });
  resets["phase"] = "mission_briefing";
  await state.roomRef.update(resets);
}

function renderMissionBriefing(room) {
  const round = room.round || 1;
  const relic = RELICS_BY_ROUND[round] || RELICS_BY_ROUND[1];
  const mePlayer = me(room);
  const all = playersArray(room);
  const readyCount = all.filter((p) => p.readyBriefing).length;

  dom.briefingEyebrow.innerHTML = `ROUND <span class="round-num">${round}</span> • ${round}ª MISSIONE`;
  dom.briefingRelicImg.src = relic.img;
  dom.briefingRelicImg.alt = relic.name;
  dom.briefingStatement.textContent = relic.briefingText;
  dom.briefingReadyCounter.textContent = `Pronti: ${readyCount}/${all.length}`;

  if (mePlayer) {
    dom.briefingContinueBtn.disabled = Boolean(mePlayer.readyBriefing);
    dom.briefingContinueBtn.textContent = mePlayer.readyBriefing
      ? "In attesa degli altri..."
      : "Prosegui";
  }

  if (state.isHost && all.length > 0 && readyCount === all.length) {
    startMissionPhase(room);
  }
}

async function confirmBriefingContinue() {
  if (!state.roomCode || !state.playerId) return;
  SoundFX.click();
  await db.ref(`rooms/${state.roomCode}/players/${state.playerId}/readyBriefing`).set(true);
}

/* ----------------------------- MISSIONI UNICHE (ROUND 1, 2, 3) ----------------------------- */
async function startMissionPhase(room) {
  if (!state.isHost) return;
  const round = room.round || 1;
  if (round > 3) {
    await startVotingPhase(room);
    return;
  }

  const qIdx = (round - 1 + Math.floor(Math.random() * MISSION_QUESTIONS.length)) % MISSION_QUESTIONS.length;
  const updates = {
    phase: "mission",
    missionQuestionIndex: qIdx,
    missionStartedAt: Date.now(),
    missionDurationSec: 30,
    lastMissionWinnerId: null,
    lastMissionRelicName: null
  };

  playersArray(room).forEach((p) => {
    updates[`players/${p.id}/missionAnswer`] = null;
    updates[`players/${p.id}/missionTimeMs`] = null;
  });

  await state.roomRef.update(updates);
}

function renderMissionScreen(room, phaseChanged) {
  const round = room.round || 1;
  const relic = RELICS_BY_ROUND[round] || RELICS_BY_ROUND[1];
  const q = MISSION_QUESTIONS[(room.missionQuestionIndex || 0) % MISSION_QUESTIONS.length];
  const mePlayer = me(room);
  const canPlay = Boolean(mePlayer && mePlayer.alive !== false);

  dom.missionRelicImg.src = relic.img;
  dom.missionRelicImg.alt = relic.name;
  dom.missionEyebrow.innerHTML = `ROUND <span class="round-num">${round}</span> • ${round}ª MISSIONE UNICA`;

  if (round === 1) {
    dom.missionPhaseTitle.textContent = "Missione per lo Scudo";
    dom.missionPhaseSubtitle.textContent = "30 secondi: rispondi bene e veloce per vincere lo Scudo segreto prima della notte.";
  } else if (round === 2) {
    dom.missionPhaseTitle.textContent = "Missione per il Monocolo";
    dom.missionPhaseSubtitle.textContent = "30 secondi: rispondi bene e veloce per spiare un giocatore prima del voto.";
  } else {
    dom.missionPhaseTitle.textContent = "Missione del Giustiziere";
    dom.missionPhaseSubtitle.textContent = "30 secondi: rispondi bene e veloce per ottenere il potere del Giustiziere.";
  }

  dom.missionCategoryTag.textContent = q.category;
  dom.missionQuestion.textContent = q.q;

  if (phaseChanged || dom.missionOptions.children.length === 0) {
    dom.missionOptions.innerHTML = "";
    q.options.forEach((opt, idx) => {
      const btn = document.createElement("button");
      btn.className = "mission-opt-btn";
      btn.textContent = opt;
      btn.disabled = !canPlay || state.missionAnswered;
      btn.addEventListener("click", () => submitMissionAnswer(room, q, idx));
      dom.missionOptions.appendChild(btn);
    });
  }

  if (!canPlay) {
    dom.missionFeedback.classList.remove("hidden");
    dom.missionFeedback.textContent = "Sei in modalità Spettatore: osservi la missione in corso.";
  }

  dom.hostMissionNext.classList.toggle("hidden", !state.isHost);
  startMissionTimer(room);

  if (state.isHost) {
    const alive = alivePlayers(room);
    const allAnswered = alive.length > 0 && alive.every((p) => typeof p.missionAnswer === "number");
    const elapsed = (Date.now() - (room.missionStartedAt || Date.now())) / 1000;
    if (allAnswered || elapsed >= (room.missionDurationSec || 30)) {
      finishMissionPhase(room);
    }
  }
}

function startMissionTimer(room) {
  clearTimers();
  const duration = room.missionDurationSec || 30;
  const startedAt = room.missionStartedAt || Date.now();

  const tick = () => {
    const elapsedSec = Math.max(0, (Date.now() - startedAt) / 1000);
    const remaining = Math.max(0, Math.ceil(duration - elapsedSec));
    const pct = Math.max(0, Math.min(100, ((duration - elapsedSec) / duration) * 100));

    dom.missionTimerText.textContent = `${remaining}s`;
    dom.missionTimerFill.style.width = `${pct}%`;

    const isUrgent = remaining <= 7;
    dom.missionTimerText.classList.toggle("urgent", isUrgent);
    dom.missionTimerFill.classList.toggle("urgent", isUrgent);

    if (remaining <= 0) {
      clearTimers();
      if (state.isHost && state.roomData && state.roomData.phase === "mission") {
        finishMissionPhase(state.roomData);
      }
    }
  };

  tick();
  state.missionTimerInterval = setInterval(tick, 200);
}

async function submitMissionAnswer(room, q, optionIdx) {
  if (state.missionAnswered || !state.roomCode || !state.playerId) return;
  const mePlayer = me(room);
  if (!mePlayer || mePlayer.alive === false) return;

  state.missionAnswered = true;
  const timeMs = Math.max(100, Date.now() - (room.missionStartedAt || Date.now()));
  const isCorrect = optionIdx === q.answer;

  const buttons = dom.missionOptions.querySelectorAll(".mission-opt-btn");
  buttons.forEach((b, i) => {
    b.disabled = true;
    if (i === q.answer) b.classList.add("correct");
    else if (i === optionIdx && !isCorrect) b.classList.add("wrong");
  });

  dom.missionFeedback.classList.remove("hidden");
  if (isCorrect) {
    SoundFX.correct();
    dom.missionFeedback.textContent = `Risposta esatta in ${(timeMs / 1000).toFixed(1)}s! In attesa della fine del tempo...`;
  } else {
    SoundFX.wrong();
    dom.missionFeedback.textContent = `Risposta errata! La risposta corretta era: ${q.options[q.answer]}.`;
  }

  await db.ref(`rooms/${state.roomCode}/players/${state.playerId}`).update({
    missionAnswer: optionIdx,
    missionTimeMs: timeMs
  });
}

async function finishMissionPhase(room) {
  if (!state.isHost || !room || room.phase !== "mission") return;
  clearTimers();

  const round = room.round || 1;
  const relic = RELICS_BY_ROUND[round] || RELICS_BY_ROUND[1];
  const q = MISSION_QUESTIONS[(room.missionQuestionIndex || 0) % MISSION_QUESTIONS.length];
  const alive = alivePlayers(room);

  const correctPlayers = alive
    .filter((p) => p.missionAnswer === q.answer && typeof p.missionTimeMs === "number")
    .sort((a, b) => a.missionTimeMs - b.missionTimeMs);

  const winner = correctPlayers[0] || null;
  const updates = {
    lastMissionWinnerId: winner ? winner.id : null,
    lastMissionRelicName: relic.name
  };

  if (round === 1) {
    updates["shieldHolderId"] = winner ? winner.id : null;
  } else if (round === 2) {
    updates["monocleHolderId"] = winner ? winner.id : null;
  } else if (round === 3) {
    updates["justiciarHolderId"] = winner ? winner.id : null;
  }

  const chronicleEntry = winner
    ? { round, text: `${relic.name}: vinto da ${winner.name} (${getCharacterById(winner.characterId).name}) nella ${round}ª missione.` }
    : { round, text: `${relic.name}: nessuno ha risposto correttamente nella ${round}ª missione.` };

  const currentChronicle = Array.isArray(room.chronicle) ? room.chronicle : [];
  updates["chronicle"] = currentChronicle.concat(chronicleEntry);

  if (round === 2 && winner) {
    updates["phase"] = "monocle";
  } else {
    updates["phase"] = "voting";
    updates["votes"] = {};
    playersArray(room).forEach((p) => {
      updates[`players/${p.id}/vote`] = null;
    });
  }

  await state.roomRef.update(updates);
}

/* ----------------------------- POTERE DEL MONOCOLO (ROUND 2) ----------------------------- */
function renderMonocleScreen(room) {
  const holderId = room.monocleHolderId;
  const isHolder = Boolean(holderId && holderId === state.playerId);
  const holderPlayer = holderId && room.players ? room.players[holderId] : null;

  dom.hostForceFromMonocle.classList.toggle("hidden", !state.isHost);

  if (!isHolder) {
    dom.monocleWinnerView.classList.add("hidden");
    dom.monocleWaitView.classList.remove("hidden");
    return;
  }

  dom.monocleWinnerView.classList.remove("hidden");
  dom.monocleWaitView.classList.add("hidden");

  const alreadySpiedId = holderPlayer && holderPlayer.monocleSpiedId;
  if (alreadySpiedId && room.players && room.players[alreadySpiedId]) {
    const target = { id: alreadySpiedId, ...room.players[alreadySpiedId] };
    dom.monocleSelectBox.classList.add("hidden");
    dom.monocleClueCard.classList.remove("hidden");
    dom.proceedFromMonocleBtn.classList.remove("hidden");

    dom.monocleTargetAvatar.innerHTML = renderAvatarHtml(target, "avatar-img");
    dom.monocleTargetName.textContent = `${target.name} — ${getCharacterById(target.characterId).name}`;
    dom.monocleClueText.textContent = buildMonocleClue(target);
    return;
  }

  dom.monocleSelectBox.classList.remove("hidden");
  dom.monocleClueCard.classList.add("hidden");
  dom.proceedFromMonocleBtn.classList.add("hidden");

  const candidates = alivePlayers(room).filter((p) => p.id !== state.playerId);
  dom.monocleTargetGrid.innerHTML = "";
  candidates.forEach((cand) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "vote-card" + (state.selectedMonocleTarget === cand.id ? " selected" : "");
    card.innerHTML = `
      <span class="vote-card-avatar">${renderAvatarHtml(cand, "avatar-img")}</span>
      <span class="v-name">${escapeHtml(cand.name)}</span>
    `;
    card.addEventListener("click", () => {
      SoundFX.click();
      state.selectedMonocleTarget = cand.id;
      renderMonocleScreen(room);
    });
    dom.monocleTargetGrid.appendChild(card);
  });

  dom.confirmMonocleBtn.disabled = !state.selectedMonocleTarget;
}

function buildMonocleClue(target) {
  const roleWord = target.role === "traitor" ? "un TRADITORE" : "un FEDELE";
  const item = getItemById(target.itemId);
  const templates = [
    `Attraverso la lente osservi ${target.name}: la sua vera natura è ${roleWord} e stringe tra le mani "${item.name}".`,
    `Il Monocolo rivela che ${target.name} è ${roleWord}; al momento possiede l'oggetto "${item.name}".`,
    `Sotto la luce del Monocolo, ${target.name} risulta ${roleWord} e ha con sé "${item.name}".`
  ];
  return templates[Math.floor(Math.random() * templates.length)];
}

async function confirmMonocleSpy() {
  if (!state.selectedMonocleTarget || !state.roomCode || !state.playerId) return;
  SoundFX.reveal();
  await db.ref(`rooms/${state.roomCode}/players/${state.playerId}/monocleSpiedId`).set(state.selectedMonocleTarget);
}

async function proceedFromMonocleToVoting() {
  if (!state.roomCode) return;
  SoundFX.click();
  if (state.isHost) {
    await startVotingPhase(state.roomData);
  } else {
    showToast("In attesa che la Tavola Rotonda si apra...");
  }
}

/* ----------------------------- TAVOLA ROTONDA CIRCOLARE, CHAT & VOTO ----------------------------- */
async function startVotingPhase(room) {
  if (!state.isHost) return;
  const resets = {
    phase: "voting",
    votes: {}
  };
  playersArray(room).forEach((p) => {
    resets[`players/${p.id}/vote`] = null;
  });
  await state.roomRef.update(resets);
}

function renderVotingScreen(room, phaseChanged) {
  const mePlayer = me(room);
  const canVote = Boolean(mePlayer && mePlayer.alive !== false);
  const alive = alivePlayers(room);
  const round = room.round || 1;
  const relic = RELICS_BY_ROUND[round];

  const winnerId = room.lastMissionWinnerId;
  const winnerPlayer = winnerId && room.players ? room.players[winnerId] : null;
  if (relic) {
    dom.missionWinnerBanner.classList.remove("hidden");
    if (winnerPlayer) {
      dom.missionWinnerBanner.innerHTML = `${relic.emoji} <strong>${relic.name}</strong> vinto da <strong>${escapeHtml(winnerPlayer.name)}</strong> (${escapeHtml(getCharacterById(winnerPlayer.characterId).name)}).`;
    } else {
      dom.missionWinnerBanner.innerHTML = `${relic.emoji} <strong>${relic.name}</strong> non assegnato in questa missione.`;
    }
  } else {
    dom.missionWinnerBanner.classList.add("hidden");
  }

  const hasShield = Boolean(room.shieldHolderId && room.shieldHolderId === state.playerId && canVote);
  dom.shieldStatusBanner.classList.toggle("hidden", !hasShield);

  if (mePlayer && mePlayer.monocleSpiedId && room.players && room.players[mePlayer.monocleSpiedId]) {
    const spied = room.players[mePlayer.monocleSpiedId];
    dom.monocleReminderBanner.classList.remove("hidden");
    dom.monocleReminderText.textContent = `Ricordo del Monocolo: hai spiato ${spied.name} (${formatRoleLabel(spied.role)}, oggetto: ${getItemById(spied.itemId).name}).`;
  } else {
    dom.monocleReminderBanner.classList.add("hidden");
  }

  const isJusticiar = Boolean(room.justiciarHolderId && room.justiciarHolderId === state.playerId && canVote);
  dom.justiciarPanel.classList.toggle("hidden", !isJusticiar);

  if (isJusticiar) {
    dom.justiciarDesc.textContent = state.justiciarPublicMode
      ? "MODALITÀ ACCUSA ATTIVA: il bersaglio che confermi verrà condannato all'esilio immediato!"
      : "Puoi votare normalmente oppure attivare l'accusa pubblica per condannare subito un giocatore.";
    dom.toggleJusticiarModeBtn.textContent = state.justiciarPublicMode
      ? "Annulla Accusa Pubblica"
      : "Attiva Accusa Pubblica del Giustiziere";
  }

  dom.votingMainTitle.textContent = state.justiciarPublicMode
    ? "Accusa del Giustiziere"
    : "Chi vuoi esiliare?";
  dom.votingInstructionText.textContent = state.justiciarPublicMode
    ? "Scegli un giocatore e conferma per condannarlo all'esilio immediato:"
    : "Discutete a voce o in chat, poi tocca il giocatore che vuoi esiliare:";

  renderCircularTable(alive, canVote);

  const myCurrentVote = mePlayer ? mePlayer.vote : null;
  if (!canVote) {
    dom.confirmVoteBtn.disabled = true;
    dom.confirmVoteBtn.textContent = "Modalità Spettatore";
  } else if (state.justiciarPublicMode) {
    dom.confirmVoteBtn.disabled = !state.selectedVoteTarget;
    dom.confirmVoteBtn.textContent = "Condanna all'Esilio";
  } else if (myCurrentVote) {
    dom.confirmVoteBtn.disabled = true;
    dom.confirmVoteBtn.textContent = "Voto Registrato ✓";
  } else {
    dom.confirmVoteBtn.disabled = !state.selectedVoteTarget;
    dom.confirmVoteBtn.textContent = "Conferma Voto";
  }

  const votedCount = alive.filter((p) => Boolean(p.vote)).length;
  dom.voteProgressText.textContent = `Voti registrati: ${votedCount}/${alive.length}`;

  renderGeneralChat(room, phaseChanged);

  if (state.isHost && alive.length > 0 && votedCount === alive.length) {
    tallyExileVotes(room, alive);
  }
}

function renderCircularTable(alive, canVote) {
  dom.votingGrid.innerHTML = "";
  const total = alive.length;
  if (total === 0) return;

  const radiusPct = total <= 4 ? 35 : total <= 8 ? 38 : 40;

  alive.forEach((p, idx) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * idx) / total;
    const xPct = 50 + radiusPct * Math.cos(angle);
    const yPct = 50 + radiusPct * Math.sin(angle);

    const btn = document.createElement("button");
    btn.type = "button";
    const isSelected = state.selectedVoteTarget === p.id || (me()?.vote === p.id && !state.selectedVoteTarget);
    btn.className = "table-seat" + (isSelected ? " selected" : "");
    btn.style.setProperty("--x", `${xPct.toFixed(1)}%`);
    btn.style.setProperty("--y", `${yPct.toFixed(1)}%`);
    btn.title = p.name;

    btn.innerHTML = `
      <span class="seat-frame-wrap">
        ${renderAvatarHtml(p, "seat-avatar-img")}
        <img src="bordosigillo.jpg" alt="" class="seat-border-img" onerror="this.style.display='none'" />
      </span>
      <span class="seat-name">${escapeHtml(p.name)}</span>
    `;

    btn.addEventListener("click", () => {
      if (!canVote) {
        showToast("Gli spettatori non possono votare.");
        return;
      }
      if (me()?.vote && !state.justiciarPublicMode) {
        showToast("Hai già confermato il tuo voto per questo round.");
        return;
      }
      SoundFX.click();
      state.selectedVoteTarget = p.id;
      renderCircularTable(alive, canVote);
      dom.confirmVoteBtn.disabled = false;
    });

    dom.votingGrid.appendChild(btn);
  });
}

function renderGeneralChat(room, phaseChanged) {
  const msgs = room.generalChat ? Object.values(room.generalChat).sort((a, b) => a.ts - b.ts) : [];
  if (phaseChanged) {
    state.lastChatCount = msgs.length;
    dom.unreadChatBadge.classList.add("hidden");
  } else if (msgs.length > state.lastChatCount) {
    const diff = msgs.length - state.lastChatCount;
    state.lastChatCount = msgs.length;
    SoundFX.chat();
    dom.unreadChatBadge.textContent = `${diff} nuov${diff === 1 ? "o" : "i"}`;
    dom.unreadChatBadge.classList.remove("hidden");
  }

  dom.generalChatMessages.innerHTML = "";
  msgs.forEach((m) => {
    const div = document.createElement("div");
    div.className = "chat-msg";
    const spectatorTag = m.isSpectator ? ' <span class="chat-msg-meta">[Spettro]</span>' : "";
    div.innerHTML = `<strong>${escapeHtml(m.sender)}${spectatorTag}:</strong> ${escapeHtml(m.text)}`;
    dom.generalChatMessages.appendChild(div);
  });
  dom.generalChatMessages.scrollTop = dom.generalChatMessages.scrollHeight;
}

async function sendGeneralChatMessage() {
  if (!state.roomCode || !state.playerId) return;
  const text = dom.generalChatInput.value.trim();
  if (!text) return;
  const mePlayer = me();
  const senderName = mePlayer ? mePlayer.name : state.playerName || "Giocatore";
  const isSpec = Boolean(mePlayer && mePlayer.alive === false);

  dom.generalChatInput.value = "";
  await db.ref(`rooms/${state.roomCode}/generalChat`).push({
    senderId: state.playerId,
    sender: senderName,
    isSpectator: isSpec,
    text,
    ts: Date.now()
  });
}

async function confirmVote() {
  if (!state.selectedVoteTarget || !state.roomCode || !state.playerId) return;
  const mePlayer = me();
  if (!mePlayer || mePlayer.alive === false) return;

  SoundFX.vote();

  if (state.justiciarPublicMode && state.roomData?.justiciarHolderId === state.playerId) {
    await executeJusticiarCondemnation(state.roomData, state.selectedVoteTarget);
    return;
  }

  await db.ref(`rooms/${state.roomCode}/players/${state.playerId}/vote`).set(state.selectedVoteTarget);
  dom.confirmVoteBtn.disabled = true;
  dom.confirmVoteBtn.textContent = "Voto Registrato ✓";
}

async function executeJusticiarCondemnation(room, targetId) {
  const target = room.players && room.players[targetId] ? { id: targetId, ...room.players[targetId] } : null;
  if (!target) return;

  const round = room.round || 1;
  const roleLabel = formatRoleLabel(target.role);
  const updates = {
    [`players/${targetId}/alive`]: false,
    justiciarHolderId: null,
    phase: "exile",
    exileResult: {
      mode: "justiciar",
      exiledId: target.id,
      exiledName: target.name,
      exiledCharacterId: target.characterId,
      exiledRole: target.role,
      headline: `${target.name} condannato dal Giustiziere!`,
      subtext: `${target.name} (${getCharacterById(target.characterId).name}) era un ${roleLabel}.`
    }
  };

  const currentChronicle = Array.isArray(room.chronicle) ? room.chronicle : [];
  updates["chronicle"] = currentChronicle.concat({
    round,
    text: `Il Giustiziere ha condannato all'esilio ${target.name} (${formatPersonaAndRole(target)}).`
  });

  state.justiciarPublicMode = false;
  await state.roomRef.update(updates);
}

async function tallyExileVotes(room, alive) {
  if (!state.isHost || room.phase !== "voting") return;

  const counts = {};
  alive.forEach((p) => {
    if (p.vote) {
      counts[p.vote] = (counts[p.vote] || 0) + 1;
    }
  });

  let topId = null;
  let maxVotes = 0;
  let tie = false;

  Object.entries(counts).forEach(([targetId, c]) => {
    if (c > maxVotes) {
      maxVotes = c;
      topId = targetId;
      tie = false;
    } else if (c === maxVotes && maxVotes > 0) {
      tie = true;
    }
  });

  const round = room.round || 1;
  const currentChronicle = Array.isArray(room.chronicle) ? room.chronicle : [];
  const updates = { phase: "exile" };

  if (!topId || tie || maxVotes === 0) {
    updates["exileResult"] = {
      mode: "tie",
      exiledId: null,
      exiledName: null,
      exiledCharacterId: null,
      exiledRole: null,
      headline: "Nessuno è stato esiliato",
      subtext: "La Tavola Rotonda è divisa: nessun esilio in questo round."
    };
    updates["chronicle"] = currentChronicle.concat({
      round,
      text: `Tavola Rotonda: parità o nessun voto, nessuno esiliato.`
    });
  } else {
    const exiled = room.players[topId];
    const roleLabel = formatRoleLabel(exiled.role);
    updates[`players/${topId}/alive`] = false;
    updates["exileResult"] = {
      mode: "voted",
      exiledId: topId,
      exiledName: exiled.name,
      exiledCharacterId: exiled.characterId,
      exiledRole: exiled.role,
      headline: `${exiled.name} è stato esiliato!`,
      subtext: `Ha ricevuto ${maxVotes} vot${maxVotes === 1 ? "o" : "i"}.`
    };
    updates["chronicle"] = currentChronicle.concat({
      round,
      text: `Esiliato ${exiled.name} (${formatPersonaAndRole(exiled)}) con ${maxVotes} vot${maxVotes === 1 ? "o" : "i"}.`
    });
  }

  await state.roomRef.update(updates);
}

/* ----------------------------- ESITO ESILIO ----------------------------- */
function renderExileScreen(room) {
  const res = room.exileResult || {};
  const isCondemned = res.mode === "justiciar";
  dom.exileEyebrow.textContent = isCondemned ? "SENTENZA DEL GIUSTIZIERE" : "VERDETTO DELLA TAVOLA ROTONDA";
  dom.exileAnnouncement.textContent = res.headline || "Nessuno è stato esiliato";
  dom.exileSubtext.textContent = res.subtext || "";

  if (res.exiledId) {
    const fakePlayer = { characterId: res.exiledCharacterId };
    dom.exileAvatar.innerHTML = renderAvatarHtml(fakePlayer, "avatar-img");
    const isTraitor = res.exiledRole === "traitor";
    dom.exileRoleReveal.classList.remove("hidden");
    dom.exileRoleReveal.textContent = isTraitor
      ? "🗡️ ERA UN TRADITORE!"
      : "🛡️ ERA UN FEDELE";
  } else {
    dom.exileAvatar.innerHTML = "⚖️";
    dom.exileRoleReveal.classList.add("hidden");
  }

  dom.hostExileNext.classList.toggle("hidden", !state.isHost);
  dom.guestExileWait.classList.toggle("hidden", state.isHost);
}

async function startNightPhase() {
  if (!state.isHost || !state.roomData) return;
  const room = state.roomData;

  if (checkWinConditionAndFinish(room)) return;

  SoundFX.night();
  const updates = {
    phase: "night",
    nightKillTarget: null
  };
  playersArray(room).forEach((p) => {
    updates[`players/${p.id}/nightKillTarget`] = null;
  });

  await state.roomRef.update(updates);
}

/* ----------------------------- FASE NOTTE ----------------------------- */
function renderNightScreen(room) {
  const mePlayer = me(room);
  const isAliveTraitor = Boolean(mePlayer && mePlayer.alive !== false && mePlayer.role === "traitor");
  const alive = alivePlayers(room);

  if (isAliveTraitor) {
    dom.nightTraitorView.classList.remove("hidden");
    dom.nightFaithfulView.classList.add("hidden");

    const traitors = alive.filter((p) => p.role === "traitor");
    const hasComplice = traitors.length > 1;
    dom.traitorChatBox.classList.toggle("hidden", !hasComplice);

    if (hasComplice) {
      dom.nightTraitorTitle.textContent = "Coniglio dei Traditori";
      dom.nightTraitorDesc.textContent = "Accordatevi in chat segreta e scegliete una vittima da colpire.";
      renderTraitorChat(room);
    } else {
      dom.nightTraitorTitle.textContent = "Scegli la vittima della notte";
      dom.nightTraitorDesc.textContent = "Se il bersaglio possiede lo Scudo, sopravviverà.";
    }

    const targets = alive.filter((p) => p.role !== "traitor");
    const pool = targets.length > 0 ? targets : alive.filter((p) => p.id !== state.playerId);

    dom.nightTargetGrid.innerHTML = "";
    pool.forEach((t) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "vote-card" + (state.selectedNightTarget === t.id ? " selected" : "");
      card.innerHTML = `
        <span class="vote-card-avatar">${renderAvatarHtml(t, "avatar-img")}</span>
        <span class="v-name">${escapeHtml(t.name)}</span>
      `;
      card.addEventListener("click", () => {
        SoundFX.click();
        state.selectedNightTarget = t.id;
        renderNightScreen(room);
      });
      dom.nightTargetGrid.appendChild(card);
    });

    dom.confirmNightKillBtn.disabled = !state.selectedNightTarget;
    dom.confirmNightKillBtn.textContent = mePlayer.nightKillTarget
      ? "Bersaglio Aggiornato — Colpisci"
      : "Colpisci nell'Ombra";
  } else {
    dom.nightTraitorView.classList.add("hidden");
    dom.nightFaithfulView.classList.remove("hidden");

    dom.decoyOptions.innerHTML = "";
    alive
      .filter((p) => p.id !== state.playerId)
      .forEach((p) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "decoy-chip";
        chip.innerHTML = `${renderAvatarHtml(p, "decoy-mini-avatar")}<span>${escapeHtml(p.name)}</span>`;
        chip.addEventListener("click", () => {
          SoundFX.click();
          dom.decoyOptions.querySelectorAll(".decoy-chip").forEach((c) => c.classList.remove("active"));
          chip.classList.add("active");
        });
        dom.decoyOptions.appendChild(chip);
      });
  }

  if (state.isHost) {
    const aliveTraitors = alive.filter((p) => p.role === "traitor");
    if (aliveTraitors.length === 0) {
      resolveNight(room, null);
    } else {
      const allTraitorsPicked = aliveTraitors.every((t) => Boolean(t.nightKillTarget));
      if (allTraitorsPicked) {
        resolveNight(room, aliveTraitors);
      }
    }
  }
}

function renderTraitorChat(room) {
  const msgs = room.traitorChat ? Object.values(room.traitorChat).sort((a, b) => a.ts - b.ts) : [];
  dom.traitorMessages.innerHTML = "";
  msgs.forEach((m) => {
    const div = document.createElement("div");
    div.className = "chat-msg";
    div.innerHTML = `<strong>${escapeHtml(m.sender)}:</strong> ${escapeHtml(m.text)}`;
    dom.traitorMessages.appendChild(div);
  });
  dom.traitorMessages.scrollTop = dom.traitorMessages.scrollHeight;
}

async function sendTraitorChatMessage() {
  if (!state.roomCode || !state.playerId) return;
  const text = dom.traitorChatInput.value.trim();
  if (!text) return;
  const mePlayer = me();
  dom.traitorChatInput.value = "";
  await db.ref(`rooms/${state.roomCode}/traitorChat`).push({
    senderId: state.playerId,
    sender: mePlayer ? mePlayer.name : "Traditore",
    text,
    ts: Date.now()
  });
}

async function confirmNightKill() {
  if (!state.selectedNightTarget || !state.roomCode || !state.playerId) return;
  SoundFX.vote();
  await db.ref(`rooms/${state.roomCode}/players/${state.playerId}/nightKillTarget`).set(state.selectedNightTarget);
  showToast("Scelta notturna registrata nell'ombra.");
}

async function resolveNight(room, aliveTraitors) {
  if (!state.isHost || room.phase !== "night") return;

  let chosenTargetId = null;
  if (aliveTraitors && aliveTraitors.length > 0) {
    const picks = aliveTraitors.map((t) => t.nightKillTarget).filter(Boolean);
    chosenTargetId = picks[picks.length - 1] || null;
  }

  const round = room.round || 1;
  const currentChronicle = Array.isArray(room.chronicle) ? room.chronicle : [];
  const updates = {
    phase: "morning",
    shieldHolderId: null
  };

  if (!chosenTargetId || !room.players[chosenTargetId]) {
    updates["morningResult"] = {
      killedId: null,
      title: "Una notte silenziosa",
      text: "Nessuno è stato colpito durante la notte.",
      roleBadge: null
    };
    updates["chronicle"] = currentChronicle.concat({
      round,
      text: `Notte del Round ${round}: nessuna vittima.`
    });
  } else if (room.shieldHolderId === chosenTargetId) {
    const savedPlayer = room.players[chosenTargetId];
    updates["morningResult"] = {
      killedId: null,
      savedId: chosenTargetId,
      title: "Lo Scudo ha salvato una vita!",
      text: `I Traditori hanno colpito ${savedPlayer.name}, ma lo Scudo Segreto lo ha protetto!`,
      roleBadge: null
    };
    updates["chronicle"] = currentChronicle.concat({
      round,
      text: `Notte del Round ${round}: ${savedPlayer.name} è stato salvato dallo Scudo.`
    });
  } else {
    const victim = room.players[chosenTargetId];
    const headline = `${victim.name} è stato assassinato nella notte.`;
    updates[`players/${chosenTargetId}/alive`] = false;
    updates["assassinationAlert"] = {
      token: `${round}_${chosenTargetId}_${Date.now()}`,
      headline
    };
    updates["morningResult"] = {
      killedId: chosenTargetId,
      killedCharacterId: victim.characterId,
      killedRole: victim.role,
      title: headline,
      text: `${victim.name} (${getCharacterById(victim.characterId).name}) non si è svegliato all'alba.`,
      roleBadge: `ERA UN ${formatRoleLabel(victim.role)}`
    };
    updates["chronicle"] = currentChronicle.concat({
      round,
      text: `Notte del Round ${round}: assassinato ${victim.name} (${formatPersonaAndRole(victim)}).`
    });
  }

  await state.roomRef.update(updates);
}

/* ----------------------------- ALBA / ANNUNCIO DELITTO ----------------------------- */
function renderMorningScreen(room) {
  const res = room.morningResult || {};
  if (res.killedId && res.killedCharacterId) {
    dom.morningIcon.innerHTML = renderAvatarHtml({ characterId: res.killedCharacterId }, "avatar-img");
  } else if (res.savedId && room.players && room.players[res.savedId]) {
    dom.morningIcon.innerHTML = renderAvatarHtml(room.players[res.savedId], "avatar-img");
  } else {
    dom.morningIcon.textContent = "🌅";
  }

  dom.morningTitle.textContent = res.title || "Il sole sorge sul castello";
  dom.morningText.textContent = res.text || "";

  if (res.roleBadge) {
    dom.morningRoleBadge.classList.remove("hidden");
    dom.morningRoleBadge.textContent = res.roleBadge;
  } else {
    dom.morningRoleBadge.classList.add("hidden");
  }

  dom.hostMorningNext.classList.toggle("hidden", !state.isHost);
  dom.guestMorningWait.classList.toggle("hidden", state.isHost);
}

/* ----------------------------- AZIONI DELL'ALBA (FURTO, SCAMBI, SPIE + QUIZ) ----------------------------- */
async function proceedFromMorningToDawnActions() {
  if (!state.isHost || !state.roomData) return;
  hideAssassinationOverlay();
  const room = state.roomData;

  if (checkWinConditionAndFinish(room)) return;

  SoundFX.morning();
  const alive = alivePlayers(room);
  const steps = buildDawnSteps(room, alive);

  if (steps.length === 0) {
    await advanceToNextRoundFromDawn(room);
    return;
  }

  const resets = {};
  playersArray(room).forEach((p) => {
    resets[`players/${p.id}/dawnActedStep`] = null;
  });

  await state.roomRef.update({
    ...resets,
    phase: "dawn_actions",
    dawnState: {
      stepIndex: 0,
      steps,
      startedAt: Date.now(),
      durationSec: 25,
      lastOutcome: null
    }
  });
}

function buildDawnSteps(room, alive) {
  const steps = [];
  const shuffledAlive = shuffleArray(alive);

  const actor1 = shuffledAlive[0];
  if (actor1) {
    steps.push({
      index: 0,
      type: "steal_item",
      actorId: actor1.id,
      actorName: actor1.name,
      title: "Furto all'Alba",
      headline: "Ruba un oggetto a un giocatore",
      instruction: "Scegli un giocatore: ti impossesserai del suo oggetto attuale, ma non ti verrà mostrato quale sia."
    });
  }

  const actor2 = shuffledAlive[1] || shuffledAlive[0];
  if (actor2) {
    steps.push({
      index: 1,
      type: "shuffle_all_items",
      actorId: actor2.id,
      actorName: actor2.name,
      title: "Rimescolamento dei Destini",
      headline: "Mescola tutti gli oggetti del gioco",
      instruction: "Tocca Conferma per rimescolare casualmente gli oggetti tra tutti i giocatori in gioco senza vederne l'esito."
    });
  }

  const actor3 = shuffledAlive[2] || shuffledAlive[0];
  if (actor3) {
    steps.push({
      index: 2,
      type: "swap_two_items",
      actorId: actor3.id,
      actorName: actor3.name,
      title: "Scambio nell'Ombra",
      headline: "Scambia gli oggetti tra due giocatori",
      instruction: "Seleziona due giocatori (anche te stesso): i loro oggetti verranno scambiati senza che tu veda quali siano."
    });
  }

  const actor4 = shuffledAlive[3] || shuffledAlive[0];
  if (actor4) {
    steps.push({
      index: 3,
      type: "spy_current_item",
      actorId: actor4.id,
      actorName: actor4.name,
      title: "Lente dell'Alba",
      headline: "Scopri l'oggetto attuale di un giocatore",
      instruction: "Scegli un giocatore: vedrai qual è l'oggetto che possiede in questo momento."
    });
  }

  return steps;
}

function renderDawnActionsScreen(room) {
  const ds = room.dawnState;
  if (!ds || !Array.isArray(ds.steps) || ds.steps.length === 0) return;

  const step = ds.steps[ds.stepIndex] || ds.steps[0];
  const mePlayer = me(room);
  const isActor = Boolean(mePlayer && mePlayer.alive !== false && mePlayer.id === step.actorId);
  const hasActed = Boolean(mePlayer && mePlayer.dawnActedStep === step.index);

  if (state.lastDawnStepIndex !== step.index) {
    state.lastDawnStepIndex = step.index;
    state.selectedDawnTarget = null;
    state.selectedDawnQuizTarget = null;
    state.dawnQuizAnswered = false;
    dom.dawnQuizFeedback.classList.add("hidden");
    dom.dawnResultCard.classList.add("hidden");
  }

  dom.dawnStepEyebrow.textContent = `ALBA • TURNO ${step.index + 1} DI ${ds.steps.length}`;
  dom.dawnStepTitle.textContent = step.title;
  dom.hostDawnForceBox.classList.toggle("hidden", !state.isHost);

  if (isActor) {
    dom.dawnActiveActorView.classList.remove("hidden");
    dom.dawnGroupQuizView.classList.add("hidden");

    dom.dawnActorHeadline.textContent = step.headline;
    dom.dawnActorInstruction.textContent = step.instruction;

    const alive = alivePlayers(room);
    dom.dawnTargetGrid.innerHTML = "";

    if (step.type === "shuffle_all_items") {
      dom.dawnTargetGrid.classList.add("hidden");
      dom.dawnPrimaryActionBtn.disabled = hasActed;
      dom.dawnPrimaryActionBtn.textContent = hasActed ? "Oggetti Mescolati ✓" : "Conferma e Mescola Tutto";
    } else if (step.type === "swap_two_items") {
      dom.dawnTargetGrid.classList.remove("hidden");
      const chosenArr = Array.isArray(state.selectedDawnTarget) ? state.selectedDawnTarget : [];
      alive.forEach((p) => {
        const isPicked = chosenArr.includes(p.id);
        const card = document.createElement("button");
        card.type = "button";
        card.className = "vote-card" + (isPicked ? " selected" : "");
        card.innerHTML = `
          <span class="vote-card-avatar">${renderAvatarHtml(p, "avatar-img")}</span>
          <span class="v-name">${escapeHtml(p.name)}${isPicked ? " ✓" : ""}</span>
        `;
        card.addEventListener("click", () => {
          if (hasActed) return;
          SoundFX.click();
          let nextSel = Array.isArray(state.selectedDawnTarget) ? state.selectedDawnTarget.slice() : [];
          if (nextSel.includes(p.id)) {
            nextSel = nextSel.filter((id) => id !== p.id);
          } else if (nextSel.length < 2) {
            nextSel.push(p.id);
          } else {
            nextSel = [nextSel[1], p.id];
          }
          state.selectedDawnTarget = nextSel;
          renderDawnActionsScreen(room);
        });
        dom.dawnTargetGrid.appendChild(card);
      });
      dom.dawnPrimaryActionBtn.disabled = hasActed || chosenArr.length !== 2;
      dom.dawnPrimaryActionBtn.textContent = hasActed
        ? "Scambio Effettuato ✓"
        : `Conferma Scambio (${chosenArr.length}/2)`;
    } else {
      dom.dawnTargetGrid.classList.remove("hidden");
      const pool = step.type === "steal_item"
        ? alive.filter((p) => p.id !== state.playerId)
        : alive;

      pool.forEach((p) => {
        const isPicked = state.selectedDawnTarget === p.id;
        const card = document.createElement("button");
        card.type = "button";
        card.className = "vote-card" + (isPicked ? " selected" : "");
        card.innerHTML = `
          <span class="vote-card-avatar">${renderAvatarHtml(p, "avatar-img")}</span>
          <span class="v-name">${escapeHtml(p.name)}</span>
        `;
        card.addEventListener("click", () => {
          if (hasActed) return;
          SoundFX.click();
          state.selectedDawnTarget = p.id;
          renderDawnActionsScreen(room);
        });
        dom.dawnTargetGrid.appendChild(card);
      });

      dom.dawnPrimaryActionBtn.disabled = hasActed || !state.selectedDawnTarget;
      dom.dawnPrimaryActionBtn.textContent = hasActed
        ? "Azione Completata ✓"
        : step.type === "steal_item"
          ? "Conferma Furto"
          : "Osserva Oggetto";
    }

    if (hasActed && step.type === "spy_current_item" && ds.lastSpyResult && ds.lastSpyResult.spyActorId === state.playerId) {
      const spiedItem = getItemById(ds.lastSpyResult.itemId);
      dom.dawnResultCard.classList.remove("hidden");
      dom.dawnResultIconBox.innerHTML = renderItemThumbHtml(spiedItem);
      dom.dawnResultTitle.textContent = `${ds.lastSpyResult.targetName} possiede: ${spiedItem.name}`;
      dom.dawnResultDesc.textContent = "Tieni questa informazione per la Tavola Rotonda!";
    }
  } else {
    dom.dawnActiveActorView.classList.add("hidden");
    dom.dawnGroupQuizView.classList.remove("hidden");

    const quizQ = DAWN_QUIZ_QUESTIONS[(room.round + step.index) % DAWN_QUIZ_QUESTIONS.length];
    dom.dawnQuizQuestion.textContent = quizQ;

    const alive = alivePlayers(room);
    dom.dawnQuizGrid.innerHTML = "";
    alive.forEach((p) => {
      const isSel = state.selectedDawnQuizTarget === p.id;
      const card = document.createElement("button");
      card.type = "button";
      card.className = "vote-card" + (isSel ? " selected" : "");
      card.innerHTML = `
        <span class="vote-card-avatar">${renderAvatarHtml(p, "avatar-img")}</span>
        <span class="v-name">${escapeHtml(p.name)}</span>
      `;
      card.addEventListener("click", () => {
        if (state.dawnQuizAnswered) return;
        SoundFX.click();
        state.selectedDawnQuizTarget = p.id;
        renderDawnActionsScreen(room);
      });
      dom.dawnQuizGrid.appendChild(card);
    });

    dom.dawnConfirmQuizBtn.disabled = state.dawnQuizAnswered || !state.selectedDawnQuizTarget;
    dom.dawnConfirmQuizBtn.textContent = state.dawnQuizAnswered ? "Risposta Inviata ✓" : "Conferma";
  }

  startDawnTimer(room, step);

  if (state.isHost && hasActed) {
    advanceDawnStep(room);
  }
}

function startDawnTimer(room, step) {
  clearTimers();
  const ds = room.dawnState;
  const duration = ds.durationSec || 25;
  const startedAt = ds.startedAt || Date.now();

  const tick = () => {
    const elapsed = Math.max(0, (Date.now() - startedAt) / 1000);
    const remaining = Math.max(0, Math.ceil(duration - elapsed));
    const pct = Math.max(0, Math.min(100, ((duration - elapsed) / duration) * 100));

    dom.dawnTimerText.textContent = `${remaining}s`;
    dom.dawnTimerFill.style.width = `${pct}%`;

    const urgent = remaining <= 6;
    dom.dawnTimerText.classList.toggle("urgent", urgent);
    dom.dawnTimerFill.classList.toggle("urgent", urgent);

    if (remaining <= 0) {
      clearTimers();
      if (state.isHost && state.roomData && state.roomData.phase === "dawn_actions") {
        advanceDawnStep(state.roomData);
      }
    }
  };

  tick();
  state.dawnTimerInterval = setInterval(tick, 200);
}

async function confirmDawnQuizAnswer() {
  if (!state.selectedDawnQuizTarget || state.dawnQuizAnswered) return;
  state.dawnQuizAnswered = true;
  SoundFX.click();
  const target = state.roomData?.players?.[state.selectedDawnQuizTarget];
  dom.dawnConfirmQuizBtn.disabled = true;
  dom.dawnConfirmQuizBtn.textContent = "Risposta Inviata ✓";
  dom.dawnQuizFeedback.classList.remove("hidden");
  dom.dawnQuizFeedback.textContent = target
    ? `Hai indicato ${target.name} per questo quiz del regno.`
    : "Risposta registrata.";
}

async function confirmDawnPrimaryAction() {
  if (!state.roomCode || !state.playerId || !state.roomData?.dawnState) return;
  const room = state.roomData;
  const ds = room.dawnState;
  const step = ds.steps[ds.stepIndex];
  if (!step || step.actorId !== state.playerId) return;

  SoundFX.reveal();
  const updates = {
    [`players/${state.playerId}/dawnActedStep`]: step.index
  };

  if (step.type === "steal_item" && state.selectedDawnTarget) {
    const victimId = state.selectedDawnTarget;
    const myItem = room.players[state.playerId]?.itemId;
    const victimItem = room.players[victimId]?.itemId;
    updates[`players/${state.playerId}/itemId`] = victimItem;
    updates[`players/${victimId}/itemId`] = myItem;
    showToast("Oggetto sottratto nell'ombra!");
  } else if (step.type === "shuffle_all_items") {
    const alive = alivePlayers(room);
    const currentItems = shuffleArray(alive.map((p) => p.itemId));
    alive.forEach((p, i) => {
      updates[`players/${p.id}/itemId`] = currentItems[i];
    });
    showToast("Tutti gli oggetti sono stati rimescolati!");
  } else if (step.type === "swap_two_items" && Array.isArray(state.selectedDawnTarget) && state.selectedDawnTarget.length === 2) {
    const [idA, idB] = state.selectedDawnTarget;
    const itemA = room.players[idA]?.itemId;
    const itemB = room.players[idB]?.itemId;
    updates[`players/${idA}/itemId`] = itemB;
    updates[`players/${idB}/itemId`] = itemA;
    showToast("Scambio completato in segreto!");
  } else if (step.type === "spy_current_item" && state.selectedDawnTarget) {
    const target = room.players[state.selectedDawnTarget];
    if (target) {
      updates["dawnState/lastSpyResult"] = {
        spyActorId: state.playerId,
        targetName: target.name,
        itemId: target.itemId
      };
    }
  }

  await state.roomRef.update(updates);
}

async function advanceDawnStep(room) {
  if (!state.isHost || !room || !room.dawnState) return;
  clearTimers();
  const ds = room.dawnState;
  const nextIdx = ds.stepIndex + 1;

  if (nextIdx < ds.steps.length) {
    const resets = {};
    playersArray(room).forEach((p) => {
      resets[`players/${p.id}/dawnActedStep`] = null;
    });
    await state.roomRef.update({
      ...resets,
      "dawnState/stepIndex": nextIdx,
      "dawnState/startedAt": Date.now(),
      "dawnState/durationSec": 25,
      "dawnState/lastSpyResult": null
    });
  } else {
    await advanceToNextRoundFromDawn(room);
  }
}

async function advanceToNextRoundFromDawn(room) {
  if (!state.isHost) return;
  if (checkWinConditionAndFinish(room)) return;

  const nextRound = (room.round || 1) + 1;
  const resets = {
    round: nextRound,
    dawnState: null,
    votes: {}
  };
  playersArray(room).forEach((p) => {
    resets[`players/${p.id}/vote`] = null;
    resets[`players/${p.id}/nightKillTarget`] = null;
    resets[`players/${p.id}/readyBriefing`] = false;
    resets[`players/${p.id}/dawnActedStep`] = null;
  });

  if (nextRound <= 3) {
    resets["phase"] = "mission_briefing";
  } else {
    resets["phase"] = "voting";
  }

  await state.roomRef.update(resets);
}

/* ----------------------------- CONDIZIONE VITTORIA & GAME OVER ----------------------------- */
function checkWinConditionAndFinish(room) {
  if (!state.isHost || !room || room.phase === "gameover") return false;
  const alive = alivePlayers(room);
  const aliveTraitors = alive.filter((p) => p.role === "traitor");
  const aliveFaithful = alive.filter((p) => p.role !== "traitor");

  if (aliveTraitors.length === 0) {
    finishGame(room, "faithful", "Tutti i Traditori sono stati smascherati ed eliminati!");
    return true;
  }
  if (aliveTraitors.length >= aliveFaithful.length) {
    finishGame(room, "traitors", "I Traditori hanno pareggiato o superato i Fedeli: il castello è caduto!");
    return true;
  }
  return false;
}

async function finishGame(room, winnerSide, summaryText) {
  if (!state.isHost) return;
  clearTimers();
  hideAssassinationOverlay();
  await state.roomRef.update({
    phase: "gameover",
    winner: {
      side: winnerSide,
      summary: summaryText
    }
  });
}

function renderGameOverScreen(room) {
  const win = room.winner || { side: "faithful", summary: "Partita conclusa." };
  const isFaithfulWin = win.side === "faithful";

  dom.winnerIcon.textContent = isFaithfulWin ? "🛡️" : "🗡️";
  dom.winnerHeadline.textContent = isFaithfulWin ? "VINCONO I FEDELI!" : "VINCONO I TRADITORI!";
  dom.winnerSummary.textContent = win.summary;

  dom.finalRolesList.innerHTML = "";
  playersArray(room).forEach((p) => {
    const li = document.createElement("li");
    li.className = "player-item";
    const isTraitor = p.role === "traitor";
    const statusText = p.alive === false ? "Eliminato" : "Vivo";
    const currentItem = getItemById(p.itemId);
    li.innerHTML = `
      <div class="player-left">
        <span class="player-avatar-slot">${renderAvatarHtml(p, "avatar-img")}</span>
        <span><strong>${escapeHtml(p.name)}</strong> (${escapeHtml(getCharacterById(p.characterId).name)}) • ${statusText} • <em>${escapeHtml(currentItem.name)}</em></span>
      </div>
      <span class="pill">${isTraitor ? "🗡️ TRADITORE" : "🛡️ FEDELE"}</span>
    `;
    dom.finalRolesList.appendChild(li);
  });

  dom.chronicleList.innerHTML = "";
  const events = Array.isArray(room.chronicle) ? room.chronicle : [];
  events.forEach((ev) => {
    const li = document.createElement("li");
    li.className = "chronicle-item";
    li.innerHTML = `<span class="chronicle-round">Round ${ev.round}:</span> ${escapeHtml(ev.text)}`;
    dom.chronicleList.appendChild(li);
  });

  dom.hostGameOverControls.classList.toggle("hidden", !state.isHost);
}

async function playAgainInSameRoom() {
  if (!state.isHost || !state.roomData) return;
  SoundFX.click();
  const room = state.roomData;
  const updates = {
    phase: "lobby",
    round: 1,
    votes: {},
    traitorChat: {},
    generalChat: {},
    shieldHolderId: null,
    monocleHolderId: null,
    justiciarHolderId: null,
    lastMissionWinnerId: null,
    lastMissionRelicName: null,
    exileResult: null,
    morningResult: null,
    assassinationAlert: null,
    dawnState: null,
    winner: null,
    chronicle: []
  };

  playersArray(room).forEach((p) => {
    updates[`players/${p.id}/online`] = true;
    updates[`players/${p.id}/alive`] = true;
    updates[`players/${p.id}/role`] = null;
    updates[`players/${p.id}/itemId`] = null;
    updates[`players/${p.id}/coverItemId`] = null;
    updates[`players/${p.id}/readyRole`] = false;
    updates[`players/${p.id}/readyBriefing`] = false;
    updates[`players/${p.id}/missionAnswer`] = null;
    updates[`players/${p.id}/missionTimeMs`] = null;
    updates[`players/${p.id}/vote`] = null;
    updates[`players/${p.id}/nightKillTarget`] = null;
    updates[`players/${p.id}/monocleSpiedId`] = null;
    updates[`players/${p.id}/dawnActedStep`] = null;
  });

  await state.roomRef.update(updates);
}

/* ----------------------------- BINDING EVENTI UI ----------------------------- */
function bindEvents() {
  dom.soundToggleBtn.addEventListener("click", () => {
    const on = SoundFX.toggle();
    dom.soundToggleBtn.textContent = on ? "🔊" : "🔇";
    showToast(on ? "Effetti sonori attivati" : "Effetti sonori disattivati");
  });

  dom.leaveBtn.addEventListener("click", leaveRoom);

  if (dom.assassinationSlashOverlay) {
    dom.assassinationSlashOverlay.addEventListener("click", hideAssassinationOverlay);
  }

  dom.createRoomBtn.addEventListener("click", createRoom);
  dom.joinRoomBtn.addEventListener("click", joinRoom);
  dom.roomCodeInput.addEventListener("input", (e) => {
    e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
  });
  dom.roomCodeInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") joinRoom();
  });

  dom.copyInviteBtn.addEventListener("click", async () => {
    SoundFX.click();
    if (!state.roomCode) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${state.roomCode}`;
    const shareText = `Unisciti alla mia partita a Il Traditore! Codice stanza: ${state.roomCode}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Il Traditore", text: shareText, url });
        return;
      } catch (_) {}
    }
    try {
      await navigator.clipboard.writeText(`${shareText}\n${url}`);
      showToast("Link e codice stanza copiati!");
    } catch (_) {
      showToast(`Codice stanza: ${state.roomCode}`);
    }
  });

  dom.startGameBtn.addEventListener("click", startGame);

  dom.secretRoleCard.addEventListener("click", revealMyRole);
  dom.confirmRoleBtn.addEventListener("click", confirmRoleReady);

  dom.briefingContinueBtn.addEventListener("click", confirmBriefingContinue);

  dom.advanceToVotingBtn.addEventListener("click", () => {
    if (state.isHost && state.roomData) finishMissionPhase(state.roomData);
  });

  dom.confirmMonocleBtn.addEventListener("click", confirmMonocleSpy);
  dom.proceedFromMonocleBtn.addEventListener("click", proceedFromMonocleToVoting);
  dom.forceVotingFromMonocleBtn.addEventListener("click", () => {
    if (state.isHost && state.roomData) startVotingPhase(state.roomData);
  });

  dom.toggleJusticiarModeBtn.addEventListener("click", () => {
    SoundFX.click();
    state.justiciarPublicMode = !state.justiciarPublicMode;
    renderVotingScreen(state.roomData, false);
  });

  dom.confirmVoteBtn.addEventListener("click", confirmVote);
  dom.sendGeneralChatBtn.addEventListener("click", sendGeneralChatMessage);
  dom.generalChatInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendGeneralChatMessage();
  });
  dom.unreadChatBadge.addEventListener("click", () => {
    dom.unreadChatBadge.classList.add("hidden");
    dom.generalChatMessages.scrollTop = dom.generalChatMessages.scrollHeight;
  });

  dom.startNightBtn.addEventListener("click", startNightPhase);

  dom.confirmNightKillBtn.addEventListener("click", confirmNightKill);
  dom.sendTraitorChatBtn.addEventListener("click", sendTraitorChatMessage);
  dom.traitorChatInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendTraitorChatMessage();
  });

  dom.nextRoundBtn.addEventListener("click", proceedFromMorningToDawnActions);

  dom.dawnPrimaryActionBtn.addEventListener("click", confirmDawnPrimaryAction);
  dom.dawnConfirmQuizBtn.addEventListener("click", confirmDawnQuizAnswer);
  dom.forceNextDawnStepBtn.addEventListener("click", () => {
    if (state.isHost && state.roomData) advanceDawnStep(state.roomData);
  });

  dom.playAgainBtn.addEventListener("click", playAgainInSameRoom);
}

/* ----------------------------- INIT ----------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  initHomeForm();
  bindEvents();
});
