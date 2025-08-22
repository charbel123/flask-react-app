// src/Sidebar.js
import React, { useState } from 'react';
import { Link } from 'react-router-dom';

function Sidebar() {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const toggleSettings = () => {
    setIsSettingsOpen(!isSettingsOpen);
  };

  return (
    <nav className="sidebar">
      <h2>مساعد SQL</h2> {/* SQL Assistant in Arabic */}
      <ul>
        <li>
          <Link to="/">المحادثة</Link> {/* Chatbot in Arabic */}
        </li>
        <li>
          <div className="dropdown">
            <a
              href="#settings" // Use a href to make it clickable but not navigate
              className="dropdown-toggle"
              onClick={toggleSettings}
              aria-expanded={isSettingsOpen ? "true" : "false"}
            >
              اعدادات {/* Settings in Arabic */}
              {/* Optional: Add an arrow icon for dropdown */}
              <span style={{ transform: isSettingsOpen ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.3s ease' }}>&#9666;</span> {/* Left-pointing triangle */}
            </a>
            <div className={`dropdown-content ${isSettingsOpen ? 'open' : ''}`}>
              <Link to="/sql-config" onClick={() => setIsSettingsOpen(false)}>إعدادات SQL</Link> {/* SQL Config in Arabic */}
              <Link to="/prompt-config" onClick={() => setIsSettingsOpen(false)}>موجه النظام</Link> {/* System Prompt in Arabic */}
              <Link to="/llm-config" onClick={() => setIsSettingsOpen(false)}>إعدادات نموذج اللغة</Link> {/* LLM Config in Arabic */}
            </div>
          </div>
        </li>
      </ul>
    </nav>
  );
}

export default Sidebar;