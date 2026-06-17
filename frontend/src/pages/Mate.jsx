import {
  Activity,
  Droplets,
  FileText,
  HeartHandshake,
  HeartPulse,
  Mic,
  Moon,
  Pill,
  Play,
  Send,
  Sparkles,
  StopCircle,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";

import Sidebar from "../components/Sidebar";
import { getInsights, MEDICAL_DISCLAIMER } from "../services/healthMetrics";
import { clearContext, mateAIResponseWithContext } from "../services/mateAI.js";
import { buildMorningBriefing, playMorningBriefing, stopMorningBriefing, wasBriefingPlayedToday } from "../services/morningBriefing";
import { getDayEntry, getGoals, getReminders, getSession } from "../services/storage";
import { speak, stopSpeaking } from "../services/voice";

const QUICK_ACTIONS = [
  { id: "medicine", icon: <Pill size={18} />, label: "Explain a medicine", prompt: "Can you explain how medicines work? Tell me about paracetamol as an example." },
  { id: "symptoms", icon: <HeartPulse size={18} />, label: "Check symptoms", prompt: "I have some symptoms I'd like to understand. I have a headache and feel tired — can you help?" },
  { id: "report", icon: <FileText size={18} />, label: "Explain a report", prompt: "Can you help me understand common blood test results like haemoglobin, glucose, and cholesterol in simple language?" },
  { id: "nutrition", icon: <Activity size={18} />, label: "Nutrition and diet", prompt: "Can you give me practical advice about nutrition and healthy eating?" },
  { id: "sleep", icon: <Moon size={18} />, label: "Sleep advice", prompt: "I have trouble sleeping. Can you give me tips to improve my sleep quality?" },
  { id: "hydration", icon: <Droplets size={18} />, label: "Hydration tips", prompt: "Can you explain how much water I should drink and give me practical tips to stay hydrated?" },
];

// Speech recognition setup
const SpeechRecognition = typeof window !== "undefined"
  ? (window.SpeechRecognition || window.webkitSpeechRecognition)
  : null;

function BriefingCard({ briefing, onReplay, isPlaying, onStop }) {
  if (!briefing) return null;
  return (
    <div className="card briefing-card" aria-label="Morning health briefing">
      <div className="briefing-header">
        <span className="briefing-icon" aria-hidden="true">🌅</span>
        <div>
          <h3>Morning health briefing</h3>
          <p className="briefing-meta">Based on your sleep, steps, and hydration</p>
        </div>
        <div className="button-row" style={{ marginLeft: "auto" }}>
          {isPlaying ? (
            <button className="icon-button" type="button" onClick={onStop} aria-label="Stop briefing">
              <StopCircle size={18} />
            </button>
          ) : (
            <button className="icon-button" type="button" onClick={onReplay} aria-label="Replay briefing">
              <Play size={18} />
            </button>
          )}
        </div>
      </div>
      <ul className="briefing-lines" aria-live="polite">
        {briefing.lines.map((line, i) => (
          <li key={i} className="briefing-line">{line}</li>
        ))}
      </ul>
    </div>
  );
}

function QuickActionBar({ onSelect }) {
  return (
    <div className="quick-actions" aria-label="Quick health topics" role="toolbar">
      {QUICK_ACTIONS.map((action) => (
        <button
          key={action.id}
          className="quick-action-btn"
          type="button"
          onClick={() => onSelect(action.prompt)}
          aria-label={action.label}
        >
          {action.icon}
          <span>{action.label}</span>
        </button>
      ))}
    </div>
  );
}

function ChatBubble({ item, onSpeak, isSpeaking }) {
  const isUser = item.role === "you";
  return (
    <div className={`chat-bubble-wrap ${isUser ? "chat-user" : "chat-mate"}`}>
      {!isUser && (
        <span className="chat-avatar" aria-hidden="true">
          <HeartHandshake size={16} />
        </span>
      )}
      <div className={`chat-bubble ${isUser ? "bubble-user" : "bubble-mate"}`}>
        {isUser ? (
          <p>{item.text}</p>
        ) : (
          <div className="bubble-markdown">
            <ReactMarkdown>{item.text}</ReactMarkdown>
          </div>
        )}
        {!isUser && (
          <button
            className="ghost-button bubble-speak"
            type="button"
            onClick={() => onSpeak(item.text)}
            aria-label={isSpeaking ? "Stop reading" : "Read message aloud"}
          >
            {isSpeaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
            {isSpeaking ? "Stop" : "Read aloud"}
          </button>
        )}
      </div>
    </div>
  );
}

function VoiceInputButton({ isListening, onToggle, hasRecognition }) {
  if (!hasRecognition) return null;
  return (
    <button
      className={"icon-button" + (isListening ? " listening" : "")}
      type="button"
      onClick={onToggle}
      aria-label={isListening ? "Stop listening" : "Speak your question"}
      title={isListening ? "Tap to stop" : "Tap to speak"}
    >
      {isListening ? <StopCircle size={20} /> : <Mic size={20} />}
    </button>
  );
}

export default function Mate({ theme, onToggleTheme }) {
  const { username } = getSession();
  const entry = getDayEntry();
  const goals = getGoals();
  const reminders = getReminders();

  const [message, setMessage] = useState("");
  const [conversation, setConversation] = useState([]);
  const [briefing] = useState(() => buildMorningBriefing());
  const [isBriefingPlaying, setIsBriefingPlaying] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isMateTyping, setIsMateTyping] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState(null);
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(
    () => reminders.voice_reminders_enabled ?? true
  );
  const [interimTranscript, setInterimTranscript] = useState("");

  const chatEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const textareaRef = useRef(null);
  const suggestions = getInsights(entry, goals);

  // Auto-scroll to latest message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation, isMateTyping]);

  // Morning briefing on mount
  useEffect(() => {
    let cancelled = false;

    if (reminders.morning_briefing_enabled && !wasBriefingPlayedToday()) {
      const timer = window.setTimeout(() => {
        if (cancelled) return;
        setIsBriefingPlaying(true);
        playMorningBriefing().finally(() => {
          if (!cancelled) setIsBriefingPlaying(false);
        });
      }, 0);

      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }

    return () => {
      cancelled = true;
    };
  }, [reminders.morning_briefing_enabled]);

  const handleReplayBriefing = async () => {
    if (isBriefingPlaying) return;
    setIsBriefingPlaying(true);
    await playMorningBriefing({ force: true });
    setIsBriefingPlaying(false);
  };

  const handleStopBriefing = () => {
    stopMorningBriefing();
    setIsBriefingPlaying(false);
  };

  // Send a message and get Mate's response
  const sendMessage = useCallback(
    async (text) => {
      const prompt = (text || message).trim();
      if (!prompt) return;

      // Add user message
      setConversation((items) => [...items, { role: "you", text: prompt }]);
      setMessage("");
      setInterimTranscript("");
      setIsMateTyping(true);

      // Stop any current voice output
      if (speakingIndex !== null) {
        await stopSpeaking();
        setSpeakingIndex(null);
      }

      // Small delay so typing animation is visible
      await new Promise((resolve) => setTimeout(resolve, 550));

      // Get context-aware AI response
      const answer = mateAIResponseWithContext(prompt);

      setConversation((items) => {
        const newItems = [...items, { role: "mate", text: answer }];
        const newIndex = newItems.length - 1;

        // Auto-speak Mate's reply if voice replies are enabled
        if (voiceReplyEnabled) {
          // Strip markdown for cleaner speech
          const spokenText = answer
            .replace(/\*\*/g, "")
            .replace(/\*/g, "")
            .replace(/#{1,3} /g, "")
            .replace(/⚕️.*$/m, "")
            .replace(/---/g, "")
            .replace(/💊|🩺|🚨|💚|🌿|💧|🏃|🌙|📊|📋|🥗|💡/g, "")
            .trim();

          setSpeakingIndex(newIndex);
          speak(spokenText, { rate: 0.92, pitch: 1, volume: 1 }).then(() => {
            setSpeakingIndex(null);
          });
        }

        return newItems;
      });

      setIsMateTyping(false);
    },
    [message, voiceReplyEnabled, speakingIndex]
  );

  // Read a specific bubble aloud (or stop if already speaking)
  const handleSpeak = async (text, index) => {
    if (speakingIndex === index) {
      await stopSpeaking();
      setSpeakingIndex(null);
      return;
    }
    if (speakingIndex !== null) {
      await stopSpeaking();
    }
    const clean = text
      .replace(/\*\*/g, "")
      .replace(/\*/g, "")
      .replace(/#{1,3} /g, "")
      .replace(/⚕️.*$/m, "")
      .replace(/---/g, "")
      .replace(/💊|🩺|🚨|💚|🌿|💧|🏃|🌙|📊|📋|🥗|💡/g, "")
      .trim();
    setSpeakingIndex(index);
    await speak(clean, { rate: 0.92, pitch: 1, volume: 1 });
    setSpeakingIndex(null);
  };

  // Voice input — with interim transcript display
  const toggleVoiceInput = useCallback(() => {
    if (!SpeechRecognition) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = true; // Show what's being heard in real-time
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    recognition.onstart = () => {
      setIsListening(true);
      setInterimTranscript("");
    };

    recognition.onresult = (event) => {
      let interim = "";
      let final = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          final += event.results[i][0].transcript;
        } else {
          interim += event.results[i][0].transcript;
        }
      }

      if (interim) setInterimTranscript(interim);

      if (final) {
        setMessage(final);
        setInterimTranscript("");
        setIsListening(false);
        // Auto-send after a short pause so user can see what was captured
        setTimeout(() => {
          sendMessage(final);
        }, 600);
      }
    };

    recognition.onerror = (event) => {
      console.warn("Speech recognition error:", event.error);
      setIsListening(false);
      setInterimTranscript("");
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [isListening, sendMessage]);

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  const handleClearChat = () => {
    setConversation([]);
    clearContext();
    stopSpeaking();
    setSpeakingIndex(null);
    setMessage("");
    setInterimTranscript("");
  };

  const hour = new Date().getHours();
  const timeGreeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="app-shell">
      <Sidebar theme={theme} onToggleTheme={onToggleTheme} />
      <main className="page mate-page" id="main-content" tabIndex={-1}>

        {/* Hero greeting */}
        <header className="mate-hero">
          <span className="mate-hero-icon" aria-hidden="true">
            <HeartHandshake size={36} />
          </span>
          <div style={{ flex: 1 }}>
            <p className="eyebrow">Your AI health companion</p>
            <h1 className="mate-title">{timeGreeting}, {username} 🌿</h1>
            <p className="mate-subtitle">
              I'm Mate — your personal health companion. I'm here to help you understand medicines, symptoms, reports, sleep, nutrition, and your overall wellness. Ask me anything.
            </p>
          </div>
        </header>

        {/* Morning briefing */}
        <BriefingCard
          briefing={briefing}
          onReplay={handleReplayBriefing}
          isPlaying={isBriefingPlaying}
          onStop={handleStopBriefing}
        />

        {/* Quick actions */}
        <QuickActionBar onSelect={sendMessage} />

        {/* Chat area */}
        <section className="card mate-chat-card" aria-label="Conversation with HealMate Mate">

          {/* Chat toolbar */}
          <div className="mate-chat-toolbar">
            <span className="mate-chat-label">
              <HeartHandshake size={14} /> Mate
              {conversation.length > 0 && (
                <span className="mate-turn-count">{Math.floor(conversation.length / 2)} exchange{Math.floor(conversation.length / 2) !== 1 ? "s" : ""}</span>
              )}
            </span>
            <div className="mate-toolbar-actions">
              <button
                className={"icon-button mate-voice-toggle" + (voiceReplyEnabled ? " voice-on" : "")}
                type="button"
                onClick={() => setVoiceReplyEnabled((v) => !v)}
                aria-label={voiceReplyEnabled ? "Disable voice replies" : "Enable voice replies"}
                title={voiceReplyEnabled ? "Voice replies on — tap to mute" : "Voice replies off — tap to enable"}
              >
                {voiceReplyEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
              {conversation.length > 0 && (
                <button
                  className="icon-button"
                  type="button"
                  onClick={handleClearChat}
                  aria-label="Clear conversation"
                  title="Clear conversation and start fresh"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          </div>

          {/* Messages */}
          <div
            className="mate-chat-scroll"
            aria-live="polite"
            aria-label="Chat messages"
            role="log"
          >
            {conversation.length === 0 && !isMateTyping && (
              <div className="empty-state mate-empty">
                <HeartHandshake size={40} style={{ color: "var(--primary)", marginBottom: "0.75rem" }} aria-hidden="true" />
                <p>
                  Glad you're here 💚 Ask me anything about your health — medicines, symptoms, sleep, nutrition, reports, or how your day is going. I remember what we've talked about in this conversation so we can have a natural back-and-forth.
                </p>
                {SpeechRecognition && (
                  <p style={{ marginTop: "0.5rem", color: "var(--muted)", fontSize: "0.88rem" }}>
                    You can also tap the 🎤 microphone to speak your question and I'll reply by voice.
                  </p>
                )}
              </div>
            )}

            {conversation.map((item, index) => (
              <ChatBubble
                key={index}
                item={item}
                onSpeak={(text) => handleSpeak(text, index)}
                isSpeaking={speakingIndex === index}
              />
            ))}

            {isMateTyping && (
              <div className="chat-bubble-wrap chat-mate" aria-label="Mate is typing">
                <span className="chat-avatar" aria-hidden="true">
                  <HeartHandshake size={16} />
                </span>
                <div className="chat-bubble bubble-mate bubble-typing">
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                </div>
              </div>
            )}

            <div ref={chatEndRef} aria-hidden="true" />
          </div>

          {/* Voice listening indicator */}
          {isListening && (
            <div className="mate-listening-bar" role="status" aria-live="polite">
              <span className="listening-dot" aria-hidden="true" />
              <span className="listening-dot" aria-hidden="true" />
              <span className="listening-dot" aria-hidden="true" />
              <span className="listening-text">
                {interimTranscript ? `"${interimTranscript}"` : "Listening… speak your question"}
              </span>
            </div>
          )}

          {/* Input area */}
          <div className="mate-input-row">
            <textarea
              ref={textareaRef}
              className="mate-input"
              rows={2}
              value={isListening ? interimTranscript || "" : message}
              onChange={(event) => {
                if (!isListening) setMessage(event.target.value);
              }}
              onKeyDown={handleKeyDown}
              placeholder={
                isListening
                  ? "Listening… speak now"
                  : "Type a health question, or tap 🎤 to speak…"
              }
              aria-label="Your message to HealMate Mate"
              disabled={isListening}
            />
            <div className="mate-input-buttons">
              <VoiceInputButton
                isListening={isListening}
                onToggle={toggleVoiceInput}
                hasRecognition={Boolean(SpeechRecognition)}
              />
              <button
                className="primary-button"
                type="button"
                onClick={() => sendMessage()}
                disabled={!message.trim() || isListening}
                aria-label="Send message"
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        </section>

        {/* Insights + about */}
        <section className="grid two-column mate-bottom-grid">
          <div className="card">
            <h2><Sparkles size={18} /> Today's insights</h2>
            <ul className="insight-list" role="list">
              {suggestions.map((s) => (
                <li
                  className="insight-item insight-clickable"
                  key={s}
                  onClick={() => sendMessage(s)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === "Enter" && sendMessage(s)}
                  aria-label={"Ask Mate: " + s}
                >
                  {s}
                </li>
              ))}
            </ul>
          </div>
          <div className="card">
            <h2>About Mate</h2>
            <p style={{ color: "var(--muted)", marginBottom: "0.75rem" }}>
              Mate remembers your conversation and asks follow-up questions to understand you better. You can speak your questions and Mate can reply by voice. Ask about medicines, symptoms, reports, nutrition, sleep, hydration, first aid, and more.
            </p>
            <p className="status" style={{ fontSize: "0.82rem" }}>{MEDICAL_DISCLAIMER}</p>
          </div>
        </section>

      </main>
    </div>
  );
}
