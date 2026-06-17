import {
  AlertTriangle,
  Heart,
  MapPin,
  Phone,
  Plus,
  ShieldAlert,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import Sidebar from "../components/Sidebar";

const EMERGENCY_NUMBERS = [
  { country: "India", police: "100", ambulance: "102", fire: "101", unified: "112", flag: "🇮🇳" },
  { country: "USA / Canada", police: "911", ambulance: "911", fire: "911", unified: "911", flag: "🇺🇸" },
  { country: "UK", police: "999", ambulance: "999", fire: "999", unified: "999", flag: "🇬🇧" },
  { country: "Europe", police: "112", ambulance: "112", fire: "112", unified: "112", flag: "🇪🇺" },
  { country: "Australia", police: "000", ambulance: "000", fire: "000", unified: "000", flag: "🇦🇺" },
];

const FIRST_AID_TIPS = [
  {
    id: "heart",
    icon: "❤️",
    title: "Heart attack",
    signs: "Chest pain, pain in arm or jaw, shortness of breath, sweating, nausea.",
    action: "Call emergency services immediately. Help person sit or lie comfortably. Loosen tight clothing. If not allergic and available, give 300mg aspirin to chew. Be ready to perform CPR.",
  },
  {
    id: "stroke",
    icon: "🧠",
    title: "Stroke — remember FAST",
    signs: "Face drooping, Arm weakness, Speech difficulty, Time to call emergency services.",
    action: "Call emergency services immediately. Note exact time symptoms started. Do not give food or water. If unconscious, recovery position.",
  },
  {
    id: "choking",
    icon: "🫁",
    title: "Choking",
    signs: "Cannot speak, cough, or breathe. Hands at throat.",
    action: "Encourage coughing. Give 5 firm back blows between shoulder blades. If not resolved, give 5 abdominal thrusts (Heimlich). Alternate until resolved or person loses consciousness.",
  },
  {
    id: "bleeding",
    icon: "🩸",
    title: "Severe bleeding",
    signs: "Heavy blood loss that does not slow down.",
    action: "Apply firm pressure with clean cloth. Keep pressure for 10+ minutes. Do not remove cloth — add more on top. Elevate the injury above heart level if possible.",
  },
  {
    id: "burns",
    icon: "🔥",
    title: "Burns",
    signs: "Skin redness, blistering, charring.",
    action: "Cool with running water for 20 minutes. Do not use ice, butter, or toothpaste. Cover loosely with clean cling film or cloth. Seek emergency care for large or deep burns.",
  },
  {
    id: "allergic",
    icon: "⚠️",
    title: "Severe allergic reaction",
    signs: "Swelling of throat or lips, difficulty breathing, hives, dizziness, rapid heartbeat.",
    action: "Call emergency services immediately. If person has an EpiPen, use it now. Help them sit upright. If unconscious and not breathing, begin CPR.",
  },
];

const CONTACTS_KEY = "healmate:sos:contacts";
const MEDICAL_INFO_KEY = "healmate:sos:medicalInfo";

function loadContacts() {
  try {
    return JSON.parse(localStorage.getItem(CONTACTS_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveContacts(contacts) {
  try {
    localStorage.setItem(CONTACTS_KEY, JSON.stringify(contacts));
  } catch (error) {
    console.warn("[SOS] Failed to save emergency contacts:", error?.message || error);
  }
}

function loadMedicalInfo() {
  try {
    return JSON.parse(localStorage.getItem(MEDICAL_INFO_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveMedicalInfo(info) {
  try {
    localStorage.setItem(MEDICAL_INFO_KEY, JSON.stringify(info));
  } catch (error) {
    console.warn("[SOS] Failed to save medical info:", error?.message || error);
  }
}

function MapsLink({ lat, lng }) {
  const url = "https://maps.google.com/?q=" + lat + "," + lng;

return (
  <a
    href={url}
    target="_blank"
    rel="noopener noreferrer"
    className="secondary-button"
    style={{ marginTop: "0.6rem", display: "inline-flex" }}
  >
    <MapPin size={16} /> Open in Google Maps
  </a>
);
}

export default function SOS({ theme, onToggleTheme }) {
  const [contacts, setContacts] = useState(loadContacts);
  const [medicalInfo, setMedicalInfo] = useState(loadMedicalInfo);
  const [newContact, setNewContact] = useState({ name: "", phone: "", relation: "" });
  const [showAddContact, setShowAddContact] = useState(false);
  const [location, setLocation] = useState(null);
  const [locationError, setLocationError] = useState("");
  const [activeTip, setActiveTip] = useState(null);
  const [selectedCountry, setSelectedCountry] = useState(0);
  const [sosActivated, setSosActivated] = useState(false);

  const sosTimeoutRef = useRef(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (sosTimeoutRef.current) clearTimeout(sosTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    saveContacts(contacts);
  }, [contacts]);

  useEffect(() => {
    saveMedicalInfo(medicalInfo);
  }, [medicalInfo]);

  const getLocation = () => {
    setLocationError("");
    if (!navigator.geolocation) {
      setLocationError("Location not available on this device.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!isMountedRef.current) return;
        setLocation({
          lat: pos.coords.latitude.toFixed(5),
          lng: pos.coords.longitude.toFixed(5),
          accuracy: Math.round(pos.coords.accuracy),
        });
      },
      () => {
        if (!isMountedRef.current) return;
        setLocationError("Could not get location. Please enable location access.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleSOS = () => {
    setSosActivated(true);
    getLocation();
    if (sosTimeoutRef.current) clearTimeout(sosTimeoutRef.current);
    sosTimeoutRef.current = setTimeout(() => {
      if (isMountedRef.current) setSosActivated(false);
    }, 4000);
  };

  const addContact = () => {
    if (!newContact.name || !newContact.phone) return;
    setContacts((c) => [...c, { ...newContact, id: Date.now() }]);
    setNewContact({ name: "", phone: "", relation: "" });
    setShowAddContact(false);
  };

  const removeContact = (id) => {
    setContacts((c) => c.filter((contact) => contact.id !== id));
  };

  const current = EMERGENCY_NUMBERS[selectedCountry];

  return (
    <div className="app-shell">
      <Sidebar theme={theme} onToggleTheme={onToggleTheme} />
      <main className="page sos-page">

        <header className="page-header">
          <div>
            <p className="eyebrow" style={{ color: "var(--danger)" }}>Emergency</p>
            <h1>Emergency SOS</h1>
            <p>Quick access to emergency services, first aid guides, and your emergency contacts.</p>
          </div>
        </header>

        {/* Big SOS button */}
        <section className="sos-hero-section">
          <button
            className={`sos-big-button ${sosActivated ? "sos-activated" : ""}`}
            type="button"
            onClick={handleSOS}
            aria-label="Activate emergency SOS"
          >
            <ShieldAlert size={48} />
            <span>{sosActivated ? "SOS Activated" : "SOS"}</span>
          </button>
          <p className="sos-hint">
            Press SOS to get your location and quickly reach emergency services.
          </p>
        </section>

        {/* Location */}
        {(location || locationError) && (
          <div className={`card sos-location-card ${locationError ? "status error" : ""}`} role="status" aria-live="polite">
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <MapPin
                size={18}
                style={{ color: location ? "var(--primary)" : "var(--danger)" }}
                aria-hidden="true"
              />
              {location ? (
                <span>
                  Your location: <strong>{location.lat}, {location.lng}</strong>
                  {" "}(±{location.accuracy}m accuracy)
                </span>
              ) : (
                <span>{locationError}</span>
              )}
            </div>

            {location && <MapsLink lat={location.lat} lng={location.lng} />}
          </div>
        )}

        <div className="grid two-column">

          {/* Emergency numbers */}
          <div className="card">
            <h2><Phone size={18} /> Emergency numbers</h2>
            <div className="field" style={{ marginBottom: "0.75rem" }}>
              <label htmlFor="sosCountry" className="sr-only">Country</label>
              <select
                id="sosCountry"
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(Number(e.target.value))}
                style={{ width: "100%", border: "1px solid var(--border)", borderRadius: "0.5rem", padding: "0.75rem", background: "var(--surface-3)", color: "var(--text)" }}
              >
                {EMERGENCY_NUMBERS.map((n, i) => (
                  <option key={n.country} value={i}>{n.flag} {n.country}</option>
                ))}
              </select>
            </div>
            <div className="grid" style={{ gap: "0.5rem" }}>
              <a href={`tel:${current.unified}`} className="sos-call-button sos-call-primary">
                <Phone size={20} /> Call {current.unified} (Emergency)
              </a>
              <a href={`tel:${current.ambulance}`} className="sos-call-button">
                ❤️ Ambulance — {current.ambulance}
              </a>
              <a href={`tel:${current.police}`} className="sos-call-button">
                🚔 Police — {current.police}
              </a>
              <a href={`tel:${current.fire}`} className="sos-call-button">
                🚒 Fire — {current.fire}
              </a>
            </div>
          </div>

          {/* Medical info card */}
          <div className="card form-row">
            <h2><Heart size={18} /> My medical info</h2>
            <p style={{ color: "var(--muted)", marginBottom: "0.5rem", fontSize: "0.88rem" }}>
              Saved on-device only. Share this with emergency responders if needed.
            </p>
            {[
              { key: "bloodGroup", label: "Blood group", placeholder: "e.g. A+" },
              { key: "allergies", label: "Allergies", placeholder: "e.g. Penicillin, Peanuts" },
              { key: "conditions", label: "Medical conditions", placeholder: "e.g. Diabetes, Asthma" },
              { key: "medicines", label: "Current medicines", placeholder: "e.g. Metformin 500mg" },
              { key: "doctorName", label: "Doctor's name", placeholder: "e.g. Dr. Sharma" },
              { key: "doctorPhone", label: "Doctor's phone", placeholder: "e.g. +91 98765 43210" },
            ].map(({ key, label, placeholder }) => (
              <div className="field" key={key}>
                <label htmlFor={`sos-${key}`}>{label}</label>
                <input
                  id={`sos-${key}`}
                  type="text"
                  placeholder={placeholder}
                  value={medicalInfo[key] || ""}
                  onChange={(e) => setMedicalInfo((m) => ({ ...m, [key]: e.target.value }))}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Emergency contacts */}
        <div className="card" style={{ marginTop: "1rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
            <h2 style={{ margin: 0 }}><UserRound size={18} /> Emergency contacts</h2>
            <button className="secondary-button" type="button" onClick={() => setShowAddContact((v) => !v)}>
              {showAddContact ? <X size={16} /> : <Plus size={16} />}
              {showAddContact ? "Cancel" : "Add contact"}
            </button>
          </div>

          {showAddContact && (
            <div className="card form-row" style={{ background: "var(--surface-2)", marginBottom: "0.75rem" }}>
              <div className="grid" style={{ gridTemplateColumns: "1fr 1fr 1fr auto", gap: "0.5rem", alignItems: "end" }}>
                <div className="field">
                  <label htmlFor="sosContactName">Name</label>
                  <input id="sosContactName" type="text" placeholder="e.g. Mom" value={newContact.name} onChange={(e) => setNewContact((c) => ({ ...c, name: e.target.value }))} />
                </div>
                <div className="field">
                  <label htmlFor="sosContactPhone">Phone</label>
                  <input id="sosContactPhone" type="tel" placeholder="+91 98765 43210" value={newContact.phone} onChange={(e) => setNewContact((c) => ({ ...c, phone: e.target.value }))} />
                </div>
                <div className="field">
                  <label htmlFor="sosContactRelation">Relation</label>
                  <input id="sosContactRelation" type="text" placeholder="e.g. Mother" value={newContact.relation} onChange={(e) => setNewContact((c) => ({ ...c, relation: e.target.value }))} />
                </div>
                <button className="primary-button" type="button" onClick={addContact} disabled={!newContact.name || !newContact.phone} style={{ marginBottom: "0" }}>Save</button>
              </div>
            </div>
          )}

          {contacts.length === 0 ? (
            <div className="empty-state">
              <p>No emergency contacts yet. Add someone you trust.</p>
            </div>
          ) : (
            <div className="grid" style={{ gap: "0.5rem" }}>
              {contacts.map((contact) => (
                <div key={contact.id} className="sos-contact-row">
                  <div className="sos-contact-avatar" aria-hidden="true">
                    {contact.name.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ flex: 1 }}>
                    <strong>{contact.name}</strong>
                    {contact.relation && <span style={{ color: "var(--muted)", marginLeft: "0.5rem", fontSize: "0.85rem" }}>{contact.relation}</span>}
                    <p style={{ margin: "0.1rem 0 0", color: "var(--muted)", fontSize: "0.88rem" }}>{contact.phone}</p>
                  </div>
                  <a href={`tel:${contact.phone}`} className="primary-button" style={{ padding: "0.5rem 0.75rem" }} aria-label={`Call ${contact.name}`}>
                    <Phone size={16} />
                  </a>
                  <button className="ghost-button" type="button" onClick={() => removeContact(contact.id)} style={{ padding: "0.5rem" }} aria-label={`Remove ${contact.name}`}>
                    <Trash2 size={16} style={{ color: "var(--danger)" }} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* First aid guides */}
        <div className="card" style={{ marginTop: "1rem" }}>
          <h2><AlertTriangle size={18} /> Quick first aid guides</h2>
          <p style={{ color: "var(--muted)", marginBottom: "0.75rem" }}>
            Tap any emergency to see step-by-step first aid guidance.
          </p>
          <div className="sos-tips-grid">
            {FIRST_AID_TIPS.map((tip) => (
              <div key={tip.id}>
                <button
                  className={`sos-tip-card ${activeTip === tip.id ? "sos-tip-active" : ""}`}
                  type="button"
                  aria-expanded={activeTip === tip.id}
                  onClick={() => setActiveTip(activeTip === tip.id ? null : tip.id)}
                >
                  <span className="sos-tip-icon" aria-hidden="true">{tip.icon}</span>
                  <span>{tip.title}</span>
                </button>
                {activeTip === tip.id && (
                  <div className="sos-tip-detail card">
                    <p><strong>Signs:</strong> {tip.signs}</p>
                    <p style={{ marginTop: "0.5rem" }}><strong>What to do:</strong> {tip.action}</p>
                    <p style={{ marginTop: "0.5rem", color: "var(--danger)", fontWeight: 700 }}>
                      ⚠️ Always call emergency services first for life-threatening situations.
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

      </main>
    </div>
  );
}