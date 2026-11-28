const state = {
  coords: { lat: 21.2514, lon: 81.6296 },
  contacts: JSON.parse(localStorage.getItem("bridge_contacts") || "[]"),
  shakeStage: "IDLE", // "IDLE" | "GAP_5S" | "READY_2X"
  stage1Shakes: 0,
  stage2Shakes: 0,
  lastShakeAt: 0,
  gapTimerId: null,
  gapRemaining: 0,
  lastAccel: null,
  deferredPrompt: null,
  callInterval: null,
  recognition: null,
  listeningCaptions: false
};

if (state.contacts.length === 0) {
  state.contacts = [{ name: "Emergency Contact 1", phone: "+91-9876543210" }];
  localStorage.setItem("bridge_contacts", JSON.stringify(state.contacts));
}

function announce(msg, speakAloud = false) {
  const el = document.getElementById("sr-announcer");
  if (el) el.textContent = msg;
  if (speakAloud && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(msg);
    utter.rate = 1.05;
    window.speechSynthesis.speak(utter);
  }
}

function vibrate(pattern) {
  if ("vibrate" in navigator) {
    try { navigator.vibrate(pattern); } catch (_) {}
  }
}

function renderContacts() {
  const ul = document.getElementById("contact-list");
  if (!ul) return;
  ul.innerHTML = "";
  state.contacts.forEach((c, idx) => {
    const li = document.createElement("li");
    li.className = "flex items-center justify-between bg-slate-900/90 px-3 py-2 rounded-xl border border-white/10";
    li.innerHTML = 
      <div>
        <span class="font-bold text-white"></span>
        <span class="text-slate-400 ml-2"></span>
      </div>
      <button data-idx="49435" class="del-contact text-rose-400 hover:text-rose-300 font-bold text-xs">Remove</button>
    ;
    ul.appendChild(li);
  });

  document.querySelectorAll(".del-contact").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-idx"));
      state.contacts.splice(idx, 1);
      localStorage.setItem("bridge_contacts", JSON.stringify(state.contacts));
      renderContacts();
    });
  });
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}

function updateMapAndText() {
  const { lat, lon } = state.coords;
  const txt = document.getElementById("gps-coords-text");
  if (txt) txt.textContent = Live GPS: , ;
  const iframe = document.getElementById("osm-frame");
  if (iframe) {
    const d = 0.02;
    iframe.src = https://www.openstreetmap.org/export/embed.html?bbox=%2C%2C%2C&layer=mapnik&marker=%2C;
  }
}

function refreshGPS() {
  if (!("geolocation" in navigator)) {
    updateMapAndText();
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      state.coords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      updateMapAndText();
    },
    () => updateMapAndText(),
    { enableHighAccuracy: true, timeout: 8000 }
  );
}

// --- DUAL-STAGE SHAKE ENGINE: 6x Shake -> 5s Gap -> 2x Shake = SOS ---
function resetShakeState(reasonText = "") {
  if (state.gapTimerId) {
    clearInterval(state.gapTimerId);
    state.gapTimerId = null;
  }
  state.shakeStage = "IDLE";
  state.stage1Shakes = 0;
  state.stage2Shakes = 0;
  state.gapRemaining = 0;

  const badge = document.getElementById("shake-counter-badge");
  const live = document.getElementById("shake-live-text");
  if (badge) {
    badge.textContent = "Stage 1: 0 / 6";
    badge.className = "px-2.5 py-0.5 rounded-full bg-slate-800 border border-white/10 text-[11px] font-bold text-teal-300";
  }
  if (live) {
    live.innerHTML = ${reasonText ? reasonText + " • " : ""}Step 1: Shake <strong>6 times</strong> to Activate → Wait <strong>5s</strong> → Step 2: Shake <strong>2 times</strong> for SOS;
  }
}

function startFiveSecondGap() {
  state.shakeStage = "GAP_5S";
  state.stage2Shakes = 0;
  state.gapRemaining = 5;

  // Focus/open SOS tab & bring app to front
  window.focus();
  switchTab("sos");

  vibrate([200, 100, 200]);
  announce("Bridge AI activated after 6 shakes. Wait 5 seconds, then shake 2 times to send SOS.", true);

  const badge = document.getElementById("shake-counter-badge");
  const live = document.getElementById("shake-live-text");

  const renderGap = () => {
    if (badge) {
      badge.textContent = 5s Gap: s left;
      badge.className = "px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-[11px] font-bold text-amber-300";
    }
    if (live) {
      live.innerHTML = Activated! Wait <strong>s</strong> gap, then shake <strong>2 times</strong> for SOS;
    }
  };
  renderGap();

  state.gapTimerId = setInterval(() => {
    state.gapRemaining -= 1;
    if (state.gapRemaining > 0) {
      renderGap();
    } else {
      clearInterval(state.gapTimerId);
      state.gapTimerId = null;
      state.shakeStage = "READY_2X";
      state.stage2Shakes = 0;
      vibrate([300]);
      announce("5 seconds complete. Shake 2 times now to send emergency SOS.", true);
      if (badge) {
        badge.textContent = "Stage 2: 0 / 2";
        badge.className = "px-2.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/40 text-[11px] font-bold text-rose-300";
      }
      if (live) {
        live.innerHTML = Gap complete! Shake <strong>2 times</strong> now to trigger <strong>SOS</strong>;
      }
    }
  }, 1000);
}

function registerShakePulse() {
  const now = Date.now();
  // Debounce rapid accelerometer spikes within 180ms
  if (now - state.lastShakeAt < 180) return;
  state.lastShakeAt = now;

  if (state.shakeStage === "IDLE") {
    state.stage1Shakes += 1;
    vibrate(60);
    const badge = document.getElementById("shake-counter-badge");
    if (badge) badge.textContent = Stage 1:  / 6;

    if (state.stage1Shakes >= 6) {
      startFiveSecondGap();
    }
    return;
  }

  if (state.shakeStage === "GAP_5S") {
    // Shaking during the 5-second gap resets so accidental continuous shaking doesn't bypass the gap
    resetShakeState("Shaken during 5s gap — reset");
    return;
  }

  if (state.shakeStage === "READY_2X") {
    state.stage2Shakes += 1;
    vibrate(120);
    const badge = document.getElementById("shake-counter-badge");
    if (badge) badge.textContent = Stage 2:  / 2;

    if (state.stage2Shakes >= 2) {
      const countUsed = state.stage2Shakes;
      resetShakeState();
      triggerSOS(Dual-Stage Shake (6x → 5s gap → x));
    }
  }
}

function handleMotionEvent(event) {
  const acc = event.accelerationIncludingGravity || event.acceleration;
  if (!acc || acc.x == null || acc.y == null || acc.z == null) return;

  if (!state.lastAccel) {
    state.lastAccel = { x: acc.x, y: acc.y, z: acc.z };
    return;
  }

  const delta = Math.abs(acc.x - state.lastAccel.x) +
                Math.abs(acc.y - state.lastAccel.y) +
                Math.abs(acc.z - state.lastAccel.z);
  state.lastAccel = { x: acc.x, y: acc.y, z: acc.z };

  // Threshold tuned for deliberate phone shakes
  if (delta > 28) {
    registerShakePulse();
  }
}

async function enablePhoneShake() {
  if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
    try {
      const res = await DeviceMotionEvent.requestPermission();
      if (res === "granted") {
        window.addEventListener("devicemotion", handleMotionEvent);
        announce("Phone shake sensor enabled.", true);
      } else {
        announce("Motion permission denied.", false);
      }
    } catch (_) {
      announce("Could not request motion permission.", false);
    }
  } else {
    window.addEventListener("devicemotion", handleMotionEvent);
    announce("Phone shake sensor active.", true);
  }
}

async function triggerSOS(source = "Manual Button") {
  const name = (document.getElementById("sos-name")?.value || "User").trim();
  const profile = document.getElementById("sos-disability")?.value || "Emergency";
  const customMsg = (document.getElementById("sos-msg")?.value || "").trim();
  const message = customMsg || Emergency SOS via ! Need immediate help.;

  document.body.classList.add("sos-flash-active");
  setTimeout(() => document.body.classList.remove("sos-flash-active"), 4500);
  vibrate([500, 200, 500, 200, 700]);
  announce("Emergency SOS sent with your live location.", true);

  const payload = {
    name,
    disability_profile: profile,
    message,
    source,
    lat: state.coords.lat,
    lon: state.coords.lon,
    contacts: state.contacts
  };

  let serverInfo = "";
  try {
    const resp = await fetch("/api/sos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (resp.ok) {
      const data = await resp.json();
      serverInfo =  • ID: ;
    }
  } catch (_) {}

  const mapUrl = https://www.openstreetmap.org/?mlat=&mlon=#map=16//;
  const card = document.getElementById("sos-status-card");
  const details = document.getElementById("sos-status-details");
  const link = document.getElementById("sos-map-link");
  if (card) card.classList.remove("hidden");
  if (details) {
    details.textContent = ${name} (C:\Users\OMEN\Documents\WindowsPowerShell\Microsoft.PowerShell_profile.ps1) •  • GPS: , ;
  }
  if (link) link.href = mapUrl;
}

function openCallModal(targetName, number) {
  const modal = document.getElementById("calling-modal");
  const nameEl = document.getElementById("call-target-name");
  const numEl = document.getElementById("call-target-number");
  const timerEl = document.getElementById("call-timer");
  if (!modal) return;

  if (nameEl) nameEl.textContent = targetName;
  if (numEl) numEl.textContent = number;
  modal.classList.remove("hidden");

  let sec = 0;
  if (state.callInterval) clearInterval(state.callInterval);
  state.callInterval = setInterval(() => {
    sec += 1;
    const mm = String(Math.floor(sec / 60)).padStart(2, "0");
    const ss = String(sec % 60).padStart(2, "0");
    if (timerEl) timerEl.textContent = ${mm}: • Bridge AI Direct Call;
  }, 1000);
}

function switchTab(tabId) {
  document.querySelectorAll(".tab-section").forEach((s) => s.classList.add("hidden"));
  const target = document.getElementById(	ab-);
  if (target) target.classList.remove("hidden");

  document.querySelectorAll(".nav-btn").forEach((b) => {
    const active = b.getAttribute("data-tab") === tabId;
    b.className = active
      ? "nav-btn active whitespace-nowrap px-3.5 py-2 rounded-xl font-bold text-xs bg-rose-600 text-white shadow-sm transition"
      : "nav-btn whitespace-nowrap px-3.5 py-2 rounded-xl font-semibold text-xs bg-slate-900 hover:bg-slate-800 text-slate-300 border border-white/10 transition";
  });
}

document.addEventListener("DOMContentLoaded", () => {
  renderContacts();
  refreshGPS();

  // Auto-attach shake listener where allowed without explicit gesture prompt
  if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission !== "function") {
    window.addEventListener("devicemotion", handleMotionEvent);
  }

  document.getElementById("btn-enable-shake")?.addEventListener("click", enablePhoneShake);
  document.getElementById("btn-sim-shake")?.addEventListener("click", registerShakePulse);
  document.getElementById("btn-reset-shake")?.addEventListener("click", () => resetShakeState("Reset"));

  document.getElementById("btn-trigger-sos")?.addEventListener("click", () => triggerSOS("SOS Button"));
  document.getElementById("btn-call-112")?.addEventListener("click", () => openCallModal("National Emergency", "112"));
  document.getElementById("btn-call-108")?.addEventListener("click", () => openCallModal("Ambulance Service", "108"));
  document.getElementById("btn-end-call")?.addEventListener("click", () => {
    if (state.callInterval) clearInterval(state.callInterval);
    document.getElementById("calling-modal")?.classList.add("hidden");
  });

  document.getElementById("btn-speak-gps")?.addEventListener("click", () => {
    announce(Your current GPS location is latitude , longitude ., true);
  });
  document.getElementById("btn-refresh-gps")?.addEventListener("click", refreshGPS);

  document.getElementById("contact-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const n = document.getElementById("c-name")?.value.trim();
    const p = document.getElementById("c-phone")?.value.trim();
    if (!n || !p) return;
    state.contacts.push({ name: n, phone: p });
    localStorage.setItem("bridge_contacts", JSON.stringify(state.contacts));
    e.target.reset();
    renderContacts();
  });

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab")));
  });

  // Live Captions
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  document.getElementById("btn-live-captions")?.addEventListener("click", () => {
    const box = document.getElementById("live-caption-box");
    if (!SpeechRec) {
      if (box) box.textContent = "Speech recognition is not supported in this browser.";
      return;
    }
    if (!state.listeningCaptions) {
      state.recognition = new SpeechRec();
      state.recognition.continuous = true;
      state.recognition.interimResults = true;
      state.recognition.onresult = (event) => {
        let text = "";
        for (let i = 0; i < event.results.length; i++) {
          text += event.results[i][0].transcript + " ";
        }
        if (box) box.textContent = text.trim() || "...";
      };
      state.recognition.start();
      state.listeningCaptions = true;
      document.getElementById("btn-live-captions").textContent = "Stop Live Captions";
    } else {
      state.recognition?.stop();
      state.listeningCaptions = false;
      document.getElementById("btn-live-captions").textContent = "Start Live Captions";
    }
  });

  document.getElementById("btn-clear-captions")?.addEventListener("click", () => {
    const box = document.getElementById("live-caption-box");
    if (box) box.textContent = "...";
  });

  document.getElementById("btn-flash-alert")?.addEventListener("click", () => {
    document.body.classList.add("sos-flash-active");
    vibrate([300, 150, 300]);
    setTimeout(() => document.body.classList.remove("sos-flash-active"), 2500);
  });

  document.getElementById("btn-speak-bystander")?.addEventListener("click", () => {
    announce("Emergency assistance needed. Please check my live location or help me contact 112.", true);
  });

  document.getElementById("btn-speak-msg")?.addEventListener("click", () => {
    const txt = document.getElementById("quick-msg-box")?.value.trim();
    if (txt) announce(txt, true);
  });

  document.getElementById("btn-move-to-sos")?.addEventListener("click", () => {
    const txt = document.getElementById("quick-msg-box")?.value.trim();
    const sosInput = document.getElementById("sos-msg");
    if (txt && sosInput) sosInput.value = txt;
    switchTab("sos");
  });

  // PWA Install Prompt
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    state.deferredPrompt = e;
    document.getElementById("btn-install-pwa")?.classList.remove("hidden");
  });

  document.getElementById("btn-install-pwa")?.addEventListener("click", async () => {
    if (!state.deferredPrompt) return;
    state.deferredPrompt.prompt();
    await state.deferredPrompt.userChoice;
    state.deferredPrompt = null;
    document.getElementById("btn-install-pwa")?.classList.add("hidden");
  });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/static/sw.js").catch(() => {});
  }
});


// --- A, B, C, D, E LIVE TYPING ENGINE ---
let autoTypeInterval = null;

function appendTypedLetter(letter, syncToSos = true) {
  const out = document.getElementById("live-letter-output");
  if (!out) return;
  out.value = (out.value || "") + letter;

  if (syncToSos) {
    const sosMsg = document.getElementById("sos-msg");
    if (sosMsg) {
      sosMsg.value = out.value;
    }
  }
}

function runAutoTypeSequence(letters = ["A", "B", "C", "D", "E"], delayMs = 450) {
  if (autoTypeInterval) {
    clearInterval(autoTypeInterval);
    autoTypeInterval = null;
  }
  const out = document.getElementById("live-letter-output");
  if (out) out.value = "";

  let index = 0;
  autoTypeInterval = setInterval(() => {
    if (index >= letters.length) {
      clearInterval(autoTypeInterval);
      autoTypeInterval = null;
      return;
    }
    appendTypedLetter(letters[index], true);
    index += 1;
  }, delayMs);
}

document.querySelectorAll(".letter-type-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const ch = btn.getAttribute("data-type-letter");
    if (ch) appendTypedLetter(ch, true);
  });
});

document.getElementById("btn-auto-type-abcde")?.addEventListener("click", () => {
  runAutoTypeSequence(["A", "B", "C", "D", "E"], 450);
});

document.getElementById("btn-clear-typed-abcde")?.addEventListener("click", () => {
  if (autoTypeInterval) {
    clearInterval(autoTypeInterval);
    autoTypeInterval = null;
  }
  const out = document.getElementById("live-letter-output");
  if (out) out.value = "";
});

