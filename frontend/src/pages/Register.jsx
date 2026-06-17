import { HeartPulse, UserPlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import api from "../services/api";
import { saveSession } from "../services/storage";

export default function Register({ onRegister }) {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const redirectTimeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (redirectTimeoutRef.current) clearTimeout(redirectTimeoutRef.current);
    };
  }, []);

  const handleRegister = async (event) => {
    event.preventDefault();
    setError("");
    setStatus("");

    if (!username || !email || password.length < 8) {
      setError("Use a username, valid email, and password of at least 8 characters.");
      return;
    }

    try {
      setIsSaving(true);
      const response = await api.post("/register", { username, email, password });
      saveSession({ access_token: "offline-session", user_id: response.data.id, username });
      onRegister?.();
      setStatus("Account created. Redirecting to your dashboard...");
      redirectTimeoutRef.current = window.setTimeout(() => navigate("/"), 700);
    } catch (err) {
      if (!err.response) {
        saveSession({ access_token: "offline-session", user_id: Date.now(), username });
        onRegister?.();
        setStatus("Offline profile created. Redirecting to your dashboard...");
        redirectTimeoutRef.current = window.setTimeout(() => navigate("/"), 700);
        return;
      }
      setError(err.response?.data?.detail || "Could not create your account. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="auth-page">
      <form className="card auth-card" onSubmit={handleRegister}>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <HeartPulse size={22} />
          </span>
          <span>HealMate</span>
        </div>
        <h1>Create account</h1>
        <p className="status">Small habits. Big results. Your data is stored locally first and synced when the API is available.</p>

        <div className="form-row">
          <div className="field">
            <label htmlFor="username">Username</label>
            <input id="username" type="text" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </div>
          {error && <p className="status error" role="alert">{error}</p>}
          {status && <p className="status success" role="status">{status}</p>}
          <button className="primary-button" type="submit" disabled={isSaving}>
            <UserPlus size={18} /> {isSaving ? "Creating..." : "Create account"}
          </button>
        </div>

        <p>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </main>
  );
}