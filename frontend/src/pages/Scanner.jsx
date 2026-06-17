import { Camera, FileText, Pill, ScanLine, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import Sidebar from "../components/Sidebar";
import { mateAIResponse } from "../services/mateAI";

const SCAN_MODES = [
  {
    id: "medicine",
    icon: <Pill size={22} />,
    label: "Medicine scanner",
    description: "Photograph a medicine box or blister pack. Mate will explain its uses, dose, and precautions.",
    prompt: (text) => `I scanned a medicine and the text on it says: "${text}". Please explain what this medicine is used for, the typical dose, precautions, and side effects in simple language.`,
    placeholder: "Or type the medicine name here...",
  },
  {
    id: "prescription",
    icon: <FileText size={22} />,
    label: "Prescription scanner",
    description: "Photograph your prescription. Mate will explain each medicine, its dose, and what it's for.",
    prompt: (text) => `I scanned a prescription and it contains the following text: "${text}". Please explain each medicine listed, what it is used for, and the dosage instructions in simple language.`,
    placeholder: "Or paste prescription text here...",
  },
  {
    id: "report",
    icon: <ScanLine size={22} />,
    label: "Medical report scanner",
    description: "Photograph your blood test or medical report. Mate will explain the values in plain language.",
    prompt: (text) => `I scanned a medical report and it contains the following text: "${text}". Please explain what these test results mean in simple, easy-to-understand language.`,
    placeholder: "Or paste report text here...",
  },
];

function useOCR() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");

  const extractTextFromImage = async (file) => {
    setIsProcessing(true);
    setError("");

    try {
      // Use the browser's built-in OCR via a canvas + experimental API if available
      if ("createImageBitmap" in window && typeof window.OcrEngine !== "undefined") {
        const bitmap = await createImageBitmap(file);
        const result = await window.OcrEngine.recognize(bitmap);
        return result.text || "";
      }

      // Fallback: draw image on canvas and use Tesseract if loaded, otherwise
      // return empty so the user types the text instead.
      if (typeof window.Tesseract !== "undefined") {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const img = await createImageBitmap(file);
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);

        const { data } = await window.Tesseract.recognize(canvas, "eng");
        return data.text || "";
      }

      // If no OCR engine available, return empty string so user types manually
      return "";
    } catch (err) {
      console.warn("[Scanner] OCR extraction failed:", err?.message || err);
      setError("Could not read the image automatically. Please type the text below.");
      return "";
    } finally {
      setIsProcessing(false);
    }
  };

  return { extractTextFromImage, isProcessing, error };
}

export default function Scanner({ theme, onToggleTheme }) {
  const [activeMode, setActiveMode] = useState("medicine");
  const [capturedImage, setCapturedImage] = useState(null);
  const [extractedText, setExtractedText] = useState("");
  const [manualText, setManualText] = useState("");
  const [mateResponse, setMateResponse] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const analyzeTimeoutRef = useRef(null);
  const objectUrlRef = useRef(null);

  const { extractTextFromImage, isProcessing, error: ocrError } = useOCR();

  const mode = SCAN_MODES.find((m) => m.id === activeMode);

  // Revoke any blob URL we created, and clear any pending analysis timer,
  // when the component unmounts. Previously every scanned image leaked its
  // blob URL (URL.createObjectURL was never paired with revokeObjectURL),
  // and the analyze timeout could fire setState after unmount.
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      if (analyzeTimeoutRef.current) {
        clearTimeout(analyzeTimeoutRef.current);
        analyzeTimeoutRef.current = null;
      }
    };
  }, []);

  const handleImageFile = async (file) => {
    if (!file) return;

    // Revoke the previous image's blob URL before creating a new one.
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;

    setCapturedImage(url);
    setMateResponse("");
    setExtractedText("");

    const text = await extractTextFromImage(file);
    setExtractedText(text);

    if (text.trim().length > 10) {
      analyzeText(text);
    }
  };

  const analyzeText = (text) => {
    const input = (text || manualText || extractedText).trim();
    if (!input) return;

    setIsAnalyzing(true);
    setMateResponse("");

    if (analyzeTimeoutRef.current) {
      clearTimeout(analyzeTimeoutRef.current);
    }

    analyzeTimeoutRef.current = setTimeout(() => {
      const prompt = mode.prompt(input);
      const response = mateAIResponse(prompt);
      setMateResponse(response);
      setIsAnalyzing(false);
      analyzeTimeoutRef.current = null;
    }, 600);
  };

  const reset = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    if (analyzeTimeoutRef.current) {
      clearTimeout(analyzeTimeoutRef.current);
      analyzeTimeoutRef.current = null;
    }
    setCapturedImage(null);
    setExtractedText("");
    setManualText("");
    setMateResponse("");
    setIsAnalyzing(false);
  };

  return (
    <div className="app-shell">
      <Sidebar theme={theme} onToggleTheme={onToggleTheme} />
      <main className="page">
        <header className="page-header">
          <div>
            <p className="eyebrow">AI-powered scanner</p>
            <h1>Health Scanner</h1>
            <p>Photograph a medicine, prescription, or medical report and Mate will explain it in simple language.</p>
          </div>
        </header>

        {/* Mode selector */}
        <div className="scanner-mode-row" role="tablist" aria-label="Scanner mode">
          {SCAN_MODES.map((m) => (
            <button
              key={m.id}
              className={`scanner-mode-btn ${activeMode === m.id ? "scanner-mode-active" : ""}`}
              type="button"
              role="tab"
              aria-selected={activeMode === m.id}
              onClick={() => { setActiveMode(m.id); reset(); }}
            >
              {m.icon}
              <span>{m.label}</span>
            </button>
          ))}
        </div>

        <div className="grid two-column">

          {/* Camera / upload panel */}
          <div className="card scanner-panel">
            <h2>{mode.icon} {mode.label}</h2>
            <p style={{ color: "var(--muted)", marginBottom: "1rem" }}>{mode.description}</p>

            {!capturedImage ? (
              <div className="scanner-drop-zone">
                <Camera size={48} style={{ color: "var(--primary)", marginBottom: "0.75rem" }} />
                <p>Take a photo or upload an image</p>
                <div className="button-row" style={{ justifyContent: "center", marginTop: "0.75rem" }}>
                  <button
                    className="primary-button"
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                  >
                    <Camera size={18} /> Open camera
                  </button>
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <FileText size={18} /> Upload image
                  </button>
                </div>

                {/* Hidden inputs */}
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  style={{ display: "none" }}
                  aria-hidden="true"
                  tabIndex={-1}
                  onChange={(e) => handleImageFile(e.target.files?.[0])}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  aria-hidden="true"
                  tabIndex={-1}
                  onChange={(e) => handleImageFile(e.target.files?.[0])}
                />
              </div>
            ) : (
              <div className="scanner-image-preview">
                <img src={capturedImage} alt="Scanned document" className="scanner-image" />
                <button className="icon-button scanner-clear-btn" type="button" onClick={reset} aria-label="Clear image">
                  <X size={18} />
                </button>
              </div>
            )}

            {isProcessing && (
              <p className="status" role="status" aria-live="polite" style={{ marginTop: "0.75rem" }}>
                Reading text from image...
              </p>
            )}

            {ocrError && (
              <p className="status error" role="alert" style={{ marginTop: "0.75rem" }}>{ocrError}</p>
            )}

            {extractedText && (
              <div className="field" style={{ marginTop: "0.75rem" }}>
                <label htmlFor="extractedText">Text found in image</label>
                <textarea
                  id="extractedText"
                  rows={4}
                  value={extractedText}
                  onChange={(e) => setExtractedText(e.target.value)}
                  style={{ width: "100%", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: "0.5rem", padding: "0.75rem", color: "var(--text)", resize: "vertical" }}
                />
              </div>
            )}

            {/* Manual text input */}
            <div className="field" style={{ marginTop: "0.75rem" }}>
              <label htmlFor="manualText">{mode.placeholder}</label>
              <textarea
                id="manualText"
                rows={3}
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
                placeholder={mode.placeholder}
                style={{ width: "100%", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: "0.5rem", padding: "0.75rem", color: "var(--text)", resize: "vertical" }}
              />
            </div>

            <button
              className="primary-button"
              type="button"
              style={{ marginTop: "0.75rem", width: "100%" }}
              onClick={() => analyzeText(extractedText || manualText)}
              disabled={isAnalyzing || (!extractedText.trim() && !manualText.trim())}
            >
              <ScanLine size={18} />
              {isAnalyzing ? "Mate is analysing..." : "Analyse with Mate"}
            </button>
          </div>

          {/* Mate response panel */}
          <div className="card scanner-response-panel">
            <h2>💚 Mate's explanation</h2>
            {!mateResponse && !isAnalyzing && (
              <div className="empty-state" style={{ minHeight: "16rem" }}>
                <ScanLine size={40} style={{ color: "var(--primary)", marginBottom: "0.75rem" }} />
                <p>Scan or type something and Mate will explain it here in simple, clear language.</p>
              </div>
            )}
            {isAnalyzing && (
              <div className="empty-state" style={{ minHeight: "16rem" }} role="status" aria-live="polite" aria-label="Mate is analysing">
                <div style={{ display: "flex", gap: "0.4rem" }}>
                  <span className="typing-dot" style={{ width: "0.6rem", height: "0.6rem", borderRadius: "50%", background: "var(--primary)", animation: "typing-bounce 1.2s ease-in-out infinite" }} />
                  <span className="typing-dot" style={{ width: "0.6rem", height: "0.6rem", borderRadius: "50%", background: "var(--primary)", animation: "typing-bounce 1.2s ease-in-out infinite", animationDelay: "0.18s" }} />
                  <span className="typing-dot" style={{ width: "0.6rem", height: "0.6rem", borderRadius: "50%", background: "var(--primary)", animation: "typing-bounce 1.2s ease-in-out infinite", animationDelay: "0.36s" }} />
                </div>
                <p style={{ marginTop: "0.75rem" }}>Mate is reading and analysing...</p>
              </div>
            )}
            {mateResponse && (
              <div className="scanner-mate-response" role="status" aria-live="polite">
                {mateResponse.split("\n").map((line, i) => {
                  if (!line.trim()) return <br key={i} />;
                  if (line.startsWith("**") && line.endsWith("**")) {
                    return <h3 key={i} style={{ color: "var(--primary-strong)", margin: "0.6rem 0 0.2rem" }}>{line.replace(/\*\*/g, "")}</h3>;
                  }
                  if (line.startsWith("• ") || line.startsWith("- ")) {
                    return <p key={i} style={{ margin: "0.2rem 0", paddingLeft: "1rem" }}>• {line.slice(2)}</p>;
                  }
                  return <p key={i} style={{ margin: "0.2rem 0" }}>{line.replace(/\*\*/g, "")}</p>;
                })}
              </div>
            )}
          </div>
        </div>

        <div className="card" style={{ marginTop: "1rem" }}>
          <p style={{ color: "var(--muted)", fontSize: "0.88rem" }}>
            ⚕️ HealMate Scanner is for educational purposes only. It does not replace a pharmacist or doctor. Always confirm medicine information with a qualified healthcare professional before taking any medicine.
          </p>
        </div>

      </main>
    </div>
  );
}