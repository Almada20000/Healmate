import { Activity, HeartHandshake, ScanLine, ShieldAlert, Sparkles, UserRound } from "lucide-react";
import { NavLink } from "react-router-dom";

export default function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Bottom navigation">
      <NavLink className="bottom-nav-link" to="/" end>
        <HeartHandshake size={22} />
        <span>Mate</span>
      </NavLink>
      <NavLink className="bottom-nav-link" to="/dashboard">
        <Activity size={22} />
        <span>Home</span>
      </NavLink>
      <NavLink className="bottom-nav-link" to="/wellness">
        <Sparkles size={22} />
        <span>Wellness</span>
      </NavLink>
      <NavLink className="bottom-nav-link sos-bottom-link" to="/sos">
        <ShieldAlert size={22} />
        <span>SOS</span>
      </NavLink>
      <NavLink className="bottom-nav-link" to="/scanner">
        <ScanLine size={22} />
        <span>Scanner</span>
      </NavLink>
      <NavLink className="bottom-nav-link" to="/profile">
        <UserRound size={22} />
        <span>Profile</span>
      </NavLink>
    </nav>
  );
}