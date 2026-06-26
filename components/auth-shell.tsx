"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Logo from "./logo";

interface AuthShellProps {
  children: React.ReactNode;
  wide?: boolean;
}

const SLIDES = [
  {
    image: "/Business_Travel_Trends_Bleisure_Event-Cvent_CONNECT_2023.jpg",
    highlight: "Discover",
    rest: " events that move you.",
    sub: "From concerts to conferences — find and book unforgettable experiences in Nepal.",
  },
  {
    image: "/DSC0210.jpg",
    highlight: "Connect",
    rest: " with your audience.",
    sub: "Powerful tools for organizers to create, promote, and manage any event at scale.",
  },
  {
    image: "/event-marketing-goals-scaled.jpg",
    highlight: "Organise",
    rest: " experiences worth attending.",
    sub: "Everything you need to run a world-class event — from ticketing to check-in.",
  },
];

export default function AuthShell({ children, wide }: AuthShellProps) {
  const [current, setCurrent] = useState(0);
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setAnimating(true);
      setTimeout(() => {
        setCurrent((c) => (c + 1) % SLIDES.length);
        setAnimating(false);
      }, 400);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  function goTo(idx: number) {
    if (idx === current) return;
    setAnimating(true);
    setTimeout(() => {
      setCurrent(idx);
      setAnimating(false);
    }, 300);
  }

  const slide = SLIDES[current];

  return (
    <div className="auth-layout">
      {/* ── Left: sliding image panel ── */}
      <div className="auth-panel-image">
        {/* Stack all images; show/hide via opacity */}
        {SLIDES.map((s, i) => (
          <div
            key={i}
            className="auth-panel-image__bg"
            style={{
              backgroundImage: `url('${s.image}')`,
              opacity: i === current ? 1 : 0,
              transition: "opacity 0.7s ease",
            }}
          />
        ))}
        <div className="auth-panel-image__overlay" />

        <Link href="/" className="auth-panel-image__logo">
          <div className="auth-panel-image__logo-icon"><Logo /></div>
          <span className="auth-panel-image__logo-name">Uniora</span>
        </Link>

        <div className="auth-panel-image__body">
          <div className="auth-panel-image__badge">
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <circle cx="5" cy="5" r="5" fill="var(--accent)" />
            </svg>
            Nepal&apos;s event platform
          </div>
          <h2 className={`auth-panel-image__tagline${animating ? " auth-panel-image__tagline--fade" : ""}`}>
            <span>{slide.highlight}</span>{slide.rest}
          </h2>
          <p className={`auth-panel-image__sub${animating ? " auth-panel-image__sub--fade" : ""}`}>
            {slide.sub}
          </p>
          <div className="auth-panel-image__dots">
            {SLIDES.map((_, i) => (
              <button
                key={i}
                className={`auth-panel-image__dot${i === current ? " auth-panel-image__dot--active" : ""}`}
                onClick={() => goTo(i)}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* ── Right: form panel ── */}
      <div className="auth-panel-form">
        <div className="auth-panel-form__scroll">
          <div className="auth-panel-form__inner" style={wide ? { maxWidth: 480 } : undefined}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
