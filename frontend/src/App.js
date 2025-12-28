import React, { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link,
  Navigate,
} from "react-router-dom";
import SignupForm from "./components/SignupForm.js";
import LoginForm from "./components/LoginForm.js";
import ProfilePage from "./components/ProfilePage.js";
import "./styles/main.css";
import "./styles/forms.css";
import { setAuthToken } from "./api/axiosInstance";
import { Zap, Menu, X } from "lucide-react";
import { jwtDecode } from "jwt-decode";

function isTokenValid(token) {
  if (!token) return false;
  try {
    const decoded = jwtDecode(token);
    if (!decoded.exp) return true;
    return decoded.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

function App() {
  const [authed, setAuthed] = useState(() => {
    const token = localStorage.getItem("access");
    return isTokenValid(token);
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleLoggedIn() {
    setAuthed(true);
  }

  function handleSignedUp() {
  }

  function handleLogout() {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    setAuthToken(null);
    setAuthed(false);
    // redirect to home/login
    window.location.href = "/";
  }

  useEffect(() => {
    const access = localStorage.getItem("access");
    if (isTokenValid(access)) setAuthToken(access);
    else {
      localStorage.removeItem("access");
      localStorage.removeItem("refresh");
      setAuthToken(null);
      setAuthed(false);
    }
  }, []);

  return (
    <Router>
      <div className="app-wrapper">
        <nav className="app-navbar">
          <div className="navbar-container">
            {/* Brand Section */}
            <div className="navbar-brand">
              <Link
                to="/"
                className="logo"
                onClick={() => setMobileMenuOpen(false)}
              >
                {/* Smaller Stylish Glowing Icon */}
                <div
                  style={{
                    width: "32px",
                    height: "32px",
                    background: "rgba(255, 255, 255, 0.12)",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    backdropFilter: "blur(10px)",
                    border: "1.5px solid rgba(255,255,255,0.25)",
                    marginRight: "-1px",
                  }}
                >
                  <Zap size={18} style={{ color: "white" }} />
                </div>

                <span className="logo-text" style={{ color:'white'}}>SocialHub</span>
              </Link>
            </div>

            {/* Mobile Toggle */}
            <button
              className="menu-toggle"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              title="Toggle menu"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>

            {/* Navigation Menu */}
            <ul className={`navbar-menu ${mobileMenuOpen ? "active" : ""}`}>
              <li>
                <Link
                  to="/"
                  className="nav-link"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Home
                </Link>
              </li>

              {!authed && (
                <>
                  <li>
                    <Link
                      to="/signup"
                      className="nav-link"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Sign Up
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/login"
                      className="nav-link"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Login
                    </Link>
                  </li>
                </>
              )}

              {authed && (
                <>
                  <li>
                    <Link
                      to="/profile"
                      className="nav-link"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Profile
                    </Link>
                  </li>
                  <li>
                    <Link
                      className="nav-link"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        handleLogout();
                      }}
                    >
                      Logout
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>
        </nav>

        <main className="app-main">
          <Routes>
            <Route
              path="/"
              element={
                <div className="welcome-hero">
                  <div className="welcome-container">
                    <div className="welcome-content">
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          marginBottom: "24px",
                        }}
                      >
                        <div
                          style={{
                            width: "80px",
                            height: "80px",
                            background: "rgba(255, 255, 255, 0.1)",
                            borderRadius: "50%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            backdropFilter: "blur(10px)",
                            border: "2px solid rgba(255, 255, 255, 0.2)",
                          }}
                        >
                          <Zap size={48} style={{ color: "white" }} />
                        </div>
                      </div>
                      <h1 className="welcome-title">Welcome to SocialHub</h1>
                      <p className="welcome-subtitle">
                        Connect, share, and engage with your community in
                        real-time
                      </p>
                      {!authed && (
                        <div className="welcome-actions">
                          <Link
                            to="/signup"
                            className="btn btn-primary btn-large"
                            style={{ color: "white", paddingRight: "24px" }}
                          >
                            Get Started
                          </Link>
                          <Link
                            to="/login"
                            className="btn btn-secondary btn-large"
                            style={{ color: "white" }}
                          >
                            Sign In
                          </Link>
                        </div>
                      )}
                      {authed && (
                        <div className="welcome-actions">
                          <Link
                            to="/profile"
                            className="btn btn-primary btn-large"
                          >
                            Go to Profile
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              }
            />

            <Route
              path="/signup"
              element={<SignupForm onSignedUp={handleSignedUp} />}
            />

            <Route
              path="/login"
              element={
                authed ? (
                  <Navigate to="/profile" />
                ) : (
                  <LoginForm onLoggedIn={handleLoggedIn} />
                )
              }
            />

            <Route
              path="/profile"
              element={
                authed ? (
                  <ProfilePage onLogout={handleLogout} />
                ) : (
                  <Navigate to="/login" />
                )
              }
            />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
