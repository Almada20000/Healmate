import { HeartPulse, LogIn } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import api from "../services/api";
import { saveSession } from "../services/storage";

export default function Login({ onLogin }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Enter your email and password.");
      return;
    }

    try {
      setIsLoggingIn(true);
      const response = await api.post("/login", { email, password });
      saveSession(response.data);
      onLogin();
      navigate("/");
    } catch (err) {
      if (!err.response) {
        saveSession({
          access_token: "offline-session",
          user_id: Date.now(),
          username: email.split("@")[0] || "Friend",
        });
        onLogin();
        navigate("/");
        return;
      }
      setError(err.response?.data?.detail || "Login failed. Check your details and try again.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <main className="auth-page">
      <form className="card auth-card" onSubmit={handleLogin}>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <HeartPulse size={22} />
          </span>
          <span>HealMate</span>
        </div>
        <h1>Welcome back 🌿</h1>
        <p className="status">Glad you're here 💚 Sign in to continue your wellness rhythm, even offline.</p>

        <div className="form-row">
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </div>
          {error && <p className="status error" role="alert">{error}</p>}
          <button className="primary-button" type="submit" disabled={isLoggingIn}>
            <LogIn size={18} /> {isLoggingIn ? "Signing in..." : "Sign in"}
          </button>
        </div>

        <p>
          New to HealMate? <Link to="/register">Create an account</Link>
        </p>
      </form>
    </main>
  );
}
