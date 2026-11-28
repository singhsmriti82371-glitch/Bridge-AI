const announce = (msg) => {
  document.getElementById("sr-announcer").textContent = msg;
};

const speak = (text) => {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(utter);
  }
};

// --- Tab Switching ---
const switchTab = (tabName) => {
  document.querySelectorAll(".tab-section").forEach((el) => el.classList.add("hidden"));
  document.getElementById(`tab-${tabName}`).classList.remove("hidden");
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.remove("bg-rose-600", "text-white");
    btn.classList.add("bg-slate-800");
  });
  const activeBtn = document.querySelector(`.nav-btn[data-tab="${tabName}"]`);
  if (activeBtn) {
    activeBtn.classList.remove("bg-slate-800");
    activeBtn.classList.add("bg-rose-600", "text-white");
  }
  announce(`Switched to ${tabName} section`);
};

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

// --- Accessibility Controls ---
let fontScale = 100;
document.getElementById("btn-contrast").addEventListener("click", () => {
  document.body.classList.toggle("high-contrast");
  announce("Toggled high contrast mode");
});
document.getElementById("btn-font-inc").addEventListener("click", () => {
  fontScale = Math.min(140, fontScale + 10);
  document.documentElement.style.fontSize = `${fontScale}%`;
});
document.getElementById("btn-font-reset").addEventListener("click", () => {
  fontScale = 100;
  document.documentElement.style.fontSize = "100%";
});
document.getElementById("btn-read-page").addEventListener("click", () => {
  const visibleSection = document.querySelector(".tab-section:not(.hidden)");
  speak(visibleSection.innerText);
});

// --- Voice Navigation ---
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  const recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.lang = "en-IN";
  let listening = false;

  const voiceBtn = document.getElementById("btn-voice-nav");
  voiceBtn.addEventListener("click", () => {
    listening = !listening;
    if (listening) {
      recognition.start();
      voiceBtn.textContent = "Voice Command: ON";
      voiceBtn.setAttribute("aria-pressed", "true");
      speak("Voice navigation enabled. Say Send SOS, Open Sign Translator, or Open Dashboard.");
    } else {
      recognition.stop();
      voiceBtn.textContent = "Voice Command: OFF";
      voiceBtn.setAttribute("aria-pressed", "false");
    }
  });

  recognition.onresult = (event) => {
    const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase();
    announce(`Heard: ${transcript}`);
    if (transcript.includes("sos") || transcript.includes("emergency") || transcript.includes("help")) {
      switchTab("sos");
      document.getElementById("btn-trigger-sos").click();
    } else if (transcript.includes("sign")) {
      switchTab("sign");
    } else if (transcript.includes("assistant")) {
      switchTab("assistant");
    } else if (transcript.includes("dashboard")) {
      switchTab("dashboard");
    } else if (transcript.includes("nearby") || transcript.includes("hospital")) {
      switchTab("nearby");
    }
  };
}

// --- Contacts & Smart SOS ---
async function loadContacts() {
  const res = await fetch("/api/contacts");
  const contacts = await res.json();
  const list = document.getElementById("contact-list");
  list.innerHTML = contacts
    .map(
      (c) => `<li class="flex justify-between items-center p-2.5 rounded bg-slate-800">
        <span><strong>${c.name}</strong> (${c.phone})</span>
        <button onclick="removeContact('${c.id}')" class="text-rose-400 hover:underline text-xs">Remove</button>
      </li>`
    )
    .join("");
}

window.removeContact = async (id) => {
  await fetch(`/api/contacts/${id}`, { method: "DELETE" });
  loadContacts();
};

document.getElementById("contact-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  await fetch("/api/contacts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: document.getElementById("c-name").value,
      phone: document.getElementById("c-phone").value,
      relation: "Emergency Contact",
    }),
  });
  e.target.reset();
  loadContacts();
});

document.getElementById("btn-trigger-sos").addEventListener("click", () => {
  const sendSOS = async (lat, lon) => {
    const res = await fetch("/api/sos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_name: document.getElementById("sos-name").value,
        category: document.getElementById("sos-category").value,
        latitude: lat,
        longitude: lon,
        message: document.getElementById("sos-msg").value || "Urgent SOS requested",
      }),
    });
    const data = await res.json();
    const card = document.getElementById("sos-status-card");
    card.classList.remove("hidden");
    document.getElementById("sos-status-details").textContent =
      `Alert ${data.alert.id} sent to ${data.notified_contacts.length} contacts at ${data.alert.timestamp}.`;
    const mapLink = document.getElementById("sos-map-link");
    if (lat && lon) {
      mapLink.href = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`;
      mapLink.classList.remove("hidden");
    }
    speak("Emergency SOS alert sent to your registered contacts.");
    announce("Emergency SOS alert sent.");
    loadAlerts();
  };

  if ("geolocation" in navigator) {
    navigator.geolocation.getCurrentPosition(
      (pos) => sendSOS(pos.coords.latitude, pos.coords.longitude),
      () => sendSOS(21.1938, 81.3509) // Fallback coordinates if permission denied
    );
  } else {
    sendSOS(null, null);
  }
});

// --- Sign Language Translator (MediaPipe Hands Landmark Heuristic + Fallbacks) ---
document.querySelectorAll(".quick-sign").forEach((btn) => {
  btn.addEventListener("click", () => {
    const phrase = btn.dataset.phrase;
    document.getElementById("sign-output").textContent = phrase;
    speak(phrase);
  });
});

document.getElementById("btn-speak-sign").addEventListener("click", () => {
  speak(document.getElementById("sign-output").textContent);
});

document.getElementById("btn-show-reply").addEventListener("click", () => {
  const reply = document.getElementById("bystander-reply").value;
  if (reply) {
    document.getElementById("sign-output").textContent = `REPLY: ${reply}`;
  }
});

document.getElementById("btn-start-cam").addEventListener("click", () => {
  const videoEl = document.getElementById("webcam");
  document.getElementById("cam-placeholder").classList.add("hidden");
  if (window.Hands && window.Camera) {
    const hands = new Hands({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
    });
    hands.setOptions({ maxNumHands: 1, modelComplexity: 1, minDetectionConfidence: 0.7 });
    hands.onResults((results) => {
      if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const lm = results.multiHandLandmarks[0];
        // Simple finger extension check (Index tip 8 vs PIP 6, Middle tip 12 vs PIP 10)
        const indexOpen = lm[8].y < lm[6].y;
        const middleOpen = lm[12].y < lm[10].y;
        const ringOpen = lm[16].y < lm[14].y;
        let detected = "GESTURE DETECTED";
        if (indexOpen && middleOpen && ringOpen) detected = "I NEED HELP IMMEDIATELY";
        else if (!indexOpen && !middleOpen && !ringOpen) detected = "I NEED A DOCTOR / MEDICAL AID";
        else if (indexOpen && middleOpen && !ringOpen) detected = "PLEASE CALL MY FAMILY";
        else if (indexOpen && !middleOpen) detected = "I AM IN PAIN";
        document.getElementById("sign-output").textContent = detected;
      }
    });
    const camera = new Camera(videoEl, {
      onFrame: async () => { await hands.send({ image: videoEl }); },
      width: 640,
      height: 360,
    });
    camera.start();
  }
});

// --- AI Assistant ---
document.getElementById("btn-ai-ask").addEventListener("click", async () => {
  const text = document.getElementById("ai-input").value;
  if (!text) return;
  const res = await fetch("/api/assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  const data = await res.json();
  document.getElementById("ai-response-box").classList.remove("hidden");
  document.getElementById("ai-badge").textContent = `${data.category} • ${data.urgency}`;
  document.getElementById("ai-helpline").textContent = data.emergency_number;
  document.getElementById("ai-advice").textContent = data.advice;
  document.getElementById("ai-disclaimer").textContent = data.disclaimer;
  speak(data.advice);
});

// --- Nearby Help Finder ---
document.getElementById("btn-locate-nearby").addEventListener("click", () => {
  navigator.geolocation.getCurrentPosition((pos) => {
    const { latitude: lat, longitude: lon } = pos.coords;
    document.getElementById("osm-frame").src =
      `https://www.openstreetmap.org/export/embed.html?bbox=${lon - 0.02}%2C${lat - 0.02}%2C${lon + 0.02}%2C${lat + 0.02}&layer=mapnik&marker=${lat}%2C${lon}`;
    document.getElementById("nearby-links").innerHTML = `
      <a target="_blank" href="https://www.openstreetmap.org/search?query=hospital+near+${lat},${lon}" class="p-3 rounded bg-slate-800 hover:bg-slate-700 font-semibold text-teal-400">Nearby Hospitals</a>
      <a target="_blank" href="https://www.openstreetmap.org/search?query=police+near+${lat},${lon}" class="p-3 rounded bg-slate-800 hover:bg-slate-700 font-semibold text-teal-400">Nearby Police Stations</a>
      <a target="_blank" href="https://www.openstreetmap.org/search?query=pharmacy+near+${lat},${lon}" class="p-3 rounded bg-slate-800 hover:bg-slate-700 font-semibold text-teal-400">Nearby Pharmacies</a>
    `;
  });
});

// --- Admin Dashboard & WebSockets ---
async function loadAlerts() {
  const res = await fetch("/api/alerts");
  const alerts = await res.json();
  const tbody = document.getElementById("alerts-table-body");
  tbody.innerHTML = alerts
    .map(
      (a) => `<tr>
        <td class="py-3 px-3 font-bold">${a.id}</td>
        <td class="py-3 px-3">${a.user_name}</td>
        <td class="py-3 px-3">${a.category}</td>
        <td class="py-3 px-3">${a.latitude ? `${a.latitude.toFixed(4)}, ${a.longitude.toFixed(4)}` : "N/A"}</td>
        <td class="py-3 px-3"><span class="px-2 py-0.5 rounded text-xs font-bold ${a.status === "Active" ? "bg-rose-600" : "bg-emerald-700"}">${a.status}</span></td>
        <td class="py-3 px-3">
          <button onclick="resolveAlert('${a.id}')" class="px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600 text-xs">Mark Resolved</button>
        </td>
      </tr>`
    )
    .join("");
}

window.resolveAlert = async (id) => {
  await fetch(`/api/alerts/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "Resolved" }),
  });
  loadAlerts();
};

const wsProto = window.location.protocol === "https:" ? "wss" : "ws";
const ws = new WebSocket(`${wsProto}://${window.location.host}/ws/dashboard`);
ws.onmessage = () => loadAlerts();

// Initial Load
loadContacts();
loadAlerts();
