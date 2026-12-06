"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import CollegeSessionBadge from "./CollegeSessionBadge";

function pad(n: number) {
  return (n < 10 ? "0" : "") + n;
}

interface Cd {
  d: string;
  h: string;
  m: string;
  s: string;
  live: boolean;
}

function tick(): Cd {
  const now = new Date();
  const day = now.getDate();
  if (day >= 14 && day <= 16) {
    return { d: "00", h: "00", m: "00", s: "00", live: true };
  }
  const target =
    day < 14
      ? new Date(now.getFullYear(), now.getMonth(), 14, 0, 0, 0)
      : new Date(now.getFullYear(), now.getMonth() + 1, 14, 0, 0, 0);
  let diff = target.getTime() - now.getTime();
  if (diff < 0) diff = 0;
  return {
    d: pad(Math.floor(diff / 86400000)),
    h: pad(Math.floor((diff % 86400000) / 3600000)),
    m: pad(Math.floor((diff % 3600000) / 60000)),
    s: pad(Math.floor((diff % 60000) / 1000)),
    live: false,
  };
}

function Boxes({ cd, prefix }: { cd: Cd; prefix: "cd" | "hcd" }) {
  const items: [string, string][] = [
    [cd.d, "Days"],
    [cd.h, "Hours"],
    [cd.m, "Minutes"],
    [cd.s, "Seconds"],
  ];
  return (
    <span className={`${prefix}-boxes`}>
      {items.map(([v, label], i) => (
        <span key={label} style={{ display: "contents" }}>
          {i > 0 && <span className={`${prefix}-sep`}>:</span>}
          <span className={`${prefix}-box`}>
            <b>{v}</b>
            <i>{label}</i>
          </span>
        </span>
      ))}
    </span>
  );
}

export default function SiteChrome({
  children,
}: {
  children: React.ReactNode;
}) {
  const [cd, setCd] = useState<Cd>({ d: "--", h: "--", m: "--", s: "--", live: false });
  const [showPill, setShowPill] = useState(false);
  const topbarRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCd(tick());
    const t = setInterval(() => setCd(tick()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const place = () => {
      if (pillRef.current && headerRef.current) {
        pillRef.current.style.top = headerRef.current.offsetHeight + 10 + "px";
      }
    };
    place();
    let observer: IntersectionObserver | null = null;
    if (topbarRef.current && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => setShowPill(!entries[0].isIntersecting),
        { threshold: 0 },
      );
      observer.observe(topbarRef.current);
    }
    window.addEventListener("resize", place);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", place);
    };
  }, []);

  return (
    <>
      <div className="topbar" ref={topbarRef}>
        <div className="wrap">
          {!cd.live && (
            <div className="cd-headline">
              <span className="cd-dot" aria-hidden="true"></span>The Battle
              Begins In
            </div>
          )}
          <div
            className="countdown"
            role="timer"
            aria-label="Countdown to the start of Umang"
          >
            {!cd.live && <Boxes cd={cd} prefix="cd" />}
            {cd.live && (
              <span className="cd-live">
                The Battle Is On — Umang Is Live · 14 · 15 · 16
              </span>
            )}
          </div>
        </div>
      </div>

      <header className="site" ref={headerRef}>
        <div className="wrap">
          <Link className="brand" href="/">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="brand-logo"
              src="/umang-logo.jpg"
              alt="Umang 2026–27 — Patna Division Level logo"
            />
          </Link>
          <nav className="main" aria-label="Main">
            <Link href="/#about">About</Link>
            <Link href="/#colleges">Colleges</Link>
            <Link href="/#games">Games</Link>
            <Link href="/our-team">Our Team</Link>
            <Link href="/#register">How to Register</Link>
            <Link className="cta" href="/#games">
              Registration Open
            </Link>
            <CollegeSessionBadge />
          </nav>
        </div>
      </header>

      <div
        className={`float-cd${showPill ? " show" : ""}`}
        ref={pillRef}
        role="timer"
        aria-label="Countdown to the start of Umang"
      >
        {!cd.live && <Boxes cd={cd} prefix="hcd" />}
        {cd.live && (
          <span className="hcd-live">The Battle Is On — Umang Is Live</span>
        )}
      </div>

      {children}

      <footer>
        <div className="wrap">
          <div className="foot-grid">
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="foot-logo"
                src="/umang-logo.jpg"
                alt="Umang 2026–27 — Patna Division Level logo"
              />
              <div className="foot-brand">
                Umang <span>2026–27</span>
              </div>
              <p>
                Inter-college sports fest organised by GEC Bhojpur — 6
                colleges, one ground, three days of sport.
              </p>
            </div>
            <div>
              <h3>Quick Links</h3>
              <Link href="/#about">About Umang</Link>
              <Link href="/#colleges">Participating Colleges</Link>
              <Link href="/#games">Games</Link>
              <Link href="/#register">How to Register</Link>
            </div>
            <div>
              <h3>Help</h3>
              <Link href="/#documents">Documents Checklist</Link>
              <Link href="/#coordinators">For Query</Link>
              <Link href="/developer">About Developer</Link>
              <Link href="/#top">Back to Top</Link>
            </div>
          </div>
          <div className="credit">
            Developed by <Link href="/developer">Vishal Kumar</Link> — 4th
            Year CSE Student, GEC Bhojpur
            <br />
            <span style={{ fontSize: ".82rem", color: "#cdb09a" }}>
              © Umang 2026–27 · GEC Bhojpur
            </span>
          </div>
        </div>
      </footer>
    </>
  );
}
