import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";

function safeGetStorageItem(key, fallback = null) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function safeSetStorageItem(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage failures; the app can still render with defaults.
  }
}

import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import Analytics from "./pages/Analytics";
import Mate from "./pages/Mate";
import History from "./pages/History";
import Notifications from "./pages/Notifications";
import Settings from "./pages/Settings";
import SOS from "./pages/SOS";
import Scanner from "./pages/Scanner";
import WellnessCompanion from "./pages/WellnessCompanion";
import ProtectedRoute from "./components/ProtectedRoute";
import BottomNav from "./components/BottomNav";
import OfflineBanner from "./components/OfflineBanner";
import { useAccessibility } from "./hooks/useAccessibility";

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);

  return null;
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(
    Boolean(safeGetStorageItem("healmate:user_id"))
  );
  const [theme, setTheme] = useState(
    safeGetStorageItem("healmate:theme", "dark")
  );

  // Apply saved accessibility preferences on every load
  useAccessibility();

  useEffect(() => {
    const handleLogout = () => setIsAuthenticated(false);
    window.addEventListener("healmate:logout", handleLogout);
    return () => window.removeEventListener("healmate:logout", handleLogout);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    safeSetStorageItem("healmate:theme", theme);
  }, [theme]);

  const pageProps = {
    theme,
    onToggleTheme: () => setTheme((t) => (t === "dark" ? "light" : "dark")),
  };

  return (
    <BrowserRouter>
      <ScrollToTop />
      {/* Skip link — allows keyboard/screen reader users to jump past navigation */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Routes>
        {isAuthenticated ? (
          <>
            <Route path="/" element={<ProtectedRoute><Mate {...pageProps} /></ProtectedRoute>} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard {...pageProps} /></ProtectedRoute>} />
            <Route path="/wellness" element={<ProtectedRoute><WellnessCompanion {...pageProps} /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile {...pageProps} /></ProtectedRoute>} />
            <Route path="/analytics" element={<ProtectedRoute><Analytics {...pageProps} /></ProtectedRoute>} />
            <Route path="/history" element={<ProtectedRoute><History {...pageProps} /></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute><Notifications {...pageProps} /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings {...pageProps} /></ProtectedRoute>} />
            <Route path="/sos" element={<ProtectedRoute><SOS {...pageProps} /></ProtectedRoute>} />
            <Route path="/scanner" element={<ProtectedRoute><Scanner {...pageProps} /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        ) : (
          <>
            <Route path="/login" element={<Login onLogin={() => setIsAuthenticated(true)} />} />
            <Route path="/register" element={<Register onRegister={() => setIsAuthenticated(true)} />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </>
        )}
      </Routes>

      {isAuthenticated && <OfflineBanner />}
      {isAuthenticated && <BottomNav />}
    </BrowserRouter>
  );
}

export default App;