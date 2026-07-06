// ===== Akky's Chat =====
// Real shared chat using Firebase Realtime Database: messages are saved
// permanently, delivery/seen ticks, sound + popup when someone comes
// online, and an owner-only "clear chat" control.
//
// SETUP REQUIRED (one-time, free):
// 1. Go to https://console.firebase.google.com -> Add project (any name).
// 2. Build -> Realtime Database -> Create Database -> start in TEST MODE.
// 3. Project settings (gear icon) -> General -> "Your apps" -> Web (</>) ->
//    register it -> copy the firebaseConfig object it gives you.
// 4. Paste your values into firebaseConfig below, replacing the placeholders.
// 5. Change OWNER_PASSWORD below to something only you know.
// 6. Push to GitHub / GitHub Pages. Done.

const firebaseConfig = {
  apiKey: "AIzaSyBiZg57QFx3Kr6ivmecliM8sZnXEfVyHKI",
  authDomain: "akky-s-chat.firebaseapp.com",
  databaseURL: "https://akky-s-chat-default-rtdb.firebaseio.com",
  projectId: "akky-s-chat",
  storageBucket: "akky-s-chat.firebasestorage.app",
  messagingSenderId: "878906085765",
  appId: "1:878906085765:web:7fb0d9d7083d87d3c274ec"
};

// Only someone who knows this password can clear the whole chat.
// Change this before you publish the site.
const OWNER_PASSWORD = "akky123";

firebase.initializeApp(firebaseConfig);
const db = firebase.database();
const messagesRef = db.ref('messages');
const presenceRef = db.ref('presence');

const entryScreen = document.getElementById('entryScreen');
const garage = document.getElementById('garage');
const nicknameInput = document.getElementById('nicknameInput');
const entryHint = document.getElementById('entryHint');
const enterBtn = document.getElementById('enterBtn');
const myPlateDisplay = document.getElementById('myPlateDisplay');
const changeNameBtn = document.getElementById('changeNameBtn');
const clearChatBtn = document.getElementById('clearChatBtn');
const messagesEl = document.getElementById('messages');
const composer = document.getElementById('composer');
const messageInput = document.getElementById('messageInput');
const onlineCount = document.getElementById('onlineCount');
const toastHost = document.getElementById('toastHost');

let myName = '';
let myId = Math.random().toString(36).slice(2, 10);
let knownOnlineIds = new Set();

// ---- Sound: short beeps generated in-browser, no audio file needed ----
let audioCtx = null;
function beep(freq, durationMs) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.frequency.value = freq;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + durationMs / 1000);
  } catch (err) { /* audio not available, ignore */ }
}
function playMessageTune() { beep(700, 140); }
function playOnlineTune() { beep(500, 120); }

// ---- Toast popups ----
function showToast(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  toastHost.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

// ---- Color assignment: every nickname gets a consistent "car color" ----
const PLATE_COLORS = ['#ffd23f', '#33c4e8', '#37d67a', '#ff9f4a', '#c792ea', '#ff6b9d'];
function colorForName(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return PLATE_COLORS[Math.abs(hash) % PLATE_COLORS.length];
}

// ---- Entry screen ----
function tryEnter() {
  const val = nicknameInput.value.trim().toUpperCase().replace(/\s+/g, '-');
  if (!val) { entryHint.textContent = 'Pick a plate name to hit the track.'; return; }
  if (val.length > 14) { entryHint.textContent = 'Keep it under 14 characters.'; return; }
  myName = val;
  enterGarage();
}

enterBtn.addEventListener('click', tryEnter);
nicknameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryEnter(); });
nicknameInput.focus();

function enterGarage() {
  entryScreen.classList.add('hidden');
  garage.classList.remove('hidden');
  myPlateDisplay.textContent = myName;
  myPlateDisplay.style.background = colorForName(myName);
  addSystemMessage(`You joined as ${myName}`);
  loadHistoryThenListen();
  setupPresence();
  messageInput.focus();
}

// ---- Presence: online count + "X came online" popup + tune ----
function setupPresence() {
  const myPresenceRef = presenceRef.child(myId);
  myPresenceRef.set({ name: myName, at: Date.now() });
  myPresenceRef.onDisconnect().remove();

  presenceRef.once('value', (snap) => {
    snap.forEach((child) => knownOnlineIds.add(child.key));
    knownOnlineIds.add(myId);
    onlineCount.textContent = Math.max(knownOnlineIds.size, 1);

    presenceRef.on('child_added', (child) => {
      if (!knownOnlineIds.has(child.key)) {
        knownOnlineIds.add(child.key);
        const name = (child.val() && child.val().name) || 'Someone';
        if (child.key !== myId) {
          showToast(`🏎️ ${name} just came online`);
          playOnlineTune();
        }
      }
      presenceRef.once('value', (s) => onlineCount.textContent = Math.max(s.numChildren(), 1));
    });

    presenceRef.on('child_removed', (child) => {
      knownOnlineIds.delete(child.key);
      presenceRef.once('value', (s) => onlineCount.textContent = Math.max(s.numChildren(), 1));
    });
  });
}

// ---- Load saved history once, then listen for anything new ----
function loadHistoryThenListen() {
  const startedAt = Date.now();
  messagesRef.orderByChild('time').limitToLast(100).once('value', (snap) => {
    snap.forEach((child) => {
      const data = child.val();
      if (data.type === 'system') addSystemMessage(data.text);
      else renderMessage(data, data.id === myId, child.key);
    });
    messagesRef.orderByChild('time').startAt(startedAt + 1).on('child_added', (child) => {
      const data = child.val();
      if (data.type === 'system') { addSystemMessage(data.text); return; }
      if (data.id === myId) return;

      renderMessage(data, false, child.key);
      playMessageTune();

      // Mark delivered as soon as it reaches this other client.
      messagesRef.child(child.key).child('deliveredTo').child(myId).set(true);
    });
  });
}

// ---- Mark visible messages from others as "seen" ----
const seenObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      const key = entry.target.dataset.msgKey;
      if (key) messagesRef.child(key).child('seenBy').child(myId).set(true);
      seenObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.6 });

// ---- Owner: clear chat ----
clearChatBtn.addEventListener('click', () => {
  const pass = prompt('Owner password to clear the chat for everyone:');
  if (pass === null) return;
  if (pass !== OWNER_PASSWORD) { alert('Wrong password.'); return; }
  if (!confirm('This deletes the chat history for everyone. Continue?')) return;
  messagesRef.remove();
  messagesRef.push({ type: 'system', id: myId, text: `Chat cleared by ${myName} (owner)`, time: Date.now() });
  messagesEl.innerHTML = '';
});

// ---- Rename ----
changeNameBtn.addEventListener('click', () => {
  const next = prompt('Enter your new plate name:', myName)?.trim().toUpperCase().replace(/\s+/g, '-');
  if (!next) return;
  if (next.length > 14) { alert('Keep it under 14 characters.'); return; }
  const old = myName;
  myName = next;
  myPlateDisplay.textContent = myName;
  myPlateDisplay.style.background = colorForName(myName);
  addSystemMessage(`${old} renamed to ${myName}`);
  presenceRef.child(myId).update({ name: myName });
  messagesRef.push({ type: 'system', id: myId, text: `${old} renamed to ${myName}`, time: Date.now() });
});

// ---- Sending messages ----
composer.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = messageInput.value.trim();
  if (!text) return;
  const msg = { type: 'message', id: myId, name: myName, text, time: Date.now() };
  const newRef = messagesRef.push(msg);
  renderMessage(msg, true, newRef.key);
  messageInput.value = '';
});

// ---- Rendering ----
function renderMessage(data, mine, key) {
  const wrap = document.createElement('div');
  wrap.className = 'msg ' + (mine ? 'mine' : 'theirs');
  if (key) wrap.dataset.msgKey = key;

  const tag = document.createElement('span');
  tag.className = 'plate-tag';
  tag.textContent = data.name;
  if (!mine) tag.style.background = colorForName(data.name);

  const text = document.createElement('div');
  text.className = 'msg-text';
  text.textContent = data.text;

  const time = document.createElement('span');
  time.className = 'msg-time';
  const d = new Date(data.time || Date.now());
  time.textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  wrap.appendChild(tag);
  wrap.appendChild(document.createElement('br'));
  wrap.appendChild(text);

  if (mine) {
    const ticks = document.createElement('span');
    ticks.className = 'msg-ticks';
    ticks.textContent = '✓';
    time.appendChild(ticks);
    if (key) watchTicks(key, ticks);
  } else if (key) {
    seenObserver.observe(wrap);
  }

  wrap.appendChild(time);
  messagesEl.appendChild(wrap);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

// For my own sent message, watch its node to upgrade the tick icon as
// other people receive (delivered) or actually view (seen) it.
function watchTicks(key, ticksEl) {
  messagesRef.child(key).on('value', (snap) => {
    const val = snap.val();
    if (!val) return;
    const delivered = val.deliveredTo && Object.keys(val.deliveredTo).length > 0;
    const seen = val.seenBy && Object.keys(val.seenBy).length > 0;
    if (seen) {
      ticksEl.textContent = '✓✓';
      ticksEl.classList.add('seen');
    } else if (delivered) {
      ticksEl.textContent = '✓✓';
      ticksEl.classList.remove('seen');
    } else {
      ticksEl.textContent = '✓';
      ticksEl.classList.remove('seen');
    }
  });
}

function addSystemMessage(text) {
  const wrap = document.createElement('div');
  wrap.className = 'msg system';
  wrap.textContent = text;
  messagesEl.appendChild(wrap);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}
