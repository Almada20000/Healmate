// ─────────────────────────────────────────────
// HealMate Voice Service — DEBUG BUILD
// Temporary console.log statements added throughout to diagnose
// why voice buttons aren't producing sound. Remove these once fixed.
// ─────────────────────────────────────────────

export const voiceCapabilities = {
  textToSpeech: true,
  speechRecognition:
    typeof window !== "undefined" &&
    ("SpeechRecognition" in window || "webkitSpeechRecognition" in window),
  offlineNotifications:
    typeof window !== "undefined" && "Notification" in window,
};

let isSpeaking = false;
let cachedVoices = [];
let voicesReadyPromise = null;

async function isNativePlatform() {
  try {
    const { Capacitor } = await import("@capacitor/core");
    const result = Capacitor.isNativePlatform();
    console.log("[voice.js] isNativePlatform:", result);
    return result;
  } catch (err) {
    console.log("[voice.js] isNativePlatform check failed, assuming browser:", err);
    return false;
  }
}

function waitForVoices() {
  if (voicesReadyPromise) return voicesReadyPromise;

  voicesReadyPromise = new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      console.log("[voice.js] speechSynthesis NOT available in this browser");
      resolve([]);
      return;
    }

    const existing = window.speechSynthesis.getVoices();
    console.log("[voice.js] voices found immediately:", existing.length);
    if (existing.length > 0) {
      cachedVoices = existing;
      resolve(existing);
      return;
    }

    const handleVoicesChanged = () => {
      const voices = window.speechSynthesis.getVoices();
      console.log("[voice.js] voiceschanged event fired, voices:", voices.length);
      if (voices.length > 0) {
        cachedVoices = voices;
        window.speechSynthesis.removeEventListener("voiceschanged", handleVoicesChanged);
        resolve(voices);
      }
    };

    window.speechSynthesis.addEventListener("voiceschanged", handleVoicesChanged);

    setTimeout(() => {
      window.speechSynthesis.removeEventListener("voiceschanged", handleVoicesChanged);
      const fallbackVoices = window.speechSynthesis.getVoices();
      console.log("[voice.js] voice wait timed out, using fallback:", fallbackVoices.length);
      resolve(fallbackVoices);
    }, 1500);
  });

  return voicesReadyPromise;
}

export async function speak(text, options = {}) {
  console.log("[voice.js] speak() called with text:", text);

  if (!text) {
    console.log("[voice.js] speak() aborted - no text provided");
    return false;
  }

  if (isSpeaking) {
    console.log("[voice.js] already speaking, stopping first");
    await stopSpeaking();
  }

  const { rate = 0.95, pitch = 1, volume = 1, lang = "en-US" } = options;
  const native = await isNativePlatform();

  if (native) {
    try {
      const { TextToSpeech } = await import("@capacitor-community/text-to-speech");
      if (typeof TextToSpeech?.speak !== "function") {
        throw new Error("Native TextToSpeech.speak is unavailable");
      }

      isSpeaking = true;
      await TextToSpeech.speak({ text, lang, rate, pitch, volume, category: "ambient" });
      isSpeaking = false;
      console.log("[voice.js] native TTS succeeded");
      return true;
    } catch (err) {
      isSpeaking = false;
      console.log("[voice.js] native TTS failed, falling back:", err);
    }
  }

  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    console.log("[voice.js] using browser speechSynthesis path");
    await waitForVoices();

    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      window.speechSynthesis.cancel();
    } catch (err) {
      console.log("[voice.js] speech cleanup failed:", err);
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.volume = volume;
    utterance.lang = lang;

    const voices = cachedVoices.length ? cachedVoices : window.speechSynthesis.getVoices();
    const matchedVoice =
      voices.find((v) => v.lang === lang) ||
      voices.find((v) => v.lang?.startsWith("en")) ||
      voices[0];
    if (matchedVoice) {
      utterance.voice = matchedVoice;
      console.log("[voice.js] using voice:", matchedVoice.name, matchedVoice.lang);
    } else {
      console.log("[voice.js] WARNING: no voice matched, using browser default");
    }

    utterance.onstart = () => {
      isSpeaking = true;
      console.log("[voice.js] utterance onstart fired - speech actually began");
    };
    utterance.onend = () => {
      isSpeaking = false;
      console.log("[voice.js] utterance onend fired - speech finished");
    };
    utterance.onerror = () => {
      isSpeaking = false;
      console.log("[voice.js] utterance onerror fired");
    };

    isSpeaking = true;
    console.log("[voice.js] calling window.speechSynthesis.speak() now");
    window.speechSynthesis.speak(utterance);

    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    } catch (err) {
      console.log("[voice.js] resume fallback failed:", err);
    }

    return true;
  }

  console.log("[voice.js] no speech method available at all");
  isSpeaking = false;
  return false;
}

export async function stopSpeaking() {
  isSpeaking = false;

  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  try {
    const native = await isNativePlatform();
    if (native) {
      const { TextToSpeech } = await import("@capacitor-community/text-to-speech");
      await TextToSpeech.stop();
    }
  } catch {
    // no native TTS available
  }
}

export function createVoiceReminder(message) {
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`,
    message,
    createdAt: new Date().toISOString(),
    status: "scheduled",
    delivery: "text-to-speech",
  };
}
