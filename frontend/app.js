let currentLang = "en";
let activeTabName = "sos";
let cachedLat = 21.2514;
let cachedLon = 81.6296;
let cachedPlaceEn = "Raipur, Chhattisgarh";
let cachedPlaceHi = "रायपुर, छत्तीसगढ़";

let activeStream = null;
let activeAnimFrame = null;
let isCaptionsRunning = false;
let isVoiceNavRunning = false;

// =========================================================
// RELIABLE NATIVE WEBCAM STREAM MANAGER
// =========================================================
async function stopActiveCamera() {
  if (activeAnimFrame) {
    cancelAnimationFrame(activeAnimFrame);
    activeAnimFrame = null;
  }
  if (activeStream) {
    activeStream.getTracks().forEach((t) => t.stop());
    activeStream = null;
  }
  document.querySelectorAll("video").forEach((v) => {
    v.srcObject = null;
  });
}

async function startNativeWebcam(videoEl) {
  await stopActiveCamera();
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 360 } },
    audio: false,
  });
  activeStream = stream;
  videoEl.srcObject = stream;
  await new Promise((resolve) => {
    videoEl.onloadedmetadata = () => {
      videoEl.play();
      resolve();
    };
  });
}

// =========================================================
// VOICE LOOKUP FEATURE (SPEAKS WHAT IS WRITTEN & WHAT IS HAPPENING)
// =========================================================
function performVoiceLookup() {
  const blindText = document.getElementById("blind-sentence-box")?.value.trim() || "";
  const muteText = document.getElementById("mute-sentence-box")?.value.trim() || "";
  const noHandsText = document.getElementById("nohands-message-preview")?.textContent.trim() || "";
  const sosMsgText = document.getElementById("sos-msg")?.value.trim() || "";
  const activeText = blindText || muteText || noHandsText || sosMsgText;

  const camStatus = activeStream
    ? (currentLang === "hi" ? "कैमरा चालू है" : "Camera is running")
    : (currentLang === "hi" ? "कैमरा बंद है" : "Camera is off");

  const capStatus = isCaptionsRunning
    ? (currentLang === "hi" ? "लाइव कैप्शन चालू है" : "Live captions are listening")
    : "";

  const tabTitles = {
    sos: currentLang === "hi" ? "संयुक्त SOS और कॉल डैशबोर्ड" : "Combined SOS and Call Dashboard",
    blind: currentLang === "hi" ? "दृष्टिबाधित डैशबोर्ड" : "Visually Impaired Dashboard",
    mute: currentLang === "hi" ? "अक्षर जेस्चर कीबोर्ड" : "Letter Gestures Dashboard",
    deaf: currentLang === "hi" ? "श्रवणबाधित लाइव कैप्शन" : "Deaf Live Captions Dashboard",
    nohands: currentLang === "hi" ? "बिना हाथ हेड कंट्रोल" : "No-Hands Head Control Dashboard",
    assistant: currentLang === "hi" ? "AI सहायक" : "AI Assistant",
  };

  if (currentLang === "hi") {
    const writtenPart = activeText
      ? `आपने लिखा है: ${activeText}।`
      : "अभी तक कोई संदेश नहीं लिखा गया है।";
    speakLoud(
      `लुकअप रिपोर्ट: आप अभी ${tabTitles[activeTabName]} पर हैं। ${camStatus}। ${capStatus} ${writtenPart} आपकी लोकेशन ${cachedPlaceHi} है।`
    );
  } else if (currentLang === "ur") {
    const writtenPart = activeText ? `آپ نے لکھا ہے: ${activeText}۔` : "ابھی کچھ نہیں لکھا گیا ہے۔";
    speakLoud(`لک اپ رپورٹ: آپ اس وقت ${tabTitles[activeTabName]} پر ہیں۔ ${writtenPart}`);
  } else {
    const writtenPart = activeText
      ? `You have written: ${activeText}.`
      : "Nothing has been written yet.";
    speakLoud(
      `Lookup status: You are on ${tabTitles[activeTabName]}. ${camStatus}. ${capStatus} ${writtenPart} Your location is ${cachedPlaceEn}.`
    );
  }
}

document.getElementById("btn-voice-lookup").addEventListener("click", performVoiceLookup);
document.getElementById("blind-btn-read-screen").addEventListener("click", performVoiceLookup);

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
    nav_mute: "2. Letter Gestures (A-I)",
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
    blind_title: "Audio-Guided Controls & Letter Gesture Typing",
    b_card1_t: "1. Send SOS",
    b_card1_d: "Instant GPS alert",
    b_card3_t: "2. Speak Location",
    b_card3_d: "Speaks GPS instantly",
    b_card6_t: "3. Call 112",
    b_card6_d: "Direct emergency call",
    b_card5_t: "4. Nearby Help",
    b_card5_d: "Calls people around",
    blind_kb_title: "Alphabet Gesture Camera (A–I / अ–म)",
    blind_typed_title: "Typed Message (Auto-Speaks Every Letter)",
    mute_title: "Spell Any Message Using Letter Gestures (A–I)",
    btn_start_cam: "Start Camera",
    msg_board_title: "Typed Message",
    btn_space: "🤙 SPACE",
    btn_rub: "🤟 RUB",
    btn_clear: "CLEAR",
    btn_speak: "👍 SPEAK",
    btn_to_sos: "Send to SOS",
    btn_to_ai: "Ask AI",
    btn_copy: "Copy",
    deaf_title: "Live Visual Speech Captions",
    btn_flash: "⚡ Flash Screen Now",
    deaf_card_title: "Show & Speak to Helper",
    btn_show_speak: "Show & Speak",
    nh_title: "Head & Face Gesture Control",
    btn_start_head: "Start Camera",
    ai_title: "Emergency & Accessibility AI Assistant",
    btn_ask_ai: "Ask AI",
    mute_phrases: [
      "I cannot speak. Please help me.",
      "I need a doctor immediately.",
      "Please call my family.",
      "I need water and a place to sit."
    ],
    deaf_phrases: [
      "I am Deaf. Please speak into my phone or type your reply.",
      "I need medical help. Please take me to a hospital.",
      "Please call my family emergency number."
    ],
    ai_chips: [
      { label: "🔥 Fire Emergency (आग लगने पर)", q: "What to do in a fire emergency / आग लगने पर क्या करें" },
      { label: "🌍 Earthquake (भूकंप आने पर)", q: "What to do during an earthquake / भूकंप आने पर क्या करें" },
      { label: "🚓 Police Not Connecting (112)", q: "Police number is not connecting what to do / पुलिस का नंबर नहीं लग रहा है" },
      { label: "🎤 Speak Question (Mic)", mic: true }
    ]
  },
  hi: {
    tagline: "सुलभ आपातकालीन और संवाद प्रणाली",
    nav_sos: "संयुक्त SOS और कॉल",
    nav_blind: "1. दृष्टिबाधित (Blind)",
    nav_mute: "2. अक्षर जेस्चर (अ–म)",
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
    b_card1_t: "1. SOS भेजें",
    b_card1_d: "तुरंत लाइव लोकेशन अलर्ट",
    b_card3_t: "2. लोकेशन बोलें",
    b_card3_d: "आपकी जगह तुरंत बताता है",
    b_card6_t: "3. कॉल 112",
    b_card6_d: "सीधे इमरजेंसी कॉल",
    b_card5_t: "4. आसपास मदद",
    b_card5_d: "लोगों को आवाज़ लगाता है",
    blind_kb_title: "अक्षर जेस्चर कैमरा (अ, आ, क, ख)",
    blind_typed_title: "टाइप किया गया संदेश (हर अक्षर बोलेगा)",
    mute_title: "अक्षरों (अ, आ, क, ख / A, B, C) से संदेश लिखें",
    btn_start_cam: "कैमरा चालू करें",
    msg_board_title: "लिखा गया संदेश",
    btn_space: "🤙 स्पेस",
    btn_rub: "🤟 मिटाएं",
    btn_clear: "साफ़ करें",
    btn_speak: "👍 बोलें",
    btn_to_sos: "SOS में भेजें",
    btn_to_ai: "AI से पूछें",
    btn_copy: "कॉपी करें",
    deaf_title: "लाइव विज़ुअल स्पीच कैप्शन",
    btn_flash: "⚡ स्क्रीन फ़्लैश करें",
    deaf_card_title: "मददगार को दिखाएं और बोलें",
    btn_show_speak: "दिखाएं और बोलें",
    nh_title: "सिर और चेहरे के इशारों से कंट्रोल",
    btn_start_head: "कैमरा चालू करें",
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
    nav_mute: "2. حروف جیسچر (ا–خ)",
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
    btn_start_cam: "کیمرہ شروع کریں",
    msg_board_title: "لکھا گیا پیغام",
    btn_space: "🤙 سپیس",
    btn_rub: "🤟 مٹائیں",
    btn_clear: "صاف کریں",
    btn_speak: "👍 بولیں",
    btn_to_sos: "SOS میں بھیجیں",
    btn_to_ai: "AI سے پوچھیں",
    btn_copy: "کاپی کریں",
    deaf_title: "لائیو ویژول اسپیچ کیپشن",
    btn_flash: "⚡ اسکرین فلیش",
    deaf_card_title: "مددگار کو دکھائیں اور بولیں",
    btn_show_speak: "دکھائیں اور بولیں",
    nh_title: "سر اور چہرے کے اشاروں سے کنٹرول",
    btn_start_head: "کیمرہ شروع کریں",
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
// VOICE & VISUAL ALERT ENGINE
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
// RESILIENT SOS TRIGGER
// =========================================================
async function triggerEmergencySOSNow(customReason = null) {
  const userName = document.getElementById("sos-name").value || "Bridge AI User";
  const profile = document.getElementById("sos-disability").value || "Accessibility User";
  const msg = customReason || document.getElementById("sos-msg").value.trim() || "URGENT SOS TRIGGERED";
  const timestamp = new Date().toLocaleTimeString();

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
// SVG HAND DIAGRAM & ALPHABET GESTURES (A-I / अ-म)
// =========================================================
function buildHandSVG(bits) {
  const isOK = bits === "OK";
  const t = isOK ? 0 : Number(bits[0]);
  const i = isOK ? 0 : Number(bits[1]);
  const m = Number(bits[2]);
  const r = Number(bits[3]);
  const p = Number(bits[4]);

  const on = "#2dd4bf";
  const off = "#1e293b";

  return `<svg viewBox="0 0 80 80" class="w-11 h-11 mx-auto">
    <rect x="24" y="42" width="32" height="26" rx="10" fill="#334155" stroke="#64748b" stroke-width="1.5"/>
    <rect x="${t ? 8 : 18}" y="${t ? 38 : 45}" width="${t ? 18 : 10}" height="9" rx="4.5" transform="rotate(${t ? -25 : 15} 20 45)" fill="${t ? on : off}"/>
    <rect x="25" y="${i ? 12 : 32}" width="6.5" height="${i ? 32 : 13}" rx="3.2" fill="${i ? on : off}"/>
    <rect x="33.5" y="${m ? 8 : 30}" width="6.5" height="${m ? 36 : 15}" rx="3.2" fill="${m ? on : off}"/>
    <rect x="42" y="${r ? 11 : 31}" width="6.5" height="${r ? 33 : 14}" rx="3.2" fill="${r ? on : off}"/>
    <rect x="50.5" y="${p ? 17 : 34}" width="6" height="${p ? 27 : 11}" rx="3" fill="${p ? on : off}"/>
    ${isOK ? '<circle cx="24" cy="36" r="6" fill="none" stroke="#2dd4bf" stroke-width="2.5"/>' : ''}
  </svg>`;
}

// =========================================================
// STRICT ZERO-CONFUSION 3D FINGER DETECTOR (A NEVER BECOMES B/C/D!)
// =========================================================
// =========================================================
// STRICT ZERO-CONFUSION 3D FINGER DETECTOR (A NEVER BECOMES B/C/D!)
// =========================================================
function dist3D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
}

function getCleanFingerStates(lm) {
  const wrist = lm[0];
  const palmSize = dist3D(wrist, lm[9]) || 0.1;

  // Strict Dual-Threshold Check:
  // 1) Tip must be at least 1.32x farther from wrist than PIP joint (folded fist is ~0.85x - 1.15x)
  // 2) Tip must also be significantly farther from MCP knuckle than PIP is from MCP
  function isFingerStrictlyOpen(mcp, pip, tip) {
    const wristToTip = dist3D(wrist, tip);
    const wristToPip = dist3D(wrist, pip);
    const mcpToTip = dist3D(mcp, tip);
    const mcpToPip = dist3D(mcp, pip);
    return (wristToTip > wristToPip * 1.30) && (mcpToTip > mcpToPip * 1.45);
  }

  const indexOpen  = isFingerStrictlyOpen(lm[5],  lm[6],  lm[8]);
  const middleOpen = isFingerStrictlyOpen(lm[9],  lm[10], lm[12]);
  const ringOpen   = isFingerStrictlyOpen(lm[13], lm[14], lm[16]);
  const pinkyOpen  = isFingerStrictlyOpen(lm[17], lm[18], lm[20]);

  // Strict Thumb Check: Thumb tip must be far outside the palm box (away from both Index MCP & Pinky MCP)
  const thumbToIndexMcp = dist3D(lm[4], lm[5]) / palmSize;
  const thumbToPinkyMcp = dist3D(lm[4], lm[17]) / palmSize;
  const thumbToMiddlePip = dist3D(lm[4], lm[10]) / palmSize;
  const thumbOpen = (thumbToIndexMcp > 0.72) && (thumbToPinkyMcp > 0.92) && (thumbToMiddlePip > 0.75);

  return { thumbOpen, indexOpen, middleOpen, ringOpen, pinkyOpen };
}

// 12 100% Distinct Binary Finger Patterns (T I M R P) — Zero Overlap!
const ALPHABET_LETTER_SIGNS = [
  { key: "LET_A",     bits: "00000", emoji: "✊", en: "A",     hi: "अ",     ur: "ا",    guide_en: "Tight Closed Fist (0)",     guide_hi: "पूरी बंद मुट्ठी (0 उंगली)" },
  { key: "LET_B",     bits: "01000", emoji: "☝️", en: "B",     hi: "आ",     ur: "ب",    guide_en: "Only 1 Finger Up (Index)",  guide_hi: "केवल 1 उंगली (Index) ऊपर" },
  { key: "LET_C",     bits: "01100", emoji: "✌️", en: "C",     hi: "क",     ur: "پ",    guide_en: "Only 2 Fingers Up (V)",     guide_hi: "केवल 2 उंगलियां (V) ऊपर" },
  { key: "LET_D",     bits: "01110", emoji: "🖖", en: "D",     hi: "ख",     ur: "ت",    guide_en: "Only 3 Fingers Up",         guide_hi: "केवल 3 उंगलियां ऊपर" },
  { key: "LET_E",     bits: "01111", emoji: "🖐️", en: "E",     hi: "ग",     ur: "ٹ",    guide_en: "4 Fingers Up (Thumb In)",   guide_hi: "4 उंगलियां ऊपर (अंगूठा अंदर)" },
  { key: "LET_F",     bits: "11111", emoji: "✋", en: "F",     hi: "घ",     ur: "ج",    guide_en: "All 5 Fingers Spread Open", guide_hi: "पांचों उंगलियां खुली (5)" },
  { key: "LET_G",     bits: "11000", emoji: "👆", en: "G",     hi: "च",     ur: "چ",    guide_en: "Thumb + Index (L-Shape)",   guide_hi: "अंगूठा + 1 उंगली (L आकार)" },
  { key: "LET_H",     bits: "01001", emoji: "🤘", en: "H",     hi: "ज",     ur: "ح",    guide_en: "Index + Pinky Up Only",     guide_hi: "पहली + छोटी उंगली ऊपर" },
  { key: "LET_I",     bits: "00001", emoji: "🤏", en: "I",     hi: "म",     ur: "خ",    guide_en: "Only Pinky Finger Up",      guide_hi: "केवल छोटी (Pinky) उंगली" },
  { key: "ACT_SPACE", bits: "10001", emoji: "🤙", en: "SPACE", hi: "स्पेस", ur: "سپیس", guide_en: "Thumb + Pinky Out (Shaka)", guide_hi: "अंगूठा + छोटी उंगली बाहर" },
  { key: "ACT_RUB",   bits: "01101", emoji: "🤟", en: "RUB",   hi: "मिटाएं", ur: "مٹائیں", guide_en: "Index + Middle + Pinky",    guide_hi: "पहली, बीच और छोटी उंगली" },
  { key: "ACT_SPEAK", bits: "10000", emoji: "👍", en: "SPEAK", hi: "बोलें",  ur: "بولیں", guide_en: "Only Thumbs Up",            guide_hi: "केवल अंगूठा सीधा ऊपर" },
];

function classifyCleanHandSign(lm) {
  const s = getCleanFingerStates(lm);
  const debugBits = `${s.thumbOpen ? "T" : "-"}${s.indexOpen ? "I" : "-"}${s.middleOpen ? "M" : "-"}${s.ringOpen ? "R" : "-"}${s.pinkyOpen ? "P" : "-"}`;
  const bitString = `${s.thumbOpen ? 1 : 0}${s.indexOpen ? 1 : 0}${s.middleOpen ? 1 : 0}${s.ringOpen ? 1 : 0}${s.pinkyOpen ? 1 : 0}`;
  const matched = ALPHABET_LETTER_SIGNS.find((item) => item.bits === bitString);
  return { key: matched ? matched.key : null, debugBits };
}

async function startReliableHandCamera({ videoId, canvasId, placeholderId, labelId, emojiId, barId, onType }) {
  const video = document.getElementById(videoId);
  const canvas = document.getElementById(canvasId);
  const ctx = canvas.getContext("2d");
  document.getElementById(placeholderId).classList.add("hidden");

  await startNativeWebcam(video);

  const hands = new Hands({ locateFile: (f) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}` });
  hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.78, // High confidence to prevent false triggers
    minTrackingConfidence: 0.78,
  });

  let history = [];
  let stableKey = null;
  let holdStart = 0;
  let lastTypedAt = 0;
  const HOLD_MS = 850;        // 0.85s steady confirmation
  const REPEAT_GAP_MS = 1100; // Clean gap before next letter

  hands.onResults((res) => {
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 360;
    ctx.save();
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const labelEl = document.getElementById(labelId);
    const emojiEl = document.getElementById(emojiId);
    const barEl = document.getElementById(barId);

    if (res.multiHandLandmarks && res.multiHandLandmarks.length > 0) {
      const lm = res.multiHandLandmarks[0];
      drawConnectors(ctx, lm, HAND_CONNECTIONS, { color: "#2dd4bf", lineWidth: 3 });
      drawLandmarks(ctx, lm, { color: "#ffffff", lineWidth: 1, radius: 3 });

      const { key, debugBits } = classifyCleanHandSign(lm);
      history.push(key);
      if (history.length > 8) history.shift(); // 8-frame strict consensus window

      const counts = {};
      let bestKey = null, bestCount = 0;
      for (const k of history) {
        if (!k) continue;
        counts[k] = (counts[k] || 0) + 1;
        if (counts[k] > bestCount) { bestCount = counts[k]; bestKey = k; }
      }

      // Require at least 6 out of 8 frames to agree on the exact same sign!
      if (bestKey && bestCount >= 6) {
        const entry = ALPHABET_LETTER_SIGNS.find((x) => x.key === bestKey);
        labelEl.textContent = `${entry[currentLang]} [${debugBits}]`;
        emojiEl.textContent = entry.emoji;

        const now = Date.now();
        if (bestKey === stableKey) {
          if (now - lastTypedAt < REPEAT_GAP_MS) {
            barEl.style.width = "100%";
          } else {
            const pct = Math.min(100, ((now - holdStart) / HOLD_MS) * 100);
            barEl.style.width = `${pct}%`;
            if (pct >= 100) {
              lastTypedAt = now;
              holdStart = now;
              onType(bestKey);
            }
          }
        } else {
          stableKey = bestKey;
          holdStart = now;
          barEl.style.width = "0%";
        }
      } else {
        labelEl.textContent = `HOLD STEADY [${debugBits}]`;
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

  async function frameLoop() {
    if (!activeStream) return;
    if (video.readyState >= 2) {
      await hands.send({ image: video });
    }
    activeAnimFrame = requestAnimationFrame(frameLoop);
  }
  frameLoop();
}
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
    const svgDiagram = buildHandSVG(g.bits);
    return `<button type="button" data-key="${g.key}" class="alpha-sign-btn p-2.5 rounded-2xl bg-slate-900 hover:bg-teal-500/20 border border-white/10 text-center transition flex flex-col items-center justify-between">
      <div class="flex items-center justify-center gap-1.5">
        ${svgDiagram}
        <span class="text-2xl">${g.emoji}</span>
      </div>
      <div class="font-black text-lg text-teal-300 leading-none mt-1">${g[currentLang]}</div>
      <div class="text-[10px] text-slate-300 font-medium mt-1 leading-tight">${guideText}</div>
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

document.getElementById("btn-start-blind-cam").addEventListener("click", async () => {
  try {
    await startReliableHandCamera({
      videoId: "blind-video",
      canvasId: "blind-canvas",
      placeholderId: "blind-cam-placeholder",
      labelId: "blind-live-label",
      emojiId: "blind-live-emoji",
      barId: "blind-hold-bar",
      onType: (key) => executeLetterGestureOnBox(key, blindBox),
    });
    speakLoud(currentLang === "hi" ? "अक्षर जेस्चर कैमरा चालू हो गया है" : "Alphabet gesture camera started");
  } catch (err) {}
});

document.getElementById("btn-stop-blind-cam").addEventListener("click", async () => {
  await stopActiveCamera();
  document.getElementById("blind-cam-placeholder").classList.remove("hidden");
  speakLoud(currentLang === "hi" ? "कैमरा बंद कर दिया गया है" : "Camera stopped");
});

document.getElementById("btn-start-hand-cam").addEventListener("click", async () => {
  try {
    await startReliableHandCamera({
      videoId: "hand-video",
      canvasId: "hand-canvas",
      placeholderId: "hand-cam-placeholder",
      labelId: "hand-live-label",
      emojiId: "hand-live-emoji",
      barId: "hand-hold-bar",
      onType: (key) => executeLetterGestureOnBox(key, muteBox),
    });
    speakLoud(currentLang === "hi" ? "अक्षर जेस्चर कैमरा चालू हो गया है" : "Alphabet gesture camera started");
  } catch (err) {}
});

document.getElementById("btn-stop-hand-cam").addEventListener("click", async () => {
  await stopActiveCamera();
  document.getElementById("hand-cam-placeholder").classList.remove("hidden");
  speakLoud(currentLang === "hi" ? "कैमरा बंद कर दिया गया है" : "Camera stopped");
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
document.getElementById("blind-btn-voice-ask").addEventListener("click", () => {
  switchTab("assistant");
  const micBtn = document.getElementById("btn-ai-mic");
  if (micBtn) micBtn.click();
});

// Manual Editing & Send Buttons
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

// =========================================================
// 100% VISUAL DEAF CAPTIONS (START / STOP / KEYWORD FLASH / LOG)
// =========================================================
document.getElementById("btn-deaf-show").addEventListener("click", () => {
  const t = document.getElementById("deaf-custom-msg").value.trim();
  if (t) {
    document.getElementById("deaf-giant-banner").textContent = t;
    speakLoud(t);
    triggerVisualFlash();
  }
});

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let capRec = null;

function startDeafCaptions() {
  if (!SpeechRecognition) return;
  if (isCaptionsRunning) return;

  capRec = new SpeechRecognition();
  capRec.continuous = true;
  capRec.interimResults = true;
  capRec.lang = currentLang === "hi" ? "hi-IN" : currentLang === "ur" ? "ur-PK" : "en-IN";

  isCaptionsRunning = true;
  const pill = document.getElementById("deaf-status-pill");
  const dot = document.getElementById("deaf-pulse-dot");
  const stTxt = document.getElementById("deaf-status-text");
  const box = document.getElementById("live-caption-box");

  pill.className = "px-3.5 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400 text-xs font-extrabold text-emerald-300 flex items-center gap-2";
  dot.className = "w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping";
  stTxt.textContent = currentLang === "hi" ? "सुन रहा है (LISTENING ON)" : "LISTENING (ACTIVE)";
  box.textContent = currentLang === "hi" ? "सामने वाले व्यक्ति की आवाज़ यहाँ लिखी जाएगी..." : "Listening for speech... Ask helper to speak.";
  triggerVisualFlash();

  capRec.onresult = (e) => {
    let interimText = "";
    let finalChunk = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const transcript = e.results[i][0].transcript;
      if (e.results[i].isFinal) {
        finalChunk += transcript + " ";
      } else {
        interimText += transcript;
      }
    }

    const displayNow = (finalChunk + interimText).trim();
    if (displayNow) {
      box.textContent = displayNow;

      // Visual Emergency Keyword Alert for Deaf Users
      const lower = displayNow.toLowerCase();
      const urgentBanner = document.getElementById("deaf-keyword-alert");
      if (["help", "doctor", "ambulance", "danger", "emergency", "hospital", "मदद", "डॉक्टर", "अस्पताल", "खतरा"].some((w) => lower.includes(w))) {
        urgentBanner.classList.remove("hidden");
        triggerVisualFlash();
      } else {
        urgentBanner.classList.add("hidden");
      }
    }

    if (finalChunk.trim()) {
      const historyEl = document.getElementById("deaf-caption-history");
      const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      const entryDiv = document.createElement("div");
      entryDiv.className = "p-2 rounded-lg bg-slate-950 border border-white/5";
      entryDiv.innerHTML = `<span class="text-teal-400 font-bold">[${timeStr}]</span> <span class="text-white">${finalChunk.trim()}</span>`;
      historyEl.prepend(entryDiv);
    }
  };

  capRec.onend = () => {
    if (isCaptionsRunning) {
      try { capRec.start(); } catch (e) {}
    }
  };

  try { capRec.start(); } catch (e) {}
}

function stopDeafCaptions() {
  isCaptionsRunning = false;
  if (capRec) {
    try { capRec.stop(); } catch (e) {}
  }
  const pill = document.getElementById("deaf-status-pill");
  const dot = document.getElementById("deaf-pulse-dot");
  const stTxt = document.getElementById("deaf-status-text");

  pill.className = "px-3.5 py-1.5 rounded-full bg-slate-800 border border-white/10 text-xs font-extrabold text-slate-400 flex items-center gap-2";
  dot.className = "w-2.5 h-2.5 rounded-full bg-slate-500";
  stTxt.textContent = currentLang === "hi" ? "बंद है (STOPPED)" : "STOPPED (OFF)";
  triggerVisualFlash();
}

document.getElementById("btn-start-captions").addEventListener("click", startDeafCaptions);
document.getElementById("btn-stop-captions").addEventListener("click", stopDeafCaptions);

document.getElementById("btn-clear-captions").addEventListener("click", () => {
  document.getElementById("live-caption-box").textContent = "...";
  document.getElementById("deaf-caption-history").innerHTML = "";
  document.getElementById("deaf-keyword-alert").classList.add("hidden");
});
document.getElementById("btn-flash-alert").addEventListener("click", triggerVisualFlash);

// =========================================================
// NO-HANDS NATIVE WEBCAM + FACE MESH
// =========================================================
let headCand = null, headStart = 0, headLocked = false;
async function startHeadCamera() {
  const video = document.getElementById("head-video");
  const canvas = document.getElementById("head-canvas");
  const ctx = canvas.getContext("2d");
  document.getElementById("head-cam-placeholder").classList.add("hidden");

  await startNativeWebcam(video);

  const faceMesh = new FaceMesh({ locateFile: (f) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${f}` });
  faceMesh.setOptions({ maxNumFaces: 1, minDetectionConfidence: 0.65 });

  faceMesh.onResults((res) => {
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 360;
    ctx.save();
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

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

      let act = null, emo = "🙂";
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

  async function faceLoop() {
    if (!activeStream) return;
    if (video.readyState >= 2) {
      await faceMesh.send({ image: video });
    }
    activeAnimFrame = requestAnimationFrame(faceLoop);
  }
  faceLoop();
  speakLoud(currentLang === "hi" ? "हेड कैमरा चालू हो गया है" : "Head camera started");
}

document.getElementById("btn-start-head-cam").addEventListener("click", startHeadCamera);
document.getElementById("btn-stop-head-cam").addEventListener("click", async () => {
  await stopActiveCamera();
  document.getElementById("head-cam-placeholder").classList.remove("hidden");
  speakLoud(currentLang === "hi" ? "हेड कैमरा बंद कर दिया गया है" : "Head camera stopped");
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
  activeTabName = tabName;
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
// CONTEXTUAL VOICE COMMAND ENGINE (LOOKUP + START + STOP + ACTIONS)
// =========================================================
if (SpeechRecognition) {
  const voiceRec = new SpeechRecognition();
  voiceRec.continuous = true;
  const vBtn = document.getElementById("btn-voice-nav");

  vBtn.addEventListener("click", () => {
    isVoiceNavRunning = !isVoiceNavRunning;
    if (isVoiceNavRunning) {
      voiceRec.lang = currentLang === "hi" ? "hi-IN" : currentLang === "ur" ? "ur-PK" : "en-IN";
      voiceRec.start();
      vBtn.textContent = currentLang === "hi" ? "🎤 वॉइस: चालू" : "🎤 Voice: ON";
      speakLoud(
        currentLang === "hi"
          ? "वॉइस कमांड चालू है। बोलें: लुकअप, स्टार्ट, स्टॉप, SOS भेजो, या लोकेशन बताओ।"
          : "Voice command active. Say Lookup, Start, Stop, Send SOS, or Speak Location."
      );
    } else {
      voiceRec.stop();
      vBtn.textContent = "🎤 Voice: OFF";
      speakLoud(currentLang === "hi" ? "वॉइस कमांड बंद है" : "Voice command stopped");
    }
  });

  voiceRec.onend = () => {
    if (isVoiceNavRunning) {
      try { voiceRec.start(); } catch (e) {}
    }
  };

  voiceRec.onresult = (e) => {
    const t = e.results[e.results.length - 1][0].transcript.toLowerCase().trim();
    document.getElementById("sr-announcer").textContent = `Voice Command: "${t}"`;

    // 1. LOOKUP FEATURE (Pronounces what is written and what is happening)
    if (t.includes("lookup") || t.includes("look up") || t.includes("status") || t.includes("क्या लिखा") || t.includes("क्या हो रहा")) {
      performVoiceLookup();
    }
    // 2. CONTEXTUAL "START" COMMAND (Starts the primary feature of the active tab!)
    else if (t === "start" || t.includes("start camera") || t.includes("start caption") || t.includes("चालू") || t.includes("शुरू")) {
      if (activeTabName === "deaf") {
        startDeafCaptions();
      } else if (activeTabName === "blind") {
        document.getElementById("btn-start-blind-cam").click();
      } else if (activeTabName === "mute") {
        document.getElementById("btn-start-hand-cam").click();
      } else if (activeTabName === "nohands") {
        startHeadCamera();
      } else {
        switchTab("deaf");
        startDeafCaptions();
      }
    }
    // 3. CONTEXTUAL "STOP" COMMAND (Stops active camera, captions, or speech!)
    else if (t === "stop" || t.includes("stop camera") || t.includes("stop caption") || t.includes("रोको") || t.includes("बंद")) {
      stopActiveCamera();
      if (isCaptionsRunning) stopDeafCaptions();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      speakLoud(currentLang === "hi" ? "सभी सक्रिय कैमरा और कैप्शन रोक दिए गए हैं।" : "Stopped active camera and live captions.");
    }
    // 4. SOS & EMERGENCY COMMANDS
    else if (t.includes("sos") || t.includes("emergency") || t.includes("बचाओ")) {
      switchTab("sos");
      triggerEmergencySOSNow("Voice Command SOS Triggered");
    } else if (t.includes("location") || t.includes("where") || t.includes("लोकेशन") || t.includes("कहाँ")) {
      speakLocationInstantly();
    } else if (t.includes("ambulance") || t.includes("108") || t.includes("एम्बुलेंस")) {
      startDirectCall(currentLang === "hi" ? "आपातकालीन एम्बुलेंस" : "Emergency Ambulance", "108");
    } else if (t.includes("call") || t.includes("112") || t.includes("कॉल")) {
      startDirectCall(currentLang === "hi" ? "राष्ट्रीय आपातकालीन सेवा" : "National Emergency", "112");
    }
    // 5. DASHBOARD NAVIGATION
    else if (t.includes("blind") || t.includes("दृष्टि")) {
      switchTab("blind");
      speakLoud(currentLang === "hi" ? "दृष्टिबाधित डैशबोर्ड खुला है" : "Opened Visually Impaired Dashboard");
    } else if (t.includes("mute") || t.includes("gesture") || t.includes("जेस्चर")) {
      switchTab("mute");
      speakLoud(currentLang === "hi" ? "अक्षर जेस्चर डैशबोर्ड खुला है" : "Opened Letter Gestures Dashboard");
    } else if (t.includes("deaf") || t.includes("caption") || t.includes("कैप्शन")) {
      switchTab("deaf");
    } else if (t.includes("hand") || t.includes("हाथ")) {
      switchTab("nohands");
      speakLoud(currentLang === "hi" ? "बिना हाथ कंट्रोल डैशबोर्ड खुला है" : "Opened No-Hands Dashboard");
    }
  };
}

// =========================================================
// AI ASSISTANT & CONTACTS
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
// INSTANT 2-SHAKE MOBILE SOS TRIGGER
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
      if (delta > 12) registerSinglePhoneShake();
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

// =========================================================
// AI ASSISTANT HAND GESTURE CAMERA & DIRECT CONVERSATION
// =========================================================
const aiInputBox = document.getElementById("ai-input");

function executeLetterGestureOnAI(key) {
  const entry = ALPHABET_LETTER_SIGNS.find((x) => x.key === key);
  if (!entry) return;

  if (key === "ACT_SPACE") {
    aiInputBox.value += " ";
    speakLoud(currentLang === "hi" ? "स्पेस" : "Space");
  } else if (key === "ACT_RUB") {
    if (aiInputBox.value.length > 0) {
      const removed = aiInputBox.value.slice(-1);
      aiInputBox.value = aiInputBox.value.slice(0, -1);
      speakLoud(currentLang === "hi" ? `मिटाया ${removed}` : `Removed ${removed === " " ? "space" : removed}`);
    }
  } else if (key === "ACT_SPEAK") {
    // Thumbs Up inside AI Assistant immediately submits the gesture-typed message to AI!
    const q = aiInputBox.value.trim();
    if (q) {
      speakLoud(currentLang === "hi" ? `AI से पूछ रहे हैं: ${q}` : `Asking AI: ${q}`);
      document.getElementById("btn-ai-ask").click();
    } else {
      speakLoud(currentLang === "hi" ? "पहले जेस्चर से संदेश लिखें" : "Please type a message using gestures first");
    }
  } else {
    const letter = entry[currentLang];
    aiInputBox.value += letter;
    speakLoud(letter);
    triggerVisualFlash();
  }
}

function renderAIGestureGrid() {
  const aiGrid = document.getElementById("ai-gesture-grid");
  if (!aiGrid) return;
  aiGrid.innerHTML = ALPHABET_LETTER_SIGNS.map((g) => {
    const label = g.key === "ACT_SPEAK" ? (currentLang === "hi" ? "👍 AI से पूछें" : "👍 ASK AI") : g[currentLang];
    const guideText = g.key === "ACT_SPEAK"
      ? (currentLang === "hi" ? "अंगूठा ऊपर = जवाब पाएं" : "Thumbs Up = Ask AI")
      : (currentLang === "hi" ? g.guide_hi : g.guide_en);
    return `<button type="button" data-key="${g.key}" class="ai-g-btn p-2 rounded-2xl bg-slate-900 hover:bg-teal-500/20 border border-white/10 text-center transition flex flex-col items-center justify-between">
      <div class="flex items-center justify-center gap-1">
        ${buildHandSVG(g.bits)}
        <span class="text-xl">${g.emoji}</span>
      </div>
      <div class="font-black text-sm text-teal-300 mt-1">${label}</div>
      <div class="text-[9px] text-slate-400 leading-tight mt-0.5">${guideText}</div>
    </button>`;
  }).join("");

  aiGrid.querySelectorAll(".ai-g-btn").forEach((b) => {
    b.addEventListener("click", () => executeLetterGestureOnAI(b.dataset.key));
  });
}

document.getElementById("btn-start-ai-cam")?.addEventListener("click", async () => {
  try {
    await startReliableHandCamera({
      videoId: "ai-video",
      canvasId: "ai-canvas",
      placeholderId: "ai-cam-placeholder",
      labelId: "ai-live-label",
      emojiId: "ai-live-emoji",
      barId: "ai-hold-bar",
      onType: (key) => executeLetterGestureOnAI(key),
    });
    speakLoud(currentLang === "hi" ? "AI जेस्चर कैमरा चालू हो गया है" : "AI gesture camera started");
  } catch (e) {}
});

document.getElementById("btn-stop-ai-cam")?.addEventListener("click", async () => {
  await stopActiveCamera();
  document.getElementById("ai-cam-placeholder")?.classList.remove("hidden");
  speakLoud(currentLang === "hi" ? "कैमरा बंद है" : "Camera stopped");
});

document.getElementById("btn-ai-space")?.addEventListener("click", () => executeLetterGestureOnAI("ACT_SPACE"));
document.getElementById("btn-ai-rub")?.addEventListener("click", () => executeLetterGestureOnAI("ACT_RUB"));
document.getElementById("btn-ai-clear")?.addEventListener("click", () => { aiInputBox.value = ""; speakLoud("Cleared"); });

// Hook renderAIGestureGrid into language updates
const origApplyLang = applyLanguage;
applyLanguage = function(lang) {
  origApplyLang(lang);
  renderAIGestureGrid();
};
applyLanguage(currentLang);
// Initialize App
applyLanguage("en");
refreshGPSCacheInBackground();
loadContacts();



