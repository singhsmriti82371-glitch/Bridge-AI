const state = {
  coords: { lat: 21.2514, lon: 81.6296 },
  voiceOn: true,
  // Shake: 6x -> 5s gap -> 2x = SOS
  shakeStage: "IDLE",
  s1Count: 0,
  s2Count: 0,
  lastShake: 0,
  gapTimer: null,
  gapSec: 0,
  lastAccel: null,
  // Hand hold
  handCand: null,
  handStart: 0,
  lastHandCommit: 0,
  // Face state
  faceCycle: ["A", "B", "C", "D", "E"],
  faceIdx: 0,
  mouthOpenAt: 0,
  mouthSpoke: false,
  lastFaceExprAt: 0
};

function speak(text, forceAnnounceOnly = false) {
  const ann = document.getElementById("live-announcer");
  if (ann) ann.textContent = text;
  if (!forceAnnounceOnly && state.voiceOn && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.05;
    window.speechSynthesis.speak(u);
  }
}

function vibrate(pat) {
  if ("vibrate" in navigator) {
    try { navigator.vibrate(pat); } catch (_) {}
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function switchTab(id) {
  document.querySelectorAll(".dash-panel").forEach((p) => p.classList.add("hidden"));
  document.getElementById(dash-)?.classList.remove("hidden");

  document.querySelectorAll(".dash-tab").forEach((b) => {
    const active = b.getAttribute("data-tab") === id;
    b.className = active
      ? "dash-tab active whitespace-nowrap px-4 py-2 rounded-xl font-bold text-xs bg-rose-600 text-white transition"
      : "dash-tab whitespace-nowrap px-4 py-2 rounded-xl font-semibold text-xs bg-slate-900 hover:bg-slate-800 text-slate-300 border border-white/10 transition";
  });
}

// --- GPS ---
function updateGPSUI() {
  const { lat, lon } = state.coords;
  const lbl = document.getElementById("gps-label");
  if (lbl) lbl.textContent = GPS: , ;
  const map = document.getElementById("sos-map");
  if (map) {
    const d = 0.02;
    map.src = https://www.openstreetmap.org/export/embed.html?bbox=%2C%2C%2C&layer=mapnik&marker=%2C;
  }
}

function loadGPS() {
  if (!("geolocation" in navigator)) {
    updateGPSUI();
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      state.coords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      updateGPSUI();
    },
    () => updateGPSUI(),
    { enableHighAccuracy: true, timeout: 7000 }
  );
}

// --- SOS SEND + RECEIVE/ACK LOOP ---
function renderSOSFeed(alerts) {
  const feed = document.getElementById("sos-feed");
  if (!feed) return;
  if (!alerts || alerts.length === 0) {
    feed.innerHTML = <div class="p-3 rounded-xl bg-slate-900/80 border border-white/10 text-slate-400">No SOS alerts yet.</div>;
    return;
  }
  feed.innerHTML = alerts.map((a) => {
    const isIncoming = a.direction === "INCOMING_RESPONSE";
    return 
      <div class="p-3.5 rounded-2xl  space-y-1">
        <div class="flex items-center justify-between font-bold">
          <span class="">
             • 
          </span>
          <span class="text-[10px] text-slate-300"></span>
        </div>
        <div class="text-white"> ()</div>
        <div class="text-[11px] text-teal-300">Reply/Status: </div>
        <div class="text-[10px] text-slate-400">GPS: ,  • Via </div>
      </div>
    ;
  }).join("");
}

async function fetchSOSUpdates() {
  try {
    const res = await fetch("/api/sos/updates");
    if (res.ok) {
      const data = await res.json();
      renderSOSFeed(data.alerts || []);
    }
  } catch (_) {}
}

async function sendSOS(source = "Button") {
  const name = (document.getElementById("sos-name")?.value || "User").trim();
  const profile = document.getElementById("sos-profile")?.value || "Universal SOS";
  const msgInput = (document.getElementById("sos-message")?.value || "").trim();
  const message = msgInput || Emergency SOS via ;

  vibrate([400, 150, 400]);
  speak(Sending SOS: );

  try {
    const res = await fetch("/api/sos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        profile,
        message,
        source,
        lat: state.coords.lat,
        lon: state.coords.lon
      })
    });
    if (res.ok) {
      await fetchSOSUpdates();
      speak("SOS sent and status received.");
    }
  } catch (_) {
    renderSOSFeed([{
      alert_id: "LOCAL-SOS",
      name,
      profile,
      message,
      source,
      lat: state.coords.lat,
      lon: state.coords.lon,
      direction: "OUTGOING",
      status: "QUEUED_OFFLINE",
      incoming_reply: "Will sync when connected"
    }]);
  }
}

async function simulateIncomingReply() {
  try {
    const res = await fetch("/api/sos/updates");
    if (!res.ok) return;
    const data = await res.json();
    const latest = (data.alerts || [])[0];
    if (!latest) return;
    const ackRes = await fetch(/api/sos//ack?reply_text=, {
      method: "POST"
    });
    if (ackRes.ok) {
      await fetchSOSUpdates();
      speak("Incoming responder reply received.");
    }
  } catch (_) {}
}

// --- SHAKE: 6x -> 5s gap -> 2x = SOS ---
function resetShake(note = "") {
  if (state.gapTimer) {
    clearInterval(state.gapTimer);
    state.gapTimer = null;
  }
  state.shakeStage = "IDLE";
  state.s1Count = 0;
  state.s2Count = 0;
  document.getElementById("shake-badge").textContent = "0 / 6";
  document.getElementById("shake-status-text").innerHTML =
    ${note ? note + " • " : ""}Shake <strong>6x</strong> to activate → wait <strong>5s</strong> → shake <strong>2x</strong> to auto-send SOS;
}

function startGap() {
  state.shakeStage = "GAP";
  state.gapSec = 5;
  switchTab("sos");
  vibrate([200, 100, 200]);
  speak("6 shakes detected. Wait 5 seconds, then shake 2 times for SOS.");

  const tick = () => {
    document.getElementById("shake-badge").textContent = Gap s;
    document.getElementById("shake-status-text").innerHTML =
      Activated! Wait <strong>s</strong> gap, then shake <strong>2 times</strong> for SOS;
  };
  tick();

  state.gapTimer = setInterval(() => {
    state.gapSec -= 1;
    if (state.gapSec > 0) {
      tick();
    } else {
      clearInterval(state.gapTimer);
      state.gapTimer = null;
      state.shakeStage = "READY_2X";
      state.s2Count = 0;
      vibrate([250]);
      speak("5 seconds over. Shake 2 times now for SOS.");
      document.getElementById("shake-badge").textContent = "2x: 0 / 2";
      document.getElementById("shake-status-text").innerHTML =
        Gap over! Shake <strong>2 times</strong> now to send <strong>SOS</strong>;
    }
  }, 1000);
}

function registerShake() {
  const now = Date.now();
  if (now - state.lastShake < 180) return;
  state.lastShake = now;

  if (state.shakeStage === "IDLE") {
    state.s1Count += 1;
    vibrate(50);
    document.getElementById("shake-badge").textContent = ${state.s1Count} / 6;
    if (state.s1Count >= 6) startGap();
  } else if (state.shakeStage === "GAP") {
    resetShake("Shaken during 5s gap — reset");
  } else if (state.shakeStage === "READY_2X") {
    state.s2Count += 1;
    vibrate(100);
    document.getElementById("shake-badge").textContent = 2x:  / 2;
    if (state.s2Count >= 2) {
      resetShake();
      sendSOS("Shake 6x -> 5s -> 2x");
    }
  }
}

function onMotion(e) {
  const a = e.accelerationIncludingGravity || e.acceleration;
  if (!a || a.x == null || a.y == null || a.z == null) return;
  if (!state.lastAccel) {
    state.lastAccel = { x: a.x, y: a.y, z: a.z };
    return;
  }
  const delta = Math.abs(a.x - state.lastAccel.x) + Math.abs(a.y - state.lastAccel.y) + Math.abs(a.z - state.lastAccel.z);
  state.lastAccel = { x: a.x, y: a.y, z: a.z };
  if (delta > 28) registerShake();
}

// --- DASHBOARD 2: HAND GESTURES ---
function handleHandCommand(cmd) {
  const box = document.getElementById("hand-output");
  if (!box) return;
  if (["A", "B", "C", "D", "E"].includes(cmd)) {
    box.value += cmd;
    speak(Typed );
  } else if (cmd === "SPACE") {
    box.value += " ";
    speak("Space");
  } else if (cmd === "RUB") {
    box.value = box.value.slice(0, -1);
    speak("Rubbed");
  } else if (cmd === "SPEAK") {
    speak(box.value.trim() || "Nothing typed yet");
  }
}

function classifyHand(lm) {
  const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  const scale = Math.max(dist(lm[0], lm[9]), 0.05);
  if (dist(lm[4], lm[8]) / scale < 0.28) return { cmd: "SPEAK", emoji: "👌", hint: "Pinch (Speak)" };

  const thumbOut = dist(lm[4], lm[17]) / scale > 1.15;
  const idxUp = lm[8].y < lm[6].y - 0.03;
  const midUp = lm[12].y < lm[10].y - 0.03;
  const rngUp = lm[16].y < lm[14].y - 0.03;
  const pnkUp = lm[20].y < lm[18].y - 0.03;
  const upCount = [idxUp, midUp, rngUp, pnkUp].filter(Boolean).length;

  if (upCount === 4 && thumbOut) return { cmd: "SPACE", emoji: "🖐️", hint: "Open Palm (Space)" };
  if (upCount === 0 && !thumbOut) return { cmd: "RUB", emoji: "✊", hint: "Fist (Rub)" };
  if (upCount === 0 && thumbOut) return { cmd: "A", emoji: "👍", hint: "Thumb Out (A)" };
  if (upCount === 1 && idxUp) return { cmd: "B", emoji: "☝️", hint: "1 Finger (B)" };
  if (upCount === 2 && idxUp && midUp) return { cmd: "C", emoji: "✌️", hint: "2 Fingers (C)" };
  if (upCount === 3 && idxUp && midUp && rngUp) return { cmd: "D", emoji: "🤟", hint: "3 Fingers (D)" };
  if (upCount === 4 && !thumbOut) return { cmd: "E", emoji: "🖖", hint: "4 Fingers (E)" };
  return null;
}

function stepHandHold(det) {
  const now = Date.now();
  const bar = document.getElementById("hand-progress");
  const emo = document.getElementById("hand-emoji");
  const lbl = document.getElementById("hand-detected");
  const hnt = document.getElementById("hand-hint");

  if (!det) {
    state.handCand = null;
    if (bar) bar.style.width = "0%";
    if (emo) emo.textContent = "✋";
    if (lbl) lbl.textContent = "READY";
    return;
  }

  if (emo) emo.textContent = det.emoji;
  if (lbl) lbl.textContent = det.cmd;
  if (hnt) hnt.textContent = det.hint;

  if (state.handCand !== det.cmd) {
    state.handCand = det.cmd;
    state.handStart = now;
    if (bar) bar.style.width = "10%";
    return;
  }

  const holdMs = 750;
  const elapsed = now - state.handStart;
  if (bar) bar.style.width = ${Math.min(100, Math.round((elapsed / holdMs) * 100))}%;

  if (elapsed >= holdMs && now - state.lastHandCommit > 850) {
    state.lastHandCommit = now;
    state.handStart = now;
    if (bar) bar.style.width = "0%";
    handleHandCommand(det.cmd);
  }
}

async function startHandCamera() {
  const video = document.getElementById("hand-video");
  const canvas = document.getElementById("hand-canvas");
  const ph = document.getElementById("hand-placeholder");
  if (!video || !canvas || typeof Hands === "undefined") return;

  const ctx = canvas.getContext("2d");
  const hands = new Hands({ locateFile: (f) => https://cdn.jsdelivr.net/npm/@mediapipe/hands/ });
  hands.setOptions({ maxNumHands: 1, modelComplexity: 1, minDetectionConfidence: 0.7, minTrackingConfidence: 0.65 });
  hands.onResults((res) => {
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 360;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (res.image) ctx.drawImage(res.image, 0, 0, canvas.width, canvas.height);
    if (res.multiHandLandmarks && res.multiHandLandmarks[0]) {
      const lm = res.multiHandLandmarks[0];
      if (typeof drawConnectors === "function" && typeof HAND_CONNECTIONS !== "undefined") {
        drawConnectors(ctx, lm, HAND_CONNECTIONS, { color: "#2dd4bf", lineWidth: 2 });
      }
      stepHandHold(classifyHand(lm));
    } else {
      stepHandHold(null);
    }
  });

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
    video.srcObject = stream;
    await video.play();
    if (ph) ph.classList.add("hidden");
    const frame = async () => {
      if (!video.paused && !video.ended) await hands.send({ image: video });
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  } catch (_) {
    if (ph) ph.textContent = "Camera access unavailable.";
  }
}

// --- DASHBOARD 3: FACE EXPRESSION CONTROL ---
function faceTypeNextLetter() {
  const box = document.getElementById("face-output");
  if (!box) return;
  const ch = state.faceCycle[state.faceIdx % state.faceCycle.length];
  state.faceIdx += 1;
  box.value += ch;
  speak(Face typed );
}

function faceAddSpace() {
  const box = document.getElementById("face-output");
  if (!box) return;
  box.value += " ";
  speak("Space");
}

function faceRubLast() {
  const box = document.getElementById("face-output");
  if (!box) return;
  box.value = box.value.slice(0, -1);
  speak("Rubbed");
}

function faceSpeakText() {
  const box = document.getElementById("face-output");
  speak((box?.value || "").trim() || "Nothing typed yet");
}

function evalFaceLandmarks(lm) {
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const faceH = Math.max(dist(lm[10], lm[152]), 0.1);
  const faceW = Math.max(dist(lm[234], lm[454]), 0.1);

  const mouthRatio = dist(lm[13], lm[14]) / faceH;
  const smileRatio = dist(lm[61], lm[291]) / faceW;
  const browRatio = dist(lm[105], lm[159]) / faceH;

  document.getElementById("face-expr-metrics").textContent =
    Mouth:  • Smile:  • Brow: ;

  const now = Date.now();
  const exprLbl = document.getElementById("face-expr-label");
  const exprEmo = document.getElementById("face-emoji");

  if (mouthRatio > 0.068) {
    if (!state.mouthOpenAt) {
      state.mouthOpenAt = now;
      state.mouthSpoke = false;
    }
    const held = now - state.mouthOpenAt;
    exprEmo.textContent = "😮";
    exprLbl.textContent = held > 1100 ? "LONG OPEN -> SPEAK" : "MOUTH OPEN";
    if (held > 1100 && !state.mouthSpoke) {
      state.mouthSpoke = true;
      faceSpeakText();
    }
  } else {
    if (state.mouthOpenAt && !state.mouthSpoke && now - state.mouthOpenAt > 220) {
      faceTypeNextLetter();
    }
    state.mouthOpenAt = 0;
    state.mouthSpoke = false;

    if (smileRatio > 0.43 && now - state.lastFaceExprAt > 900) {
      state.lastFaceExprAt = now;
      exprEmo.textContent = "😁";
      exprLbl.textContent = "SMILE -> SPACE";
      faceAddSpace();
    } else if (browRatio > 0.095 && now - state.lastFaceExprAt > 900) {
      state.lastFaceExprAt = now;
      exprEmo.textContent = "🤨";
      exprLbl.textContent = "BROW -> RUB";
      faceRubLast();
    } else {
      exprEmo.textContent = "🙂";
      exprLbl.textContent = "READY";
    }
  }
}

async function startFaceCamera() {
  const video = document.getElementById("face-video");
  const canvas = document.getElementById("face-canvas");
  const ph = document.getElementById("face-placeholder");
  if (!video || !canvas || typeof FaceMesh === "undefined") return;

  const ctx = canvas.getContext("2d");
  const fm = new FaceMesh({ locateFile: (f) => https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/ });
  fm.setOptions({ maxNumFaces: 1, refineLandmarks: true, minDetectionConfidence: 0.65, minTrackingConfidence: 0.65 });
  fm.onResults((res) => {
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 360;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (res.image) ctx.drawImage(res.image, 0, 0, canvas.width, canvas.height);
    if (res.multiFaceLandmarks && res.multiFaceLandmarks[0]) {
      evalFaceLandmarks(res.multiFaceLandmarks[0]);
    }
  });

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
    video.srcObject = stream;
    await video.play();
    if (ph) ph.classList.add("hidden");
    const frame = async () => {
      if (!video.paused && !video.ended) await fm.send({ image: video });
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  } catch (_) {
    if (ph) ph.textContent = "Camera access unavailable.";
  }
}

// --- BINDINGS ---
document.addEventListener("DOMContentLoaded", () => {
  loadGPS();
  fetchSOSUpdates();

  if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission !== "function") {
    window.addEventListener("devicemotion", onMotion);
  }

  document.querySelectorAll(".dash-tab").forEach((b) => {
    b.addEventListener("click", () => switchTab(b.getAttribute("data-tab")));
  });

  document.getElementById("btn-voice-toggle")?.addEventListener("click", (e) => {
    state.voiceOn = !state.voiceOn;
    e.currentTarget.textContent = state.voiceOn ? "🔊 Voice: ON" : "🔇 Voice: OFF";
  });

  document.getElementById("btn-enable-shake")?.addEventListener("click", async () => {
    if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
      const r = await DeviceMotionEvent.requestPermission();
      if (r === "granted") window.addEventListener("devicemotion", onMotion);
    } else {
      window.addEventListener("devicemotion", onMotion);
    }
    speak("Shake sensor enabled. Shake 6 times, wait 5 seconds, then shake 2 times for SOS.");
  });
  document.getElementById("btn-sim-shake")?.addEventListener("click", registerShake);

  // Dashboard 1: SOS
  document.getElementById("btn-send-sos")?.addEventListener("click", () => sendSOS("SOS Button"));
  document.getElementById("btn-refresh-sos")?.addEventListener("click", fetchSOSUpdates);
  document.getElementById("btn-sim-incoming")?.addEventListener("click", simulateIncomingReply);

  // Dashboard 2: Hand Gestures
  document.getElementById("btn-hand-cam")?.addEventListener("click", startHandCamera);
  document.querySelectorAll("[data-hand-cmd]").forEach((btn) => {
    btn.addEventListener("click", () => handleHandCommand(btn.getAttribute("data-hand-cmd")));
  });
  document.getElementById("h-btn-space")?.addEventListener("click", () => handleHandCommand("SPACE"));
  document.getElementById("h-btn-rub")?.addEventListener("click", () => handleHandCommand("RUB"));
  document.getElementById("h-btn-speak")?.addEventListener("click", () => handleHandCommand("SPEAK"));
  document.getElementById("h-btn-clear")?.addEventListener("click", () => {
    const el = document.getElementById("hand-output");
    if (el) el.value = "";
  });
  document.getElementById("h-to-sos")?.addEventListener("click", () => {
    const val = document.getElementById("hand-output")?.value.trim();
    if (val) document.getElementById("sos-message").value = val;
    switchTab("sos");
  });
  document.getElementById("h-to-ai")?.addEventListener("click", () => {
    const val = document.getElementById("hand-output")?.value.trim();
    if (val) document.getElementById("ai-input").value = val;
    switchTab("assistant");
  });

  // Dashboard 3: Face Control
  document.getElementById("btn-face-cam")?.addEventListener("click", startFaceCamera);
  document.getElementById("f-sim-open")?.addEventListener("click", faceTypeNextLetter);
  document.getElementById("f-sim-smile")?.addEventListener("click", faceAddSpace);
  document.getElementById("f-sim-brow")?.addEventListener("click", faceRubLast);
  document.getElementById("f-sim-speak")?.addEventListener("click", faceSpeakText);
  document.getElementById("f-btn-rub")?.addEventListener("click", faceRubLast);
  document.getElementById("f-btn-speak")?.addEventListener("click", faceSpeakText);
  document.getElementById("f-btn-clear")?.addEventListener("click", () => {
    const el = document.getElementById("face-output");
    if (el) el.value = "";
    state.faceIdx = 0;
  });
  document.getElementById("f-to-sos")?.addEventListener("click", () => {
    const val = document.getElementById("face-output")?.value.trim();
    if (val) document.getElementById("sos-message").value = val;
    switchTab("sos");
  });

  // Dashboard 4: AI Assistant
  document.getElementById("btn-ai-ask")?.addEventListener("click", () => {
    const q = (document.getElementById("ai-input")?.value || "").trim();
    if (!q) return;
    const ans = Bridge AI: Location , . You asked "". Use SOS tab to send or track emergency alerts.;
    document.getElementById("ai-output").textContent = ans;
    speak(ans);
  });
  document.getElementById("btn-ai-read")?.addEventListener("click", () => {
    const q = (document.getElementById("ai-input")?.value || "").trim();
    if (q) speak(q);
  });
  document.getElementById("btn-ai-send-sos")?.addEventListener("click", () => {
    const q = (document.getElementById("ai-input")?.value || "").trim();
    if (q) document.getElementById("sos-message").value = q;
    switchTab("sos");
  });
});

// =========================================================
// MOBILE DUAL-STAGE SHAKE ENGINE
// Stage 1: 6 Shakes -> Activates & Focuses Bridge AI
// Stage 2: After 5-Second Gap -> 2 Shakes Triggers Auto-SOS
// =========================================================
let shakeStage = "IDLE"; // "IDLE" | "COOLDOWN_5S" | "ARMED_FOR_SOS"
let shakeCount = 0;
let lastShakeTime = 0;
let armedReadyTimestamp = 0;
let lastAccel = { x: null, y: null, z: null };

function updateShakeStatusUI(msg, badgeText) {
  const txtEl = document.getElementById("shake-live-text");
  const badgeEl = document.getElementById("shake-counter-badge");
  if (txtEl && msg) txtEl.innerHTML = msg;
  if (badgeEl && badgeText) badgeEl.textContent = badgeText;
}

function registerSinglePhoneShake() {
  const now = Date.now();
  // Debounce single shake impulses (minimum 280ms apart)
  if (now - lastShakeTime < 280) return;

  // Reset count if user paused for more than 4 seconds during Stage 1
  if (shakeStage === "IDLE" && now - lastShakeTime > 4000) {
    shakeCount = 0;
  }
  lastShakeTime = now;

  // STAGE 1: Waiting for 6 Shakes to Activate Bridge AI
  if (shakeStage === "IDLE") {
    shakeCount++;
    if (navigator.vibrate) navigator.vibrate(80);
    updateShakeStatusUI(
      currentLang === "hi"
        ? `फ़ोन शेक डिटेक्ट हुआ (${shakeCount}/6) — सक्रिय करने के लिए कुल 6 बार हिलाएं`
        : `Phone shake detected (${shakeCount}/6) — Shake 6 times to activate Bridge AI`,
      `Shakes: ${shakeCount} / 6`
    );

    if (shakeCount >= 6) {
      shakeStage = "COOLDOWN_5S";
      shakeCount = 0;
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      triggerVisualFlash();
      window.focus();
      switchTab("sos");

      speakLoud(
        currentLang === "hi"
          ? "ब्रिज एआई सक्रिय हो गया है। 5 सेकंड रुकें, फिर SOS भेजने के लिए फ़ोन को 2 बार हिलाएं।"
          : "Bridge AI activated. Wait 5 seconds, then shake 2 more times to send emergency SOS."
      );

      let waitSec = 5;
      updateShakeStatusUI(
        currentLang === "hi"
          ? `ब्रिज एआई सक्रिय! <strong>${waitSec} सेकंड</strong> रुकें...`
          : `Bridge AI Active! Wait <strong>${waitSec}s</strong> before 2-shake SOS...`,
        `Wait ${waitSec}s`
      );

      const gapTimer = setInterval(() => {
        waitSec--;
        if (waitSec > 0) {
          updateShakeStatusUI(
            currentLang === "hi"
              ? `ब्रिज एआई सक्रिय! <strong>${waitSec} सेकंड</strong> रुकें...`
              : `Bridge AI Active! Wait <strong>${waitSec}s</strong> before 2-shake SOS...`,
            `Wait ${waitSec}s`
          );
        } else {
          clearInterval(gapTimer);
          shakeStage = "ARMED_FOR_SOS";
          shakeCount = 0;
          armedReadyTimestamp = Date.now();
          if (navigator.vibrate) navigator.vibrate([300, 100, 300]);
          speakLoud(
            currentLang === "hi"
              ? "5 सेकंड पूरे हुए। अब SOS भेजने के लिए फ़ोन को 2 बार शेक करें।"
              : "5 seconds complete. Shake 2 times now to send SOS."
          );
          updateShakeStatusUI(
            currentLang === "hi"
              ? `तैयार! SOS भेजने के लिए अब <strong>2 बार</strong> फ़ोन हिलाएं`
              : `READY! Shake <strong>2 times</strong> now to trigger SOS`,
            `SOS Shakes: 0 / 2`
          );
        }
      }, 1000);
    }
  }
  // STAGE 2: Armed after 5s gap -> 2 Shakes triggers SOS immediately!
  else if (shakeStage === "ARMED_FOR_SOS") {
    shakeCount++;
    if (navigator.vibrate) navigator.vibrate(150);
    updateShakeStatusUI(
      currentLang === "hi"
        ? `SOS शेक (${shakeCount}/2)...`
        : `SOS Shake (${shakeCount}/2)...`,
      `SOS Shakes: ${shakeCount} / 2`
    );

    if (shakeCount >= 2) {
      shakeStage = "IDLE";
      shakeCount = 0;
      if (navigator.vibrate) navigator.vibrate([500, 150, 500]);
      document.getElementById("sos-msg").value = "MOBILE 6+2 SHAKE EMERGENCY SOS";
      document.getElementById("btn-trigger-sos").click();
      updateShakeStatusUI(
        currentLang === "hi"
          ? `🚨 <strong>SOS अलर्ट भेज दिया गया है!</strong>`
          : `🚨 <strong>EMERGENCY SOS DISPATCHED!</strong>`,
        `SOS SENT`
      );
    }
  }
}

function handleDeviceMotion(event) {
  const acc = event.accelerationIncludingGravity || event.acceleration;
  if (!acc || acc.x === null) return;

  if (lastAccel.x !== null) {
    const delta = Math.abs(acc.x - lastAccel.x) + Math.abs(acc.y - lastAccel.y) + Math.abs(acc.z - lastAccel.z);
    if (delta > 26) {
      registerSinglePhoneShake();
    }
  }
  lastAccel = { x: acc.x, y: acc.y, z: acc.z };
}

// Enable Motion Sensor (Handles iOS 13+ permission + Android automatic motion)
async function enableMobileShakeSensor() {
  if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
    try {
      const perm = await DeviceMotionEvent.requestPermission();
      if (perm === "granted") {
        window.addEventListener("devicemotion", handleDeviceMotion);
      }
    } catch (e) {}
  } else {
    window.addEventListener("devicemotion", handleDeviceMotion);
  }
  const btn = document.getElementById("btn-enable-shake");
  if (btn) btn.textContent = "📳 Shake Sensor: ON";
  speakLoud(currentLang === "hi" ? "फ़ोन शेक सेंसर चालू हो गया है" : "Phone shake sensor enabled");
}

document.getElementById("btn-enable-shake").addEventListener("click", enableMobileShakeSensor);
document.getElementById("btn-sim-shake").addEventListener("click", registerSinglePhoneShake);

// Auto-attach motion listener on Android/Chrome immediately
if (typeof window !== "undefined") {
  window.addEventListener("devicemotion", handleDeviceMotion);
}
