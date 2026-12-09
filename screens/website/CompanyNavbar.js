import React, { useEffect, useRef, useState } from "react";
import { Image } from "react-native";
import Ionicons from "./WebsiteIcon";
import "./CompanyNavbar.css";

const logo = require("../../assets/images/PopTree_logo.png");
const primaryPages = ["Home", "About", "Platform", "How It Works", "Marketplace", "Contact"];
const morePages = ["Roles", "Technology", "Ecosystem", "App"];

export default function CompanyNavbar({ page, onNavigate }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef(null);
  const toggleRef = useRef(null);
  const moreRef = useRef(null);

  const closeMenu = () => {
    setMenuOpen(false);
    if (moreRef.current) moreRef.current.open = false;
  };

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1120px)");
    const onEscape = (event) => {
      if (event.key !== "Escape") return;
      const moreWasOpen = moreRef.current?.open;
      closeMenu();
      if (desktop.matches && moreWasOpen) {
        moreRef.current.querySelector("summary").focus();
      } else if (!desktop.matches && headerRef.current.contains(document.activeElement)) {
        toggleRef.current.focus();
      }
    };
    const onOutside = (event) => {
      if (!headerRef.current?.contains(event.target)) closeMenu();
    };
    desktop.addEventListener("change", closeMenu);
    document.addEventListener("keydown", onEscape);
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("focusin", onOutside);
    return () => {
      desktop.removeEventListener("change", closeMenu);
      document.removeEventListener("keydown", onEscape);
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("focusin", onOutside);
    };
  }, []);

  const navigate = (nextPage) => {
    closeMenu();
    onNavigate(nextPage);
    if (window.matchMedia("(max-width: 1119px)").matches) toggleRef.current.focus();
  };
  const pageButton = (item) => (
    <button key={item} type="button" className="company-nav-link"
      aria-current={page === item ? "page" : undefined} onClick={() => navigate(item)}>
      {item}
    </button>
  );

  return (
    <header className="company-header" ref={headerRef}>
      <div className="company-header-row">
        <button type="button" className="company-logo" aria-label="PopTree home" onClick={() => navigate("Home")}>
          <Image source={logo} resizeMode="contain" style={{ width: "100%", height: "100%" }} />
        </button>
        <button ref={toggleRef} type="button" className="company-menu-toggle"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-controls="company-navigation" aria-expanded={menuOpen}
          title={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => { if (menuOpen) closeMenu(); else setMenuOpen(true); }}>
          <Ionicons name={menuOpen ? "close-outline" : "menu-outline"} size={28} color="#14532d" />
        </button>
        <nav id="company-navigation" className={`company-navigation${menuOpen ? " is-open" : ""}`} aria-label="Main navigation">
          {primaryPages.map(pageButton)}
          <details className="company-nav-more" ref={moreRef}>
            <summary className="company-nav-link" data-active={morePages.includes(page)}>
              More <Ionicons name="chevron-down-outline" size={16} color="#14532d" />
            </summary>
            <div className="company-more-links">{morePages.map(pageButton)}</div>
          </details>
        </nav>
      </div>
    </header>
  );
}
