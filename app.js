// ============================================================================
// IL TRADITORE — Logica di gioco sincronizzata con Firebase Realtime Database
// ============================================================================

// Se usi una configurazione Firebase globale nell'HTML (es. window.FIREBASE_CONFIG),
// viene letta automaticamente; in alternativa puoi inserirla qui sotto.
const FALLBACK_FIREBASE_CONFIG = window.FIREBASE_CONFIG || null;

let db = null;
let rtdbRef = null;
let rtdbSet = null;
let rtdbGet = null;
let rtdbUpdate = null;
let rtdbPush = null;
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
      rtdbPush = mod.push;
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
      rtdbPush = dbMod.push;
      rtdbOnValue = dbMod.onValue;
      return true;
    }
  } catch (err) {
    console.error("Errore inizializzazione Firebase:", err);
  }
  return false;
}

// ----------------------------------------------------------------------------
// PERSONAGGI (allineati ai file immagine caricati su GitHub)
// ----------------------------------------------------------------------------
export const CHARACTER_ROSTER = [
  { id: "boia", name: "Boia", img: "boia.jpg", emoji: "🪓" },
  { id: "strega", name: "Strega", img: "strega.jpg", emoji: "🔮" },
  { id: "guardia", name: "Guardia", img: "guardia.jpg", emoji: "🛡️" },
  { id: "cantastorie", name: "Cantastorie", img: "cantastorie.jpg", emoji: "🎵" },
  { id: "mercante", name: "Mercante", img: "mercante.jpg", emoji: "🪙" },
  { id: "oracolo", name: "Oracolo", img: "oracolo.jpg", emoji: "✨" }
];

// ----------------------------------------------------------------------------
// OGGETTI SEGRETI (stesso numero dei personaggi base + oggetto extra Traditore)
// ----------------------------------------------------------------------------
export const SECRET_ITEMS = [
  {
    id: "candelabro",
    name: "Candelabro",
    img: "candelabro.jpg",
    emoji: "🕯️",
    desc: "La fiamma trema quando un Traditore compie una mossa notturna."
  },
  {
    id: "amuleto",
    name: "Amuleto",
    img: "amuleto.jpg",
    emoji: "📿",
    desc: "Protegge il possessore da un singolo attacco notturno."
  },
  {
    id: "libro_antico",
    name: "Libro Antico",
    img: "libro_antico.jpg",
    emoji: "📖",
    desc: "Custodisce un indizio sul ruolo o sull'allineamento di un giocatore."
  },
  {
    id: "pozione",
    name: "Pozione",
    img: "pozione.jpg",
    emoji: "🧪",
    desc: "Permette di salvare o alterare l'esito di una notte."
  },
  {
    id: "pergamena",
    name: "Pergamena",
    img: "pergamena.jpg",
    emoji: "📜",
    desc: "Consente di inviare un messaggio segreto o verificare un voto."
  },
  {
    id: "scettro",
    name: "Scettro",
    img: "scettro.jpg",
    emoji: "👑",
    desc: "Conferisce autorità durante il consiglio e pesa sulle decisioni."
  }
];

// Oggetto esclusivo assegnato in aggiunta al Traditore (insieme al Coltello)
export const TRAITOR_BONUS_ITEM = {
  id: "coltello_reliquia",
  name: "Pugnale del Traditore",
  img: "coltello.jpg",
  emoji: "🗡️",
  desc: "Reliquia extra del Traditore: affila l'azione notturna e semina sospetti."
};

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
  unsubscribeRoom: null
};

const el = {
  homeScreen: document.getElementById("homeScreen"),
  lobbyScreen: document.getElementById("lobbyScreen"),
  gameScreen: document.getElementById("gameScreen"),
  roomBadge: document.getElementById("roomBadge"),
  exitRoomBtn: document.getElementById("exitRoomBtn"),
  soundToggleBtn: document.getElementById("soundToggleBtn"),
  playerNameInput: document.getElementById("playerNameInput"),
  createRoomBtn: document.getElementById("createRoomBtn"),
  joinCodeInput: document.getElementById("joinCodeInput"),
  joinRoomBtn: document.getElementById("joinRoomBtn"),
  homeError: document.getElementById("homeError"),
  lobbyCodeDisplay: document.getElementById("lobbyCodeDisplay"),
  copyCodeBtn: document.getElementById("copyCodeBtn"),
  shareInviteBtn: document.getElementById("shareInviteBtn"),
  traitorCountSelect: document.getElementById("traitorCountSelect"),
  playerCountLabel: document.getElementById("playerCountLabel"),
  hostBadge: document.getElementById("hostBadge"),
  lobbyPlayersList: document.getElementById("lobbyPlayersList"),
  lobbyError: document.getElementById("lobbyError"),
  startGameBtn: document.getElementById("startGameBtn"),
  waitingHostMsg: document.getElementById("waitingHostMsg"),
  phaseKicker: document.getElementById("phaseKicker"),
  phaseTitle: document.getElementById("phaseTitle"),
  aliveCounter: document.getElementById("aliveCounter"),
  briefingCard: document.getElementById("briefingCard"),
  revealCover: document.getElementById("revealCover"),
  revealIdentityBtn: document.getElementById("revealIdentityBtn"),
  identityRevealedBox: document.getElementById("identityRevealedBox"),
  myCharacterImg: document.getElementById("myCharacterImg"),
  myCharacterEmoji: document.getElementById("myCharacterEmoji"),
  myCharacterName: document.getElementById("myCharacterName"),
  myFactionBadge: document.getElementById("myFactionBadge"),
  myFactionHeading: document.getElementById("myFactionHeading"),
  myFactionDesc: document.getElementById("myFactionDesc"),
  myItemsContainer: document.getElementById("myItemsContainer"),
  readyNextPhaseBtn: document.getElementById("readyNextPhaseBtn"),
  readyStatusText: document.getElementById("readyStatusText"),
  gameplayCard: document.getElementById("gameplayCard"),
  tablePlayersGrid: document.getElementById("tablePlayersGrid"),
  actionPanel: document.getElementById("actionPanel"),
  chatMessages: document.getElementById("chatMessages"),
  chatForm: document.getElementById("chatForm"),
  chatInput: document.getElementById("chatInput"),
  gameOverCard: document.getElementById("gameOverCard"),
  winnerTitle: document.getElementById("winnerTitle"),
  winnerSubtitle: document.getElementById("winnerSubtitle"),
  finalRosterList: document.getElementById("finalRosterList"),
  playAgainBtn: document.getElementById("playAgainBtn"),
  toastBanner: document.getElementById("toastBanner")
};

function getOrCreatePlayerId() {
  let id = sessionStorage.getItem("traditore_pid");
  if (!id) {
    id = "p_" + Math.random().toString(36).slice(2, 10);
    sessionStorage.setItem("traditore_pid", id);
  }
  return id;
}

function showToast(msg) {
  el.toastBanner.textContent = msg;
  el.toastBanner.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.toastBanner.classList.add("hidden"), 2400);
}

function showError(targetEl, msg) {
  targetEl.textContent = msg;
  targetEl.classList.remove("hidden");
}

function hideError(targetEl) {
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

// ----------------------------------------------------------------------------
// ASSEGNAZIONE RANDOM PERSONAGGI & OGGETTI (oggetto extra al Traditore)
// ----------------------------------------------------------------------------
function assignRolesAndItems(playersMap, traitorCount) {
  const playerIds = Object.keys(playersMap);
  const shuffledIds = shuffleArray(playerIds);
  const actualTraitors = Math.min(Math.max(1, Number(traitorCount) || 1), Math.max(1, playerIds.length - 1));

  // Pool personaggi (riciclato in modo casuale se i giocatori superano il numero base)
  const charPool = [];
  while (charPool.length < playerIds.length) {
    charPool.push(...shuffleArray(CHARACTER_ROSTER));
  }

  // Pool oggetti base (stesso numero dei personaggi base, mescolato random)
  const itemPool = [];
  while (itemPool.length < playerIds.length) {
    itemPool.push(...shuffleArray(SECRET_ITEMS));
  }

  const updatedPlayers = { ...playersMap };

  shuffledIds.forEach((pid, idx) => {
    const isTraitor = idx < actualTraitors;
    const assignedChar = charPool[idx];
    const baseItem = itemPool[idx];
    const items = [baseItem];

    // Il Traditore riceve sempre l'oggetto extra insieme al pugnale
    if (isTraitor) {
      items.push({ ...TRAITOR_BONUS_ITEM });
    }

    updatedPlayers[pid] = {
      ...updatedPlayers[pid],
      role: isTraitor ? "traditore" : "fedele",
      characterId: assignedChar.id,
      characterName: assignedChar.name,
      characterImg: assignedChar.img,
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
  el.homeScreen.classList.remove("active");
  el.lobbyScreen.classList.remove("active");
  el.gameScreen.classList.remove("active");

  if (screenName === "home") el.homeScreen.classList.add("active");
  if (screenName === "lobby") el.lobbyScreen.classList.add("active");
  if (screenName === "game") el.gameScreen.classList.add("active");
}

function renderRoom() {
  const room = state.roomData;
  if (!room) {
    el.roomBadge.classList.add("hidden");
    el.exitRoomBtn.classList.add("hidden");
    switchScreen("home");
    return;
  }

  el.roomBadge.textContent = `STANZA: ${room.code}`;
  el.roomBadge.classList.remove("hidden");
  el.exitRoomBtn.classList.remove("hidden");

  if (room.status === "lobby") {
    switchScreen("lobby");
    renderLobby(room);
  } else if (room.status === "playing" || room.status === "finished") {
    switchScreen("game");
    renderGame(room);
  }
}

function renderLobby(room) {
  const players = Object.values(room.players || {});
  const isHost = room.hostId === state.playerId;

  el.lobbyCodeDisplay.textContent = room.code;
  el.playerCountLabel.textContent = String(players.length);
  el.hostBadge.textContent = isHost ? "Sei l'organizzatore" : "In sala";
  el.traitorCountSelect.value = String(room.traitorCount || 1);
  el.traitorCountSelect.disabled = !isHost;

  el.lobbyPlayersList.innerHTML = "";
  players.forEach((p) => {
    const li = document.createElement("li");
    li.className = "player-chip";
    li.innerHTML = `
      <span class="player-chip-name">${escapeHtml(p.name)}${p.id === state.playerId ? " (Tu)" : ""}</span>
      <span class="tag-pill">${p.id === room.hostId ? "Host" : "Pronto"}</span>
    `;
    el.lobbyPlayersList.appendChild(li);
  });

  if (isHost) {
    el.startGameBtn.classList.remove("hidden");
    el.waitingHostMsg.classList.add("hidden");
    el.startGameBtn.disabled = players.length < 3;
  } else {
    el.startGameBtn.classList.add("hidden");
    el.waitingHostMsg.classList.remove("hidden");
  }
}

function renderGame(room) {
  const players = Object.values(room.players || {});
  const alivePlayers = players.filter((p) => p.alive !== false);
  const me = room.players?.[state.playerId];

  el.aliveCounter.textContent = `Vivi: ${alivePlayers.length}/${players.length}`;

  if (room.status === "finished") {
    el.briefingCard.classList.add("hidden");
    el.gameplayCard.classList.add("hidden");
    el.gameOverCard.classList.remove("hidden");
    el.phaseKicker.textContent = "PARTITA CONCLUSA";
    el.phaseTitle.textContent = "Verdetto del Conclave";
    renderGameOver(room, players);
    return;
  }

  el.gameOverCard.classList.add("hidden");

  if (room.phase === "briefing") {
    el.briefingCard.classList.remove("hidden");
    el.gameplayCard.classList.add("hidden");
    el.phaseKicker.textContent = `TURNO ${room.round || 1} • BRIEFING`;
    el.phaseTitle.textContent = "Identità & Oggetti Segreti";
    renderBriefing(me, players);
    return;
  }

  el.briefingCard.classList.add("hidden");
  el.gameplayCard.classList.remove("hidden");

  const isNight = room.phase === "night";
  el.phaseKicker.textContent = `TURNO ${room.round || 1} • ${isNight ? "NOTTE" : "GIORNO"}`;
  el.phaseTitle.textContent = isNight ? "Ombre sul Conclave" : "Consiglio e Votazione";

  renderTableSeats(players, isNight);
  renderActionPanel(room, me, alivePlayers, isNight);
  renderChat(room.messages || []);
}

function renderBriefing(me, players) {
  if (!me) return;

  if (!state.identityRevealed) {
    el.revealCover.classList.remove("hidden");
    el.identityRevealedBox.classList.add("hidden");
    return;
  }

  el.revealCover.classList.add("hidden");
  el.identityRevealedBox.classList.remove("hidden");

  const charInfo = getCharacterById(me.characterId);
  el.myCharacterImg.src = charInfo.img;
  el.myCharacterImg.alt = charInfo.name;
  el.myCharacterImg.classList.remove("hidden");
  el.myCharacterEmoji.textContent = charInfo.emoji;
  el.myCharacterEmoji.classList.add("hidden");

  el.myCharacterImg.onerror = () => {
    el.myCharacterImg.classList.add("hidden");
    el.myCharacterEmoji.classList.remove("hidden");
  };

  const isTraitor = me.role === "traditore";
  el.myCharacterName.textContent = charInfo.name;
  el.myFactionBadge.textContent = isTraitor ? "TRADITORE" : "FEDELE";
  el.myFactionBadge.className = `badge-faction ${isTraitor ? "traditore" : "fedele"}`;

  el.myFactionHeading.textContent = isTraitor ? "SEI UN TRADITORE" : "SEI UN FEDELE";
  el.myFactionDesc.textContent = isTraitor
    ? "Elimina i Fedeli senza farti scoprire. Hai il Pugnale e un oggetto segreto extra."
    : "Indaga, confrontati con gli altri giocatori e vota per esiliare i Traditori.";

  el.myItemsContainer.innerHTML = "";
  (me.items || []).forEach((item, index) => {
    const isBonus = isTraitor && index > 0;
    const card = document.createElement("div");
    card.className = `item-card${isBonus ? " bonus-item" : ""}`;

    const thumbBox = document.createElement("div");
    thumbBox.className = "item-thumb-box";

    const img = document.createElement("img");
    img.className = "item-thumb-img";
    img.src = item.img;
    img.alt = item.name;

    const fallbackSpan = document.createElement("span");
    fallbackSpan.className = "item-thumb-emoji hidden";
    fallbackSpan.textContent = item.emoji || "✦";

    img.onerror = () => {
      img.classList.add("hidden");
      fallbackSpan.classList.remove("hidden");
    };

    thumbBox.appendChild(img);
    thumbBox.appendChild(fallbackSpan);

    const textWrap = document.createElement("div");
    textWrap.innerHTML = `
      <div class="item-title">${escapeHtml(item.name)}${isBonus ? " (Extra Traditore)" : ""}</div>
      <div class="item-desc">${escapeHtml(item.desc)}</div>
    `;

    card.appendChild(thumbBox);
    card.appendChild(textWrap);
    el.myItemsContainer.appendChild(card);
  });

  const readyCount = players.filter((p) => p.readyForDay).length;
  el.readyStatusText.textContent = `Giocatori pronti: ${readyCount}/${players.length}`;
  el.readyNextPhaseBtn.disabled = Boolean(me.readyForDay);
  el.readyNextPhaseBtn.textContent = me.readyForDay ? "In attesa degli altri..." : "Ho memorizzato tutto — Pronto!";
}

function renderTableSeats(players, isNight) {
  el.tablePlayersGrid.innerHTML = "";
  players.forEach((p) => {
    const charInfo = getCharacterById(p.characterId);
    const card = document.createElement("div");
    card.className = `seat-card${p.alive === false ? " dead" : ""}${p.id === state.playerId ? " me" : ""}`;
    card.innerHTML = `
      <div class="seat-top">
        <img src="${escapeAttr(charInfo.img)}" alt="${escapeAttr(charInfo.name)}" class="seat-avatar" onerror="this.style.display='none';" />
        <span class="seat-name">${escapeHtml(p.name)}</span>
      </div>
      <div class="seat-sub">${p.alive === false ? "Eliminato" : isNight ? "In attesa..." : (p.votedFor ? "Ha votato" : "Deve votare")}</div>
    `;
    el.tablePlayersGrid.appendChild(card);
  });
}

function renderActionPanel(room, me, alivePlayers, isNight) {
  el.actionPanel.innerHTML = "";

  if (!me || me.alive === false) {
    el.actionPanel.innerHTML = `<div class="waiting-note">Sei fuori dal gioco: puoi osservare l'andamento e scrivere in chat.</div>`;
    return;
  }

  const isHost = room.hostId === state.playerId;

  if (!isNight) {
    const title = document.createElement("div");
    title.className = "field-label";
    title.textContent = me.votedFor ? "Hai espresso il tuo voto" : "Vota chi esiliare";
    el.actionPanel.appendChild(title);

    alivePlayers
      .filter((p) => p.id !== state.playerId)
      .forEach((target) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "target-btn";
        btn.disabled = Boolean(me.votedFor);
        btn.innerHTML = `
          <span>${escapeHtml(target.name)}</span>
          <span>${me.votedFor === target.id ? "✓ Votato" : "Vota"}</span>
        `;
        btn.addEventListener("click", () => castDayVote(target.id));
        el.actionPanel.appendChild(btn);
      });

    if (isHost) {
      const resolveBtn = document.createElement("button");
      resolveBtn.type = "button";
      resolveBtn.className = "btn btn-outline-gold btn-sm";
      resolveBtn.style.marginTop = "12px";
      resolveBtn.textContent = "Chiudi Votazione e Passa alla Notte";
      resolveBtn.addEventListener("click", () => resolveDayVotes());
      el.actionPanel.appendChild(resolveBtn);
    }
  } else {
    if (me.role === "traditore") {
      const title = document.createElement("div");
      title.className = "field-label";
      title.textContent = me.nightTarget ? "Bersaglio notturno scelto" : "Scegli un bersaglio nella notte";
      el.actionPanel.appendChild(title);

      alivePlayers
        .filter((p) => p.id !== state.playerId && p.role !== "traditore")
        .forEach((target) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "target-btn";
          btn.disabled = Boolean(me.nightTarget);
          btn.innerHTML = `
            <span>${escapeHtml(target.name)}</span>
            <span>${me.nightTarget === target.id ? "🗡️ Colpito" : "Colpisci"}</span>
          `;
          btn.addEventListener("click", () => selectNightTarget(target.id));
          el.actionPanel.appendChild(btn);
        });
    } else {
      el.actionPanel.innerHTML = `<div class="waiting-note">È notte: resta in silenzio mentre il Traditore agisce nell'ombra...</div>`;
    }

    if (isHost) {
      const dawnBtn = document.createElement("button");
      dawnBtn.type = "button";
      dawnBtn.className = "btn btn-gold btn-sm";
      dawnBtn.style.marginTop = "12px";
      dawnBtn.textContent = "Svela l'Alba e Avvia Nuovo Giorno";
      dawnBtn.addEventListener("click", () => resolveNightAction());
      el.actionPanel.appendChild(dawnBtn);
    }
  }
}

function renderChat(messagesList) {
  const msgs = Array.isArray(messagesList) ? messagesList : Object.values(messagesList || {});
  el.chatMessages.innerHTML = "";
  msgs.slice(-40).forEach((m) => {
    const div = document.createElement("div");
    div.className = `chat-msg${m.system ? " system" : ""}`;
    div.textContent = m.system ? m.text : `${m.sender}: ${m.text}`;
    el.chatMessages.appendChild(div);
  });
  el.chatMessages.scrollTop = el.chatMessages.scrollHeight;
}

function renderGameOver(room, players) {
  const traitorsAlive = players.filter((p) => p.alive !== false && p.role === "traditore").length;
  if (traitorsAlive > 0) {
    el.winnerTitle.textContent = "VINCONO I TRADITORI";
    el.winnerSubtitle.textContent = "L'ombra ha prevalso sul Conclave.";
  } else {
    el.winnerTitle.textContent = "VINCONO I FEDELI";
    el.winnerSubtitle.textContent = "Tutti i Traditori sono stati smascherati.";
  }

  el.finalRosterList.innerHTML = "";
  players.forEach((p) => {
    const charInfo = getCharacterById(p.characterId);
    const row = document.createElement("div");
    row.className = "player-chip";
    row.innerHTML = `
      <span class="player-chip-name">${escapeHtml(p.name)} — ${escapeHtml(charInfo.name)}</span>
      <span class="tag-pill">${p.role === "traditore" ? "Traditore" : "Fedele"}</span>
    `;
    el.finalRosterList.appendChild(row);
  });
}

// ----------------------------------------------------------------------------
// AZIONI STANZA & TURNI
// ----------------------------------------------------------------------------
async function createRoom() {
  hideError(el.homeError);
  const name = el.playerNameInput.value.trim();
  if (!name) {
    showError(el.homeError, "Inserisci il tuo nome prima di creare una stanza.");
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

  const code = generateRoomCode();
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
        joinedAt: Date.now(),
        alive: true
      }
    },
    messages: [
      { text: `${name} ha aperto una nuova stanza.`, system: true, ts: Date.now() }
    ]
  };

  await rtdbSet(rtdbRef(db, `rooms/${code}`), roomPayload);
  subscribeToRoom(code);
}

async function joinRoom() {
  hideError(el.homeError);
  const name = el.playerNameInput.value.trim();
  const code = el.joinCodeInput.value.trim().toUpperCase();

  if (!name) {
    showError(el.homeError, "Inserisci il tuo nome per entrare.");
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

  await rtdbSet(rtdbRef(db, `rooms/${code}/players/${state.playerId}`), {
    id: state.playerId,
    name,
    joinedAt: Date.now(),
    alive: true
  });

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
  const room = state.roomData;
  if (!room || room.hostId !== state.playerId) return;

  const players = Object.values(room.players || {});
  if (players.length < 3) {
    showError(el.lobbyError, "Servono almeno 3 giocatori per iniziare.");
    return;
  }

  hideError(el.lobbyError);
  state.identityRevealed = false;

  const traitorCount = Number(el.traitorCountSelect.value) || 1;
  const assignedPlayers = assignRolesAndItems(room.players, traitorCount);

  await rtdbUpdate(rtdbRef(db, `rooms/${room.code}`), {
    status: "playing",
    phase: "briefing",
    round: 1,
    traitorCount,
    players: assignedPlayers,
    messages: [
      ...(Array.isArray(room.messages) ? room.messages : Object.values(room.messages || {})),
      { text: "La partita è iniziata! Scopri la tua identità e i tuoi oggetti.", system: true, ts: Date.now() }
    ]
  });
}

async function markReadyForDay() {
  const room = state.roomData;
  if (!room || !room.players?.[state.playerId]) return;

  await rtdbUpdate(rtdbRef(db, `rooms/${room.code}/players/${state.playerId}`), {
    readyForDay: true
  });

  const updatedSnap = await rtdbGet(rtdbRef(db, `rooms/${room.code}`));
  const latestRoom = updatedSnap.val();
  const allPlayers = Object.values(latestRoom.players || {});
  const allReady = allPlayers.length > 0 && allPlayers.every((p) => p.readyForDay);

  if (allReady && latestRoom.phase === "briefing") {
    await rtdbUpdate(rtdbRef(db, `rooms/${room.code}`), {
      phase: "day"
    });
  }
}

async function castDayVote(targetId) {
  const room = state.roomData;
  if (!room || room.phase !== "day") return;

  await rtdbUpdate(rtdbRef(db, `rooms/${room.code}/players/${state.playerId}`), {
    votedFor: targetId
  });
  showToast("Voto registrato.");
}

async function resolveDayVotes() {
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

  const msgs = Array.isArray(room.messages) ? [...room.messages] : Object.values(room.messages || {});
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
  const room = state.roomData;
  if (!room || room.phase !== "night") return;

  await rtdbUpdate(rtdbRef(db, `rooms/${room.code}/players/${state.playerId}`), {
    nightTarget: targetId
  });
  showToast("Scelta notturna confermata.");
}

async function resolveNightAction() {
  const room = state.roomData;
  if (!room || room.hostId !== state.playerId) return;

  const playersMap = { ...(room.players || {}) };
  const targets = Object.values(playersMap)
    .filter((p) => p.alive !== false && p.role === "traditore" && p.nightTarget)
    .map((p) => p.nightTarget);

  const msgs = Array.isArray(room.messages) ? [...room.messages] : Object.values(room.messages || {});
  if (targets.length > 0) {
    const victimId = targets[0];
    if (playersMap[victimId]) {
      playersMap[victimId] = { ...playersMap[victimId], alive: false };
      msgs.push({
        text: `All'alba si scopre che ${playersMap[victimId].name} non è sopravvissuto alla notte.`,
        system: true,
        ts: Date.now()
      });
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
  await rtdbUpdate(rtdbRef(db, `rooms/${room.code}`), {
    players: playersMap,
    phase: nextStatus === "finished" ? "gameover" : "day",
    round: (room.round || 1) + 1,
    status: nextStatus,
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
  e.preventDefault();
  const room = state.roomData;
  const text = el.chatInput.value.trim();
  if (!room || !text) return;

  const me = room.players?.[state.playerId];
  const msgs = Array.isArray(room.messages) ? [...room.messages] : Object.values(room.messages || {});
  msgs.push({
    sender: me?.name || state.playerName || "Giocatore",
    text,
    system: false,
    ts: Date.now()
  });

  el.chatInput.value = "";
  await rtdbUpdate(rtdbRef(db, `rooms/${room.code}`), {
    messages: msgs
  });
}

function leaveRoom() {
  if (state.unsubscribeRoom) {
    state.unsubscribeRoom();
    state.unsubscribeRoom = null;
  }
  state.roomCode = null;
  state.roomData = null;
  state.identityRevealed = false;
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
el.playerNameInput.value = state.playerName;
el.createRoomBtn.addEventListener("click", createRoom);
el.joinRoomBtn.addEventListener("click", joinRoom);
el.startGameBtn.addEventListener("click", startGame);
el.playAgainBtn.addEventListener("click", startGame);
el.exitRoomBtn.addEventListener("click", leaveRoom);

el.traitorCountSelect.addEventListener("change", async () => {
  const room = state.roomData;
  if (!room || room.hostId !== state.playerId) return;
  await rtdbUpdate(rtdbRef(db, `rooms/${room.code}`), {
    traitorCount: Number(el.traitorCountSelect.value) || 1
  });
});

el.copyCodeBtn.addEventListener("click", async () => {
  if (!state.roomCode) return;
  try {
    await navigator.clipboard.writeText(state.roomCode);
    showToast(`Codice ${state.roomCode} copiato.`);
  } catch {
    showToast(`Codice stanza: ${state.roomCode}`);
  }
});

el.shareInviteBtn.addEventListener("click", async () => {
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

el.revealIdentityBtn.addEventListener("click", () => {
  state.identityRevealed = true;
  renderRoom();
});

el.readyNextPhaseBtn.addEventListener("click", markReadyForDay);
el.chatForm.addEventListener("submit", sendChatMessage);

el.soundToggleBtn.addEventListener("click", () => {
  state.soundEnabled = !state.soundEnabled;
  el.soundToggleBtn.textContent = state.soundEnabled ? "🔊" : "🔇";
  showToast(state.soundEnabled ? "Audio attivato" : "Audio disattivato");
});

renderRoom();
