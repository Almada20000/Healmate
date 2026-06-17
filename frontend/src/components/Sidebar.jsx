import {
  Activity,
  BarChart3,
  Bell,
  HeartHandshake,
  HeartPulse,
  History,
  LogOut,
  Moon,
  ScanLine,
  Settings,
  ShieldAlert,
  Sparkles,
  Sun,
  UserRound,
} from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";

import { clearSession } from "../services/storage";

export default function Sidebar({ theme = "dark", onToggleTheme }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    clearSession();
    window.dispatchEvent(new Event("healmate:logout"));
    navigate("/login");
  };

  return (
    <aside className="sidebar" aria-label="Primary navigation">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">
          <HeartPulse size={22} />
        </span>
        <span>HealMate</span>
      </div>

      <nav className="nav-list">
        <NavLink className="nav-link" to="/" end>
          <HeartHandshake size={18} /> Mate
        </NavLink>
        <NavLink className="nav-link" to="/dashboard">
          <Activity size={18} /> Dashboard
        </NavLink>
        <NavLink className="nav-link" to="/wellness">
          <Sparkles size={18} /> Wellness
        </NavLink>
        <NavLink className="nav-link" to="/scanner">
          <ScanLine size={18} /> Scanner
        </NavLink>
        <NavLink className="nav-link" to="/analytics">
          <BarChart3 size={18} /> Weekly Reports
        </NavLink>
        <NavLink className="nav-link" to="/history">
          <History size={18} /> History
        </NavLink>
        <NavLink className="nav-link" to="/notifications">
          <Bell size={18} /> Notifications
        </NavLink>
        <NavLink className="nav-link" to="/profile">
          <UserRound size={18} /> Profile
        </NavLink>
        <NavLink className="nav-link" to="/settings">
          <Settings size={18} /> Settings
        </NavLink>
        <NavLink className="nav-link sos-nav-link" to="/sos">
          <ShieldAlert size={18} /> Emergency SOS
        </NavLink>
      </nav>

      <nav className="mobile-quick-links" aria-label="More options">
        <NavLink className="icon-button" to="/notifications" aria-label="Notifications">
          <Bell size={18} />
        </NavLink>
        <NavLink className="icon-button" to="/settings" aria-label="Settings">
          <Settings size={18} />
        </NavLink>
        <NavLink className="icon-button sos-icon" to="/sos" aria-label="Emergency SOS">
          <ShieldAlert size={18} />
        </NavLink>
      </nav>

      <div className="sidebar-footer">
        <button
          className="secondary-button"
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
        </button>
        <button className="ghost-button" type="button" onClick={handleLogout} aria-label="Logout">
          <LogOut size={18} /> <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}