import { useEffect } from "react";

/**
 * HealMate accessibility hook.
 * Applies user preferences for font size and contrast, and respects the
 * device's system "reduce motion" preference. Reads from localStorage so
 * preferences persist across sessions.
 */
export function useAccessibility() {
  useEffect(() => {
    const stored = {
      fontSize: localStorage.getItem("healmate:a11y:fontSize") || "normal",
      contrast: localStorage.getItem("healmate:a11y:contrast") || "normal",
    };

    applyFontSize(stored.fontSize);
    applyContrast(stored.contrast);

    // Settings.jsx tells users HealMate "respects your device's system
    // reduced-motion preference automatically" — previously nothing in
    // JS actually set this, leaving it to chance whether CSS picked it up.
    // Mirror the OS preference onto a data attribute so CSS can target it
    // reliably and react if the user changes it mid-session.
    if (typeof window !== "undefined" && window.matchMedia) {
      const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

      const applyMotionPreference = (matches) => {
        document.documentElement.dataset.reducedMotion = matches ? "true" : "false";
      };

      applyMotionPreference(motionQuery.matches);

      const handleChange = (event) => applyMotionPreference(event.matches);

      if (typeof motionQuery.addEventListener === "function") {
        motionQuery.addEventListener("change", handleChange);
        return () => motionQuery.removeEventListener("change", handleChange);
      } else if (typeof motionQuery.addListener === "function") {
        // Safari < 14 / older WebViews
        motionQuery.addListener(handleChange);
        return () => motionQuery.removeListener(handleChange);
      }
    }
  }, []);
}

export function applyFontSize(size) {
  const map = { small: "14px", normal: "16px", large: "18px", xlarge: "20px" };
  document.documentElement.style.setProperty("--base-font-size", map[size] || "16px");
  try {
    localStorage.setItem("healmate:a11y:fontSize", size);
  } catch {
    // Storage unavailable — preference applies for this session only.
  }
}

export function applyContrast(mode) {
  document.documentElement.dataset.contrast = mode;
  try {
    localStorage.setItem("healmate:a11y:contrast", mode);
  } catch {
    // Storage unavailable — preference applies for this session only.
  }
}

export function getA11yPreferences() {
  return {
    fontSize: localStorage.getItem("healmate:a11y:fontSize") || "normal",
    contrast: localStorage.getItem("healmate:a11y:contrast") || "normal",
  };
}