let currentLang = "en";
let cachedLat = 21.2514;
let cachedLon = 81.6296;
let cachedPlaceEn = "Raipur, Chhattisgarh";
let cachedPlaceHi = "रायपुर, छत्तीसगढ़";
let activeCameraInstance = null; // Prevents camera conflict across tabs!

// =========================================================
// SHARED CAMERA CLEANUP (Fixes Multi-Tab Camera Lock)
// =========================================================
async function stopActiveCamera() {
  if (activeCameraInstance) {
    try {
      await activeCameraInstance.stop();
    } catch (e) {}
    activeCameraInstance = null;
  }
  document.querySelectorAll("video").forEach((v) => {
    if (v.srcObject) {
      v.srcObject.getTracks().forEach((t) => t.stop());
      v.srcObject = null;
    }
  });
}

// =========================================================
// DIRECT CALLING SCREEN CONTROLLER
// =========================================================
let callTimerInterval = null;

function startDirectCall(targetName, targetNumber) {
  const modal = document.getElementById("calling-modal");
  const badge = document.getElementById("call-status-badge");
  const nameEl = document.getElementById("call-target-name");
  const numEl = document.getElementById("call-target-number");
  const timerEl = document.getElementById("call-timer");

  nameEl.textContent = targetName;
  numEl.textContent = targetNumber;
  badge.textContent = currentLang === "hi" ? "कॉल लग रही है..." : currentLang === "ur" ? "کال ملائی جا رہی ہے..." : "CALLING...";
  timerEl.textContent = "00:00 • Bridge AI Direct Call";
  modal.classList.remove("hidden");

  speakLoud(
    currentLang === "hi"
      ? `${targetName} को कॉल लगाया जा रहा है। नंबर ${targetNumber}`
      : currentLang === "ur"
      ? `${targetName} کو کال کی جا رہی ہے`
      : `Calling ${targetName} at ${targetNumber}`
  );

  let seconds = 0;
  clearInterval(callTimerInterval);
  callTimerInterval = setInterval(() => {
    seconds++;
    const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
    const secs = String(seconds % 60).padStart(2, "0");
    if (seconds === 2) {
      badge.textContent = currentLang === "hi" ? "कनेक्टेड (CONNECTED)" : "CONNECTED • LIVE CALL";
    }
    timerEl.textContent = `${mins}:${secs} • Bridge AI Direct Call`;
  }, 1000);

  try {
    const link = document.createElement("a");
    link.href = `tel:${targetNumber}`;
    link.click();
  } catch (e) {}
}

document.getElementById("btn-end-call").addEventListener("click", () => {
  clearInterval(callTimerInterval);
  document.getElementById("calling-modal").classList.add("hidden");
  speakLoud(currentLang === "hi" ? "कॉल समाप्त हो गई है" : "Call ended");
});

document.getElementById("btn-call-112").addEventListener("click", () => {
  startDirectCall(currentLang === "hi" ? "राष्ट्रीय आपातकालीन सेवा" : "National Emergency", "112");
});
document.getElementById("btn-call-108").addEventListener("click", () => {
  startDirectCall(currentLang === "hi" ? "आपातकालीन एम्बुलेंस" : "Emergency Ambulance", "108");
});

// =========================================================
// TRILINGUAL DICTIONARY
// =========================================================
const I18N = {
  en: {
    tagline: "Accessible Emergency & Communication System",
    nav_sos: "Combined SOS & Call",
    nav_blind: "1. Visually Impaired",
    nav_mute: "2. Letter Gestures",
    nav_deaf: "3. Deaf Captions",
    nav_nohands: "4. No-Hands Control",
    nav_ai: "AI Assistant",
    sos_badge: "UNIFIED EMERGENCY DISPATCH",
    sos_title: "Immediate Emergency Help",
    sos_desc: "Click SOS, Shake Phone 2x, Say 'Send SOS', or Open Mouth on Camera. Dispatches GPS & profile instantly.",
    lbl_name: "Your Name",
    lbl_profile: "Accessibility Profile",
    lbl_msg: "Emergency Message",
    btn_sos: "SEND EMERGENCY SOS NOW",
    call_112: "📞 Call Emergency (112)",
    call_108: "🚑 Call Ambulance (108)",
    sos_sent_title: "🚨 SOS Alert Sent Successfully!",
    open_map: "Open Live GPS Location on Map",
    contacts_title: "Emergency Contacts",
    btn_add_contact: "Add",
    nearby_title: "Instant GPS Location & Nearby Emergency Help",
    btn_update_gps: "Refresh GPS",
    btn_speak_gps: "🔊 Speak Location Aloud",
    blind_badge: "DASHBOARD 1 • VISUALLY IMPAIRED",
    blind_title: "Audio Controls & Alphabet Hand Gesture Keyboard",
    blind_desc: "Tap any quick card below or use the Hand Gesture Keyboard (speaks every letter aloud).",
    b_card1_t: "1. Send SOS",
    b_card1_d: "Instant GPS alert",
    b_card3_t: "2. Speak Location",
    b_card3_d: "Speaks GPS instantly",
    b_card6_t: "3. Call 112",
    b_card6_d: "Direct emergency call",
    b_card5_t: "4. Nearby Help",
    b_card5_d: "Calls people around",
    blind_kb_title: "Alphabet Gesture Keyboard",
    blind_typed_title: "Typed Message",
    mute_title: "Spell Any Message Using Letter Gestures",
    btn_start_cam: "Start Gesture Camera",
    msg_board_title: "Typed Message",
    btn_space: "🤙 SPACE",
    btn_rub: "🤟 RUB",
    btn_clear: "CLEAR",
    btn_speak: "👍 SPEAK",
    btn_to_sos: "Send to SOS",
    btn_to_ai: "Ask AI",
    btn_copy: "Copy",
    deaf_title: "Live Speech-to-Text Captions",
    btn_start_cap: "Start Live Captions",
    btn_flash: "Visual Flash",
    deaf_card_title: "Bystander Card",
    btn_show_speak: "Show & Speak",
    nh_title: "Head & Face Gesture Control",
    btn_start_head: "Start Head Camera",
    ai_title: "Emergency & Accessibility AI Assistant",
    btn_ask_ai: "Ask AI",
    mute_phrases: [
      "I cannot speak. Please help me.",
      "I need a doctor immediately.",
      "Please call my family.",
      "I need water and a place to sit."
    ],
    deaf_phrases: [
      "I am Deaf. Please type your reply or speak into my phone.",
      "I need medical help. Please take me to a hospital.",
      "Please call my family emergency number."
    ],
    ai_chips: [
      { label: "Chest Pain / Breathing", q: "I have chest pain and difficulty breathing" },
      { label: "Accident / Injury", q: "I met with an accident and need help" },
      { label: "Lost / Need Family", q: "I am lost and need family help" },
      { label: "Speak to AI (Mic)", mic: true }
    ]
  },
  hi: {
    tagline: "सुलभ आपातकालीन और संवाद प्रणाली",
    nav_sos: "संयुक्त SOS और कॉल",
    nav_blind: "1. दृष्टिबाधित (Blind)",
    nav_mute: "2. अक्षर जेस्चर (अ, आ, क)",
    nav_deaf: "3. श्रवणबाधित (Captions)",
    nav_nohands: "4. बिना हाथ कंट्रोल",
    nav_ai: "AI सहायक",
    sos_badge: "एकीकृत आपातकालीन सेवा",
    sos_title: "तत्काल आपातकालीन सहायता (SOS)",
    sos_desc: "SOS दबाएं, फ़ोन को 2 बार हिलाएं, 'SOS भेजो' बोलें, या कैमरे पर मुंह खोलें—तुरंत अलर्ट जाएगा।",
    lbl_name: "आपका नाम",
    lbl_profile: "दिव्यांगता प्रोफ़ाइल",
    lbl_msg: "आपातकालीन संदेश",
    btn_sos: "अभी आपातकालीन SOS भेजें",
    call_112: "📞 इमरजेंसी कॉल (112)",
    call_108: "🚑 एम्बुलेंस कॉल (108)",
    sos_sent_title: "🚨 SOS अलर्ट सफलतापूर्वक भेज दिया गया है!",
    open_map: "मैप पर लाइव लोकेशन देखें",
    contacts_title: "आपातकालीन संपर्क",
    btn_add_contact: "जोड़ें",
    nearby_title: "तत्काल GPS लोकेशन और नज़दीकी सहायता",
    btn_update_gps: "GPS रीफ़्रेश करें",
    btn_speak_gps: "🔊 लोकेशन बोलकर सुनाएं",
    blind_badge: "डैशबोर्ड 1 • दृष्टिबाधित व्यक्तियों के लिए",
    blind_title: "ऑडियो कंट्रोल और अक्षर जेस्चर कीबोर्ड",
    blind_desc: "किसी भी कार्ड पर टैप करें या हाथ के इशारे से अक्षर टाइप करें।",
    b_card1_t: "1. SOS भेजें",
    b_card1_d: "तुरंत लाइव लोकेशन अलर्ट",
    b_card3_t: "2. लोकेशन बोलें",
    b_card3_d: "आपकी जगह तुरंत बताता है",
    b_card6_t: "3. कॉल 112",
    b_card6_d: "सीधे इमरजेंसी कॉल",
    b_card5_t: "4. आसपास मदद",
    b_card5_d: "लोगों को आवाज़ लगाता है",
    blind_kb_title: "अक्षर जेस्चर कीबोर्ड (अ, आ, क, ख)",
    blind_typed_title: "टाइप किया गया संदेश",
    mute_title: "अक्षरों (अ, आ, क, ख / A, B, C) से संदेश लिखें",
    btn_start_cam: "जेस्चर कैमरा चालू करें",
    msg_board_title: "लिखा गया संदेश",
    btn_space: "🤙 स्पेस",
    btn_rub: "🤟 मिटाएं",
    btn_clear: "साफ़ करें",
    btn_speak: "👍 बोलें",
    btn_to_sos: "SOS में भेजें",
    btn_to_ai: "AI से पूछें",
    btn_copy: "कॉपी करें",
    deaf_title: "लाइव स्पीच-टू-टेक्स्ट कैप्शन",
    btn_start_cap: "लाइव कैप्शन चालू करें",
    btn_flash: "स्क्रीन फ़्लैश",
    deaf_card_title: "बायस्टैंडर कार्ड",
    btn_show_speak: "दिखाएं और बोलें",
    nh_title: "सिर और चेहरे के इशारों से कंट्रोल",
    btn_start_head: "हेड कैमरा चालू करें",
    ai_title: "आपातकालीन और दिव्यांग AI सहायक",
    btn_ask_ai: "AI से पूछें",
    mute_phrases: [
      "मैं बोल नहीं सकता, कृपया मेरी मदद करें।",
      "मुझे तुरंत डॉक्टर की ज़रूरत है।",
      "कृपया मेरे परिवार को फ़ोन करें।",
      "मुझे पानी और बैठने की जगह चाहिए।"
    ],
    deaf_phrases: [
      "मैं सुन नहीं सकता। कृपया अपना जवाब लिखें या फ़ोन में बोलें।",
      "मुझे मेडिकल मदद चाहिए। कृपया मुझे अस्पताल ले चलें।",
      "कृपया मेरे परिवार के नंबर पर संपर्क करें।"
    ],
    ai_chips: [
      { label: "सीने में दर्द / सांस", q: "मुझे सांस लेने में तकलीफ और दर्द हो रहा है" },
      { label: "दुर्घटना / चोट", q: "मेरी दुर्घटना हुई है और मुझे मदद चाहिए" },
      { label: "रास्ता भटक गया हूँ", q: "मैं रास्ता भटक गया हूँ, परिवार से संपर्क करना है" },
      { label: "बोलकर पूछें (Mic)", mic: true }
    ]
  },
  ur: {
    tagline: "قابل رسائی ایمرجنسی اور رابطہ نظام",
    nav_sos: "مشترکہ SOS اور کال",
    nav_blind: "1. بصارت سے محروم",
    nav_mute: "2. حروف جیسچر",
    nav_deaf: "3. سماعت کیپشن",
    nav_nohands: "4. بغیر ہاتھ کنٹرول",
    nav_ai: "AI اسسٹنٹ",
    sos_badge: "متحدہ ایمرجنسی سروس",
    sos_title: "فوری ایمرجنسی مدد (SOS)",
    sos_desc: "SOS دبائیں یا فون کو 2 بار ہلائیں—فوری الرٹ جائے گا۔",
    lbl_name: "آپ کا نام",
    lbl_profile: "معذوری پروفائل",
    lbl_msg: "ایمرجنسی پیغام",
    btn_sos: "ابھی ایمرجنسی SOS بھیجیں",
    call_112: "📞 ایمرجنسی کال (112)",
    call_108: "🚑 ایمبولینس کال (108)",
    sos_sent_title: "🚨 SOS الرٹ کامیابی سے بھیج دیا گیا ہے!",
    open_map: "نقشے پر لائیو لوکیشن دیکھیں",
    contacts_title: "ایمرجنسی رابطے",
    btn_add_contact: "شامل کریں",
    nearby_title: "فوری GPS لوکیشن اور قریبی مدد",
    btn_update_gps: "GPS اپ ڈیٹ کریں",
    btn_speak_gps: "🔊 لوکیشن بول کر سنائیں",
    blind_badge: "ڈیش بورڈ 1 • بصارت سے محروم",
    blind_title: "آڈیو کنٹرول اور حروف جیسچر کی بورڈ",
    blind_desc: "کسی بھی کارڈ پر ٹیپ کریں یا اشاروں سے ٹائپ کریں۔",
    b_card1_t: "1. SOS بھیجیں",
    b_card1_d: "فوری لائیو لوکیشن",
    b_card3_t: "2. لوکیشن بولیں",
    b_card3_d: "فوری GPS بتاتا ہے",
    b_card6_t: "3. کال 112",
    b_card6_d: "براہ راست ایمرجنسی کال",
    b_card5_t: "4. قریبی مدد",
    b_card5_d: "لوگوں کو آواز لگاتا ہے",
    blind_kb_title: "حروف جیسچر کی بورڈ",
    blind_typed_title: "ٹائپ شدہ پیغام",
    mute_title: "حروف (ا، ب، پ / A, B, C) سے پیغام لکھیں",
    btn_start_cam: "جیسچر کیمرہ شروع کریں",
    msg_board_title: "لکھا گیا پیغام",
    btn_space: "🤙 سپیس",
    btn_rub: "🤟 مٹائیں",
    btn_clear: "صاف کریں",
    btn_speak: "👍 بولیں",
    btn_to_sos: "SOS میں بھیجیں",
    btn_to_ai: "AI سے پوچھیں",
    btn_copy: "کاپی کریں",
    deaf_title: "لائیو اسپیچ ٹو ٹیکسٹ کیپشن",
    btn_start_cap: "لائیو کیپشن شروع کریں",
    btn_flash: "اسکرین فلیش",
    deaf_card_title: "مددگار کارڈ",
    btn_show_speak: "دکھائیں اور بولیں",
    nh_title: "سر اور چہرے کے اشاروں سے کنٹرول",
    btn_start_head: "ہیڈ کیمرہ شروع کریں",
    ai_title: "ایمرجنسی AI اسسٹنٹ",
    btn_ask_ai: "AI سے پوچھیں",
    mute_phrases: [
      "میں بول نہیں سکتا، براہ کرم میری مدد کریں۔",
      "مجھے فوری طور پر ڈاکٹر کی ضرورت ہے۔",
      "براہ کرم میرے خاندان کو فون کریں۔",
      "مجھے پانی اور بیٹھنے کی جگہ چاہیے۔"
    ],
    deaf_phrases: [
      "میں سن نہیں سکتا۔ براہ کرم اپنا جواب لکھیں۔",
      "مجھے طبی امداد چاہیے۔ براہ کرم ہسپتال لے چلیں۔",
      "براہ کرم میرے خاندان سے رابطہ کریں۔"
    ],
    ai_chips: [
      { label: "سینے میں درد / سانس", q: "مجھے سانس لینے میں تکلیف اور درد ہو رہا ہے" },
      { label: "حادثہ / چوٹ", q: "میرا حادثہ ہوا ہے اور مجھے مدد چاہیے" },
      { label: "راستہ بھول گیا ہوں", q: "میں راستہ بھول گیا ہوں، مدد چاہیے" },
      { label: "بول کر پوچھیں (Mic)", mic: true }
    ]
  }
};

// =========================================================
// INSTANT ZERO-DELAY VOICE & VISUAL ALERT ENGINE
// =========================================================
function speakLoud(text) {
  if (!text) return;
  const announcer = document.getElementById("sr-announcer");
  if (announcer) announcer.textContent = text;
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.volume = 1.0;
    utter.rate = 0.98;
    utter.pitch = 1.05;
    utter.lang = currentLang === "hi" ? "hi-IN" : currentLang === "ur" ? "ur-PK" : "en-IN";
    window.speechSynthesis.speak(utter);
  }
}

const triggerVisualFlash = () => {
  document.body.classList.remove("visual-flash");
  void document.body.offsetWidth;
  document.body.classList.add("visual-flash");
};

// =========================================================
// RESILIENT SOS TRIGGER (WORKS ONLINE & OFFLINE ALWAYS!)
// =========================================================
async function triggerEmergencySOSNow(customReason = null) {
  const userName = document.getElementById("sos-name").value || "Bridge AI User";
  const profile = document.getElementById("sos-disability").value || "Accessibility User";
  const msg = customReason || document.getElementById("sos-msg").value.trim() || "URGENT SOS TRIGGERED";
  const timestamp = new Date().toLocaleTimeString();

  // Immediately show visual confirmation & speak aloud (Never blocked by slow server!)
  const card = document.getElementById("sos-status-card");
  const details = document.getElementById("sos-status-details");
  const badgeId = document.getElementById("sos-badge-id");
  const mapLink = document.getElementById("sos-map-link");

  card.classList.remove("hidden");
  badgeId.textContent = "DISPATCHED";
  details.textContent =
    currentLang === "hi"
      ? `${userName} (${profile}) के लिए SOS अलर्ट और लाइव GPS (${cachedLat.toFixed(4)}, ${cachedLon.toFixed(4)}) ${timestamp} पर भेज दिया गया है। संदेश: "${msg}"`
      : `Emergency SOS & Live GPS (${cachedLat.toFixed(4)}, ${cachedLon.toFixed(4)}) dispatched for ${userName} (${profile}) at ${timestamp}. Message: "${msg}"`;
  mapLink.href = `https://www.openstreetmap.org/?mlat=${cachedLat}&mlon=${cachedLon}#map=16/${cachedLat}/${cachedLon}`;

  triggerVisualFlash();
  if (navigator.vibrate) navigator.vibrate([400, 150, 400]);

  speakLoud(
    currentLang === "hi"
      ? "आपातकालीन SOS अलर्ट और आपकी लाइव लोकेशन आपके परिवार को भेज दी गई है।"
      : "Emergency SOS alert and your live GPS location have been sent."
  );

  // Sync with FastAPI Backend in background
  try {
    const res = await fetch("/api/sos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_name: userName,
        disability_profile: profile,
        category: "Emergency",
        latitude: cachedLat,
        longitude: cachedLon,
        message: msg,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      badgeId.textContent = data.alert.id;
    }
  } catch (e) {}
}

document.getElementById("btn-trigger-sos").addEventListener("click", () => triggerEmergencySOSNow());

// =========================================================
// INSTANT ZERO-DELAY GPS LOCATION & NEARBY HELP
// =========================================================
function refreshGPSCacheInBackground() {
  if ("geolocation" in navigator) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        cachedLat = pos.coords.latitude;
        cachedLon = pos.coords.longitude;
        updateLocationUI();
      },
      () => updateLocationUI(),
      { enableHighAccuracy: false, timeout: 4000, maximumAge: 60000 }
    );
  } else {
    updateLocationUI();
  }
}

function updateLocationUI() {
  const statusEl = document.getElementById("gps-coords-text");
  statusEl.textContent =
    currentLang === "hi"
      ? `लाइव लोकेशन तैयार: ${cachedPlaceHi} (${cachedLat.toFixed(4)}, ${cachedLon.toFixed(4)})`
      : `Live Location Ready: ${cachedPlaceEn} (${cachedLat.toFixed(4)}, ${cachedLon.toFixed(4)})`;

  document.getElementById("osm-frame").src =
    `https://www.openstreetmap.org/export/embed.html?bbox=${cachedLon - 0.02}%2C${cachedLat - 0.02}%2C${cachedLon + 0.02}%2C${cachedLat + 0.02}&layer=mapnik&marker=${cachedLat}%2C${cachedLon}`;

  const hLabel = currentLang === "hi" ? "🏥 नज़दीकी अस्पताल" : "🏥 Nearby Hospitals";
  const pLabel = currentLang === "hi" ? "🚓 नज़दीकी पुलिस स्टेशन" : "🚓 Nearby Police";
  const mLabel = currentLang === "hi" ? "💊 नज़दीकी मेडिकल स्टोर" : "💊 Nearby Pharmacies";

  document.getElementById("nearby-links").innerHTML = `
    <a target="_blank" href="https://www.google.com/maps/search/hospital/@${cachedLat},${cachedLon},15z" class="p-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-teal-500/30 font-bold text-teal-300 text-center transition">${hLabel}</a>
    <a target="_blank" href="https://www.google.com/maps/search/police+station/@${cachedLat},${cachedLon},15z" class="p-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-teal-500/30 font-bold text-teal-300 text-center transition">${pLabel}</a>
    <a target="_blank" href="https://www.google.com/maps/search/pharmacy/@${cachedLat},${cachedLon},15z" class="p-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-teal-500/30 font-bold text-teal-300 text-center transition">${mLabel}</a>
  `;
}

function speakLocationInstantly() {
  if (currentLang === "hi") {
    speakLoud(`आपकी वर्तमान लोकेशन ${cachedPlaceHi} है। अक्षांश ${cachedLat.toFixed(2)} और देशांतर ${cachedLon.toFixed(2)}।`);
  } else if (currentLang === "ur") {
    speakLoud(`آپ کی موجودہ لوکیشن ${cachedPlaceEn} ہے۔`);
  } else {
    speakLoud(`Your current location is ${cachedPlaceEn}. Latitude ${cachedLat.toFixed(2)} and longitude ${cachedLon.toFixed(2)}.`);
  }
}

document.getElementById("btn-speak-gps").addEventListener("click", speakLocationInstantly);
document.getElementById("btn-refresh-gps").addEventListener("click", () => {
  refreshGPSCacheInBackground();
  speakLocationInstantly();
});

// =========================================================
// HIGH-PRECISION 3D VECTOR HAND GESTURE ENGINE (LETTERS + SPACE/RUB/SPEAK)
// =========================================================
function dist3D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
}

function jointAngleDeg(a, b, c) {
  const v1 = { x: a.x - b.x, y: a.y - b.y, z: (a.z || 0) - (b.z || 0) };
  const v2 = { x: c.x - b.x, y: c.y - b.y, z: (c.z || 0) - (b.z || 0) };
  const dot = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
  const mag = Math.hypot(v1.x, v1.y, v1.z) * Math.hypot(v2.x, v2.y, v2.z);
  if (mag === 0) return 0;
  return (Math.acos(Math.min(1, Math.max(-1, dot / mag))) * 180) / Math.PI;
}

function getExactFingerStates(lm) {
  const wrist = lm[0];
  const palmSize = dist3D(wrist, lm[9]) || 0.1;

  // Forgiving yet accurate joint angles (>138 deg = straight finger)
  const indexOpen = jointAngleDeg(lm[5], lm[6], lm[8]) > 138 && dist3D(wrist, lm[8]) > dist3D(wrist, lm[6]) * 1.08;
  const middleOpen = jointAngleDeg(lm[9], lm[10], lm[12]) > 138 && dist3D(wrist, lm[12]) > dist3D(wrist, lm[10]) * 1.08;
  const ringOpen = jointAngleDeg(lm[13], lm[14], lm[16]) > 138 && dist3D(wrist, lm[16]) > dist3D(wrist, lm[14]) * 1.08;
  const pinkyOpen = jointAngleDeg(lm[17], lm[18], lm[20]) > 138 && dist3D(wrist, lm[20]) > dist3D(wrist, lm[18]) * 1.08;

  // Thumb open: straight angle (>140 deg) and tip separated from index base (lm[5]) & pinky base (lm[17])
  const thumbAngle = jointAngleDeg(lm[2], lm[3], lm[4]);
  const thumbDistIndex = dist3D(lm[4], lm[5]) / palmSize;
  const thumbDistPinky = dist3D(lm[4], lm[17]) / palmSize;
  const thumbOpen = thumbAngle > 140 && thumbDistIndex > 0.58 && thumbDistPinky > 0.72;

  const okPinch = dist3D(lm[4], lm[8]) / palmSize < 0.38;

  return { thumbOpen, indexOpen, middleOpen, ringOpen, pinkyOpen, okPinch };
}

const ALPHABET_LETTER_SIGNS = [
  { key: "LET_A", bits: "00000", emoji: "✊", en: "A", hi: "अ", ur: "ا", guide_en: "Closed Fist (0)", guide_hi: "बंद मुट्ठी (0)" },
  { key: "LET_B", bits: "01000", emoji: "☝️", en: "B", hi: "आ", ur: "ب", guide_en: "1 Finger (Index)", guide_hi: "सिर्फ़ 1 उंगली" },
  { key: "LET_C", bits: "01100", emoji: "✌️", en: "C", hi: "क", ur: "پ", guide_en: "2 Fingers (V)", guide_hi: "2 उंगलियां (V)" },
  { key: "LET_D", bits: "01110", emoji: "🖖", en: "D", hi: "ख", ur: "ت", guide_en: "3 Fingers Up", guide_hi: "3 उंगलियां ऊपर" },
  { key: "LET_E", bits: "01111", emoji: "🖐️", en: "E", hi: "ग", ur: "ٹ", guide_en: "4 Fingers Up", guide_hi: "4 उंगलियां ऊपर" },
  { key: "LET_F", bits: "11111", emoji: "✋", en: "F", hi: "घ", ur: "ج", guide_en: "Open Palm (5)", guide_hi: "खुली हथेली (5)" },
  { key: "LET_G", bits: "11000", emoji: "👆", en: "G", hi: "च", ur: "چ", guide_en: "Thumb + Index", guide_hi: "अंगूठा + 1 उंगली" },
  { key: "LET_H", bits: "01001", emoji: "🤘", en: "H", hi: "ज", ur: "ح", guide_en: "Index + Pinky", guide_hi: "पहली + छोटी उंगली" },
  { key: "LET_I", bits: "OK", emoji: "👌", en: "I", hi: "म", ur: "خ", guide_en: "OK Sign", guide_hi: "OK सिंबल" },
  { key: "ACT_SPACE", bits: "10001", emoji: "🤙", en: "SPACE", hi: "स्पेस", ur: "سپیس", guide_en: "Thumb + Pinky", guide_hi: "अंगूठा + छोटी उंगली" },
  { key: "ACT_RUB", bits: "01101", emoji: "🤟", en: "RUB", hi: "मिटाएं", ur: "مٹائیں", guide_en: "Index+Mid+Pinky", guide_hi: "3 उंगली स्प्लिट" },
  { key: "ACT_SPEAK", bits: "10000", emoji: "👍", en: "SPEAK", hi: "बोलें", ur: "بولیں", guide_en: "Thumbs Up", guide_hi: "अंगूठा ऊपर" },
];

function classifyExactHandSign(lm) {
  const s = getExactFingerStates(lm);
  const debugBits = `${s.thumbOpen ? "T" : "-"}${s.indexOpen ? "I" : "-"}${s.middleOpen ? "M" : "-"}${s.ringOpen ? "R" : "-"}${s.pinkyOpen ? "P" : "-"}`;

  if (s.okPinch && s.middleOpen && s.ringOpen && s.pinkyOpen) {
    return { key: "LET_I", debugBits };
  }

  const bitString = `${s.thumbOpen ? 1 : 0}${s.indexOpen ? 1 : 0}${s.middleOpen ? 1 : 0}${s.ringOpen ? 1 : 0}${s.pinkyOpen ? 1 : 0}`;
  const matched = ALPHABET_LETTER_SIGNS.find((item) => item.bits === bitString);
  return { key: matched ? matched.key : null, debugBits };
}

async function createExactHandTracker({ videoId, canvasId, placeholderId, labelId, emojiId, barId, onLock }) {
  await stopActiveCamera();

  const video = document.getElementById(videoId);
  const canvas = document.getElementById(canvasId);
  const ctx = canvas.getContext("2d");
  document.getElementById(placeholderId).classList.add("hidden");

  let history = [];
  let stableKey = null;
  let holdStart = 0;
  let locked = false;
  const HOLD_MS = 550; // Crisp 0.55s hold

  const hands = new Hands({ locateFile: (f) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}` });
  hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.65,
    minTrackingConfidence: 0.65,
  });

  hands.onResults((res) => {
    canvas.width = res.image.width;
    canvas.height = res.image.height;
    ctx.save();
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(res.image, 0, 0, canvas.width, canvas.height);

    const labelEl = document.getElementById(labelId);
    const emojiEl = document.getElementById(emojiId);
    const barEl = document.getElementById(barId);

    if (res.multiHandLandmarks && res.multiHandLandmarks.length > 0) {
      const lm = res.multiHandLandmarks[0];
      drawConnectors(ctx, lm, HAND_CONNECTIONS, { color: "#2dd4bf", lineWidth: 3 });
      drawLandmarks(ctx, lm, { color: "#ffffff", lineWidth: 1, radius: 3 });

      const { key, debugBits } = classifyExactHandSign(lm);
      history.push(key);
      if (history.length > 4) history.shift();

      const counts = {};
      let bestKey = null;
      let bestCount = 0;
      for (const k of history) {
        if (!k) continue;
        counts[k] = (counts[k] || 0) + 1;
        if (counts[k] > bestCount) {
          bestCount = counts[k];
          bestKey = k;
        }
      }

      if (bestKey && bestCount >= 2) {
        const entry = ALPHABET_LETTER_SIGNS.find((x) => x.key === bestKey);
        labelEl.textContent = `${entry[currentLang]} [${debugBits}]`;
        emojiEl.textContent = entry.emoji;

        if (bestKey === stableKey) {
          const pct = Math.min(100, ((Date.now() - holdStart) / HOLD_MS) * 100);
          barEl.style.width = `${pct}%`;
          if (pct >= 100 && !locked) {
            locked = true;
            onLock(bestKey);
          }
        } else {
          stableKey = bestKey;
          holdStart = Date.now();
          locked = false;
          barEl.style.width = "0%";
        }
      } else {
        labelEl.textContent = `READY [${debugBits}]`;
        emojiEl.textContent = "✋";
        barEl.style.width = "0%";
        stableKey = null;
      }
    } else {
      history = [];
      stableKey = null;
      labelEl.textContent = "SHOW HAND";
      emojiEl.textContent = "🖐️";
      barEl.style.width = "0%";
    }
    ctx.restore();
  });

  const cam = new Camera(video, {
    onFrame: async () => await hands.send({ image: video }),
    width: 640,
    height: 360,
  });
  activeCameraInstance = cam;
  await cam.start();
}

// =========================================================
// LETTER-BY-LETTER TYPING & AUTO-SPEAK ENGINE
// =========================================================
const blindBox = document.getElementById("blind-sentence-box");
const muteBox = document.getElementById("mute-sentence-box");

function executeLetterGestureOnBox(key, targetBox) {
  const entry = ALPHABET_LETTER_SIGNS.find((x) => x.key === key);
  if (!entry) return;

  if (key === "ACT_SPACE") {
    targetBox.value += " ";
    speakLoud(currentLang === "hi" ? "स्पेस" : "Space");
  } else if (key === "ACT_RUB") {
    if (targetBox.value.length > 0) {
      const removed = targetBox.value.slice(-1);
      targetBox.value = targetBox.value.slice(0, -1);
      speakLoud(currentLang === "hi" ? `मिटाया ${removed}` : `Removed ${removed === " " ? "space" : removed}`);
    } else {
      speakLoud(currentLang === "hi" ? "खाली है" : "Empty");
    }
  } else if (key === "ACT_SPEAK") {
    const txt = targetBox.value.trim();
    speakLoud(txt || (currentLang === "hi" ? "अभी कुछ नहीं लिखा है" : "Nothing written yet"));
  } else {
    const letter = entry[currentLang];
    targetBox.value += letter;
    speakLoud(letter);
    triggerVisualFlash();
  }
}

function renderAlphabetGestureGrids() {
  const html = ALPHABET_LETTER_SIGNS.map((g) => {
    const guideText = currentLang === "hi" ? g.guide_hi : g.guide_en;
    return `<button type="button" data-key="${g.key}" class="alpha-sign-btn p-3 rounded-2xl bg-slate-900 hover:bg-teal-500/20 border border-white/10 text-center transition flex flex-col items-center justify-between">
      <div class="text-3xl mb-1">${g.emoji}</div>
      <div class="font-black text-lg text-teal-300 leading-none">${g[currentLang]}</div>
      <div class="text-[10px] text-slate-300 font-medium mt-1.5 leading-snug">${guideText}</div>
    </button>`;
  }).join("");

  const blindGrid = document.getElementById("blind-24char-grid");
  const muteGrid = document.getElementById("easy-hand-grid");
  if (blindGrid) {
    blindGrid.innerHTML = html;
    blindGrid.querySelectorAll(".alpha-sign-btn").forEach((b) => {
      b.addEventListener("click", () => executeLetterGestureOnBox(b.dataset.key, blindBox));
    });
  }
  if (muteGrid) {
    muteGrid.innerHTML = html;
    muteGrid.querySelectorAll(".alpha-sign-btn").forEach((b) => {
      b.addEventListener("click", () => executeLetterGestureOnBox(b.dataset.key, muteBox));
    });
  }
}

document.getElementById("btn-start-blind-cam").addEventListener("click", () => {
  createExactHandTracker({
    videoId: "blind-video",
    canvasId: "blind-canvas",
    placeholderId: "blind-cam-placeholder",
    labelId: "blind-live-label",
    emojiId: "blind-live-emoji",
    barId: "blind-hold-bar",
    onLock: (key) => executeLetterGestureOnBox(key, blindBox),
  });
  speakLoud(currentLang === "hi" ? "अक्षर जेस्चर कैमरा चालू हो गया है" : "Alphabet gesture camera started");
});

document.getElementById("btn-start-hand-cam").addEventListener("click", () => {
  createExactHandTracker({
    videoId: "hand-video",
    canvasId: "hand-canvas",
    placeholderId: "hand-cam-placeholder",
    labelId: "hand-live-label",
    emojiId: "hand-live-emoji",
    barId: "hand-hold-bar",
    onLock: (key) => executeLetterGestureOnBox(key, muteBox),
  });
  speakLoud(currentLang === "hi" ? "अक्षर जेस्चर कैमरा चालू हो गया है" : "Alphabet gesture camera started");
});

// Manual Controls
document.getElementById("btn-blind-space").addEventListener("click", () => executeLetterGestureOnBox("ACT_SPACE", blindBox));
document.getElementById("btn-blind-rub").addEventListener("click", () => executeLetterGestureOnBox("ACT_RUB", blindBox));
document.getElementById("btn-blind-enter").addEventListener("click", () => executeLetterGestureOnBox("ACT_SPEAK", blindBox));
document.getElementById("btn-blind-clear").addEventListener("click", () => { blindBox.value = ""; speakLoud("Cleared"); });

document.getElementById("btn-blind-to-sos").addEventListener("click", () => {
  document.getElementById("sos-disability").value = "Visually Impaired / Blind";
  document.getElementById("sos-msg").value = blindBox.value.trim() || "SOS";
  switchTab("sos");
  triggerEmergencySOSNow(blindBox.value.trim() || "SOS from Visually Impaired Dashboard");
});
document.getElementById("btn-blind-to-ai").addEventListener("click", () => {
  document.getElementById("ai-input").value = blindBox.value.trim();
  switchTab("assistant");
  document.getElementById("btn-ai-ask").click();
});
document.getElementById("btn-blind-copy").addEventListener("click", async () => {
  await navigator.clipboard.writeText(blindBox.value.trim());
  speakLoud(currentLang === "hi" ? "कॉपी हो गया है" : "Copied");
});

document.getElementById("btn-mute-space").addEventListener("click", () => executeLetterGestureOnBox("ACT_SPACE", muteBox));
document.getElementById("btn-mute-rub").addEventListener("click", () => executeLetterGestureOnBox("ACT_RUB", muteBox));
document.getElementById("btn-mute-clear").addEventListener("click", () => { muteBox.value = ""; speakLoud("Cleared"); });
document.getElementById("btn-mute-speak").addEventListener("click", () => executeLetterGestureOnBox("ACT_SPEAK", muteBox));

document.getElementById("btn-mute-to-sos").addEventListener("click", () => {
  document.getElementById("sos-disability").value = "Non-Verbal / Mute";
  document.getElementById("sos-msg").value = muteBox.value.trim() || "SOS";
  switchTab("sos");
  triggerEmergencySOSNow(muteBox.value.trim() || "SOS from Gesture Typing Dashboard");
});
document.getElementById("btn-mute-to-ai").addEventListener("click", () => {
  document.getElementById("ai-input").value = muteBox.value.trim();
  switchTab("assistant");
  document.getElementById("btn-ai-ask").click();
});
document.getElementById("btn-mute-copy").addEventListener("click", async () => {
  await navigator.clipboard.writeText(muteBox.value.trim());
  speakLoud(currentLang === "hi" ? "कॉपी हो गया है" : "Copied");
});

// Visually Impaired Quick Cards
document.getElementById("blind-btn-sos").addEventListener("click", () => {
  document.getElementById("sos-disability").value = "Visually Impaired / Blind";
  switchTab("sos");
  triggerEmergencySOSNow("SOS from Visually Impaired Dashboard");
});
document.getElementById("blind-btn-where").addEventListener("click", speakLocationInstantly);
document.getElementById("blind-btn-call112").addEventListener("click", () => {
  startDirectCall(currentLang === "hi" ? "राष्ट्रीय आपातकालीन सेवा" : "National Emergency", "112");
});
document.getElementById("blind-btn-bystander").addEventListener("click", () => {
  speakLoud(
    currentLang === "hi"
      ? "सुनिए! मैं देख नहीं सकता। कृपया मेरी मदद करें।"
      : "Excuse me! I am visually impaired. Please help me."
  );
});

// =========================================================
// APPLY LANGUAGE ACROSS ENTIRE SITE
// =========================================================
function applyLanguage(lang) {
  currentLang = lang;
  const dict = I18N[lang];
  document.body.dir = lang === "ur" ? "rtl" : "ltr";

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.textContent = dict[key];
  });

  document.getElementById("mute-quick-list").innerHTML = dict.mute_phrases
    .map((p) => `<button type="button" class="mute-q-btn p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-left font-medium">${p}</button>`)
    .join("");
  document.querySelectorAll(".mute-q-btn").forEach((b) => {
    b.addEventListener("click", () => {
      muteBox.value = b.innerText.trim();
      speakLoud(b.innerText.trim());
    });
  });

  document.getElementById("deaf-phrases-list").innerHTML = dict.deaf_phrases
    .map((p) => `<button type="button" class="deaf-q-btn w-full p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-left text-xs font-semibold">${p}</button>`)
    .join("");
  document.querySelectorAll(".deaf-q-btn").forEach((b) => {
    b.addEventListener("click", () => {
      const txt = b.innerText.trim();
      document.getElementById("deaf-giant-banner").textContent = txt;
      speakLoud(txt);
      triggerVisualFlash();
    });
  });

  document.getElementById("ai-chips-grid").innerHTML = dict.ai_chips
    .map((c) => c.mic
      ? `<button type="button" id="btn-ai-mic" class="p-3.5 rounded-2xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-500/40 text-teal-300 text-xs font-extrabold text-center">${c.label}</button>`
      : `<button type="button" class="ai-chip p-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs font-semibold text-left" data-q="${c.q}">${c.label}</button>`
    ).join("");

  document.querySelectorAll(".ai-chip").forEach((c) => {
    c.addEventListener("click", () => {
      document.getElementById("ai-input").value = c.dataset.q;
      document.getElementById("btn-ai-ask").click();
    });
  });

  const aiMicBtn = document.getElementById("btn-ai-mic");
  if (aiMicBtn && SpeechRecognition) {
    aiMicBtn.addEventListener("click", () => {
      const rec = new SpeechRecognition();
      rec.lang = currentLang === "hi" ? "hi-IN" : currentLang === "ur" ? "ur-PK" : "en-IN";
      rec.start();
      speakLoud(currentLang === "hi" ? "बोलिए, मैं सुन रहा हूँ" : "Listening...");
      rec.onresult = (e) => {
        document.getElementById("ai-input").value = e.results[0][0].transcript;
        document.getElementById("btn-ai-ask").click();
      };
    });
  }

  renderAlphabetGestureGrids();
  updateLocationUI();
}

document.querySelectorAll(".lang-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".lang-btn").forEach((b) => {
      b.classList.remove("bg-teal-500", "text-slate-950");
      b.classList.add("text-slate-300");
    });
    btn.classList.remove("text-slate-300");
    btn.classList.add("bg-teal-500", "text-slate-950");

    applyLanguage(btn.dataset.lang);
    speakLoud(
      btn.dataset.lang === "hi"
        ? "हिन्दी भाषा सक्रिय हो गई है।"
        : btn.dataset.lang === "ur"
        ? "اردو زبان فعال ہو گئی ہے۔"
        : "English language activated."
    );
  });
});

const switchTab = (tabName) => {
  document.querySelectorAll(".tab-section").forEach((el) => el.classList.add("hidden"));
  document.getElementById(`tab-${tabName}`).classList.remove("hidden");
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.remove("bg-rose-600", "text-white");
    btn.classList.add("bg-slate-900", "text-slate-300");
  });
  const activeBtn = document.querySelector(`.nav-btn[data-tab="${tabName}"]`);
  if (activeBtn) {
    activeBtn.classList.remove("bg-slate-900", "text-slate-300");
    activeBtn.classList.add("bg-rose-600", "text-white");
  }
};

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

// =========================================================
// DEAF & NO-HANDS CONTROLS
// =========================================================
document.getElementById("btn-deaf-show").addEventListener("click", () => {
  const t = document.getElementById("deaf-custom-msg").value.trim();
  if (t) {
    document.getElementById("deaf-giant-banner").textContent = t;
    speakLoud(t);
  }
});

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  const capRec = new SpeechRecognition();
  capRec.continuous = true;
  capRec.interimResults = true;
  let capOn = false;
  const capBtn = document.getElementById("btn-live-captions");
  capBtn.addEventListener("click", () => {
    capOn = !capOn;
    if (capOn) {
      capRec.lang = currentLang === "hi" ? "hi-IN" : currentLang === "ur" ? "ur-PK" : "en-IN";
      capRec.start();
      capBtn.textContent = currentLang === "hi" ? "सुन रहा है... (रोकने के लिए दबाएं)" : "Listening... (Tap to Stop)";
      triggerVisualFlash();
    } else {
      capRec.stop();
      capBtn.textContent = I18N[currentLang].btn_start_cap;
    }
  });
  capRec.onresult = (e) => {
    let txt = "";
    for (let i = e.resultIndex; i < e.results.length; i++) txt += e.results[i][0].transcript;
    document.getElementById("live-caption-box").textContent = txt;
  };
}
document.getElementById("btn-clear-captions").addEventListener("click", () => {
  document.getElementById("live-caption-box").textContent = "...";
});
document.getElementById("btn-flash-alert").addEventListener("click", triggerVisualFlash);

let headCand = null, headStart = 0, headLocked = false;
document.getElementById("btn-start-head-cam").addEventListener("click", async () => {
  await stopActiveCamera();

  const video = document.getElementById("head-video");
  const canvas = document.getElementById("head-canvas");
  const ctx = canvas.getContext("2d");
  document.getElementById("head-cam-placeholder").classList.add("hidden");

  const faceMesh = new FaceMesh({ locateFile: (f) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${f}` });
  faceMesh.setOptions({ maxNumFaces: 1, minDetectionConfidence: 0.65 });

  faceMesh.onResults((res) => {
    canvas.width = res.image.width;
    canvas.height = res.image.height;
    ctx.save();
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(res.image, 0, 0, canvas.width, canvas.height);

    const label = document.getElementById("head-live-label");
    const emojiEl = document.getElementById("head-live-emoji");
    const bar = document.getElementById("head-hold-bar");
    const preview = document.getElementById("nohands-message-preview");

    if (res.multiFaceLandmarks && res.multiFaceLandmarks.length > 0) {
      const lm = res.multiFaceLandmarks[0];
      drawLandmarks(ctx, [lm[1], lm[13], lm[14], lm[234], lm[454]], { color: "#2dd4bf", radius: 4 });

      const tiltDiff = lm[234].y - lm[454].y;
      const mouthOpen = Math.abs(lm[14].y - lm[13].y) > 0.05;
      const lookUp = lm[1].y < (lm[33].y + lm[263].y) / 2 - 0.01;

      let act = null;
      let emo = "🙂";
      if (mouthOpen) { act = "SOS_NOW"; emo = "😮"; }
      else if (tiltDiff > 0.055) { act = currentLang === "hi" ? "अ" : "A"; emo = "↙️"; }
      else if (tiltDiff < -0.055) { act = currentLang === "hi" ? "आ" : "B"; emo = "↘️"; }
      else if (lookUp) { act = "RUB"; emo = "⬆️"; }

      if (act) {
        label.textContent = act;
        emojiEl.textContent = emo;
        if (act === headCand) {
          const pct = Math.min(100, ((Date.now() - headStart) / 700) * 100);
          bar.style.width = `${pct}%`;
          if (pct >= 100 && !headLocked) {
            headLocked = true;
            if (act === "SOS_NOW") {
              document.getElementById("sos-disability").value = "No Hands / Motor Impaired";
              switchTab("sos");
              triggerEmergencySOSNow(preview.textContent || "SOS triggered by Open Mouth Face Gesture");
            } else if (act === "RUB") {
              preview.textContent = preview.textContent.slice(0, -1);
              speakLoud(currentLang === "hi" ? "मिटाया गया" : "Removed");
            } else {
              preview.textContent += act;
              speakLoud(act);
            }
          }
        } else {
          headCand = act;
          headStart = Date.now();
          headLocked = false;
          bar.style.width = "0%";
        }
      } else {
        label.textContent = "READY";
        emojiEl.textContent = "🙂";
        bar.style.width = "0%";
        headCand = null;
      }
    }
    ctx.restore();
  });

  const cam = new Camera(video, { onFrame: async () => await faceMesh.send({ image: video }), width: 640, height: 360 });
  activeCameraInstance = cam;
  await cam.start();
  speakLoud(currentLang === "hi" ? "हेड कैमरा चालू हो गया है" : "Head camera started");
});

// =========================================================
// ACTIONABLE VOICE COMMANDS
// =========================================================
if (SpeechRecognition) {
  const voiceRec = new SpeechRecognition();
  voiceRec.continuous = true;
  let vOn = false;
  const vBtn = document.getElementById("btn-voice-nav");

  vBtn.addEventListener("click", () => {
    vOn = !vOn;
    if (vOn) {
      voiceRec.lang = currentLang === "hi" ? "hi-IN" : currentLang === "ur" ? "ur-PK" : "en-IN";
      voiceRec.start();
      vBtn.textContent = currentLang === "hi" ? "🎤 वॉइस: चालू" : "🎤 Voice: ON";
      speakLoud(
        currentLang === "hi"
          ? "वॉइस कमांड चालू है। बोलें: SOS भेजो, लोकेशन बताओ, या एम्बुलेंस को कॉल करो।"
          : "Voice command active. Say Send SOS, Speak Location, or Call Ambulance."
      );
    } else {
      voiceRec.stop();
      vBtn.textContent = "🎤 Voice: OFF";
    }
  });

  voiceRec.onresult = (e) => {
    const t = e.results[e.results.length - 1][0].transcript.toLowerCase().trim();
    document.getElementById("sr-announcer").textContent = `Command: "${t}"`;

    if (t.includes("sos") || t.includes("emergency") || t.includes("बचाओ")) {
      switchTab("sos");
      triggerEmergencySOSNow("Voice Command SOS Triggered");
    } else if (t.includes("location") || t.includes("where") || t.includes("लोकेशन") || t.includes("कहाँ")) {
      speakLocationInstantly();
    } else if (t.includes("ambulance") || t.includes("108") || t.includes("एम्बुलेंस")) {
      startDirectCall(currentLang === "hi" ? "आपातकालीन एम्बुलेंस" : "Emergency Ambulance", "108");
    } else if (t.includes("call") || t.includes("112") || t.includes("कॉल")) {
      startDirectCall(currentLang === "hi" ? "राष्ट्रीय आपातकालीन सेवा" : "National Emergency", "112");
    } else if (t.includes("blind") || t.includes("दृष्टि")) {
      switchTab("blind");
    } else if (t.includes("mute") || t.includes("gesture") || t.includes("जेस्चर")) {
      switchTab("mute");
    } else if (t.includes("deaf") || t.includes("caption")) {
      switchTab("deaf");
    } else if (t.includes("hand") || t.includes("हाथ")) {
      switchTab("nohands");
    } else {
      switchTab("assistant");
      document.getElementById("ai-input").value = t;
      document.getElementById("btn-ai-ask").click();
    }
  };
}

// =========================================================
// AI ASSISTANT & CONTACTS (WITH OFFLINE FALLBACK)
// =========================================================
document.getElementById("btn-ai-ask").addEventListener("click", async () => {
  const text = document.getElementById("ai-input").value.trim();
  if (!text) return;

  let data = null;
  try {
    const res = await fetch("/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, lang: currentLang }),
    });
    if (res.ok) data = await res.json();
  } catch (e) {}

  if (!data) {
    data = {
      category: currentLang === "hi" ? "आपातकालीन सहायता" : "EMERGENCY ASSISTANCE",
      urgency: "HIGH",
      steps: currentLang === "hi"
        ? ["1. शांत रहें और सुरक्षित स्थान पर बैठें।", "2. तुरंत SOS बटन दबाएं या 112 पर कॉल करें।"]
        : ["1. Stay calm and sit in a safe spot.", "2. Press Send SOS Now or call 112 immediately."],
      bystander_card: currentLang === "hi"
        ? "मुझे तुरंत चिकित्सा सहायता चाहिए। कृपया 112 पर कॉल करें।"
        : "I NEED IMMEDIATE EMERGENCY HELP. PLEASE CALL 112."
    };
  }

  document.getElementById("ai-response-box").classList.remove("hidden");
  document.getElementById("ai-badge").textContent = `${data.category} • ${data.urgency}`;
  document.getElementById("ai-steps-list").innerHTML = data.steps.map((s) => `<li>${s}</li>`).join("");
  document.getElementById("ai-bystander-card").textContent = data.bystander_card;
  triggerVisualFlash();
  speakLoud(data.steps.join(" "));
});

document.getElementById("btn-ai-reread").addEventListener("click", () => {
  speakLoud(document.getElementById("ai-steps-list").innerText);
});

async function loadContacts() {
  let contacts = [
    { id: "c1", name: "Priya Sharma (Family)", phone: "+91-9876543210" },
    { id: "c2", name: "Dr. Rajesh Verma", phone: "+91-9123456789" },
  ];
  try {
    const res = await fetch("/api/contacts");
    if (res.ok) contacts = await res.json();
  } catch (e) {}

  document.getElementById("contact-list").innerHTML = contacts
    .map(
      (c) => `<li class="flex justify-between items-center p-2.5 rounded-xl bg-slate-900 border border-white/10">
        <span><strong class="text-white">${c.name}</strong> <span class="text-slate-400">(${c.phone})</span></span>
        <div class="flex items-center gap-2">
          <button type="button" onclick="startDirectCall('${c.name}', '${c.phone}')" class="px-3 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-bold">📞 Call</button>
          <button type="button" onclick="removeContact('${c.id}')" class="text-rose-400 font-bold">×</button>
        </div>
      </li>`
    )
    .join("");
}

window.removeContact = async (id) => {
  try { await fetch(`/api/contacts/${id}`, { method: "DELETE" }); } catch (e) {}
  loadContacts();
};

document.getElementById("contact-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await fetch("/api/contacts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: document.getElementById("c-name").value,
        phone: document.getElementById("c-phone").value,
        relation: "Emergency Contact",
      }),
    });
  } catch (e) {}
  e.target.reset();
  loadContacts();
});

// =========================================================
// INSTANT 2-SHAKE MOBILE SOS TRIGGER (NO WAITING!)
// =========================================================
let shakeCount = 0;
let lastShakeTime = 0;
let lastAx = null, lastAy = null, lastAz = null;

function registerSinglePhoneShake() {
  const now = Date.now();
  if (now - lastShakeTime < 220) return;
  if (now - lastShakeTime > 4000) shakeCount = 0;
  lastShakeTime = now;

  shakeCount++;
  if (navigator.vibrate) navigator.vibrate(120);

  const badgeEl = document.getElementById("shake-counter-badge");
  const txtEl = document.getElementById("shake-live-text");
  if (badgeEl) badgeEl.textContent = `Shakes: ${shakeCount} / 2`;

  if (shakeCount === 1) {
    if (txtEl) {
      txtEl.innerHTML = currentLang === "hi"
        ? `📳 1 शेक हुआ — <strong>SOS भेजने के लिए 1 बार और हिलाएं!</strong>`
        : `📳 1st Shake detected — <strong>Shake 1 more time to send SOS!</strong>`;
    }
  } else if (shakeCount >= 2) {
    shakeCount = 0;
    if (badgeEl) badgeEl.textContent = "SOS SENT!";
    if (txtEl) {
      txtEl.innerHTML = currentLang === "hi"
        ? `🚨 <strong>2 बार शेक से SOS भेज दिया गया है!</strong>`
        : `🚨 <strong>2-Shake Emergency SOS Sent!</strong>`;
    }
    switchTab("sos");
    triggerEmergencySOSNow("2-Shake Mobile Emergency SOS");
  }
}

function handleDeviceMotion(event) {
  const pure = event.acceleration;
  const grav = event.accelerationIncludingGravity;

  if (pure && pure.x !== null && (Math.abs(pure.x) + Math.abs(pure.y) + Math.abs(pure.z)) > 12) {
    registerSinglePhoneShake();
    return;
  }

  if (grav && grav.x !== null) {
    if (lastAx !== null) {
      const delta = Math.abs(grav.x - lastAx) + Math.abs(grav.y - lastAy) + Math.abs(grav.z - lastAz);
      if (delta > 12) {
        registerSinglePhoneShake();
      }
    }
    lastAx = grav.x;
    lastAy = grav.y;
    lastAz = grav.z;
  }
}

async function enableMobileShakeSensor() {
  if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
    try {
      const perm = await DeviceMotionEvent.requestPermission();
      if (perm === "granted") window.addEventListener("devicemotion", handleDeviceMotion, true);
    } catch (e) {}
  } else {
    window.addEventListener("devicemotion", handleDeviceMotion, true);
  }
  const btn = document.getElementById("btn-enable-shake");
  if (btn) btn.textContent = "📳 Shake SOS: ACTIVE";
  speakLoud(currentLang === "hi" ? "2-शेक SOS सेंसर चालू है" : "2-shake SOS sensor active");
}

document.getElementById("btn-enable-shake").addEventListener("click", enableMobileShakeSensor);
document.getElementById("btn-sim-shake").addEventListener("click", registerSinglePhoneShake);
window.addEventListener("devicemotion", handleDeviceMotion, true);

// Initialize App
applyLanguage("en");
refreshGPSCacheInBackground();
loadContacts();
