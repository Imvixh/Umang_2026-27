"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { GAMES, SHOWCASE_COLLEGES } from "@/data/content";

// Start downloading the Games-section card photos as soon as the homepage
// code loads, so they are already in the browser cache when the visitor
// scrolls down to the Games section instead of popping in late.
for (const g of GAMES) preload(g.img, { as: "image" });
import HomeGateModal from "./HomeGateModal";
import type { GateSessionInfo } from "./CollegeLoginCard";

const HERO_CAPS = [
  "Team Umang — GEC Bhojpur",
  "Badminton — GEC Bhojpur",
  "Main Ground — Where the Matches Happen",
  "Athletics Track — Field Events",
];
const HERO_IMGS = [
  { src: "/hero/hero-team-umang.jpg", alt: "Team Umang group photo in front of the Umang banner at GEC Bhojpur" },
  { src: "/hero/hero-badminton.jpg", alt: "Badminton being played at GEC Bhojpur" },
  { src: "/hero/hero-ground-track.jpg", alt: "Main ground and athletics track" },
  { src: "/design/img-06.jpg", alt: "Athletics event" },
];

const FACULTY = [
  {
    img: "/faculty/principal-dr-anamika.jpg",
    cls: "fp-anamika",
    alt: "Dr. Anamika, Principal of GEC Bhojpur",
    name: "Dr. Anamika",
    role: "Principal, GEC Bhojpur — Patron, Umang 2026–27",
    text: "Dr. Anamika, Principal of GEC Bhojpur, is the patron of Umang 2026–27, providing overall guidance and support for the Patna Division level fest hosted by the college.",
  },
  {
    img: "/faculty/dean-dr-pankaj-kumar-shrivastav.jpg",
    cls: "fp-pankaj",
    alt: "Dr. Pankaj Kumar Shrivastav, Dean of GEC Bhojpur",
    name: "Dr. Pankaj Kumar Shrivastav",
    role: "Dean, GEC Bhojpur — Umang 2026–27",
    text: "Dr. Pankaj Kumar Shrivastav, Dean of GEC Bhojpur, supports the academic and administrative coordination of the fest, helping the event run smoothly for students arriving from all six participating colleges.",
  },
  {
    img: "/faculty/sports-nodal-prof-deonath-kumar.jpg",
    cls: "fp-deonath",
    alt: "Prof. Deonath Kumar, Sports Nodal Officer of GEC Bhojpur",
    name: "Prof. Deonath Kumar",
    role: "Sports Nodal Officer, GEC Bhojpur — Sports Coordination, Umang 2026–27",
    text: "Prof. Deonath Kumar, the Sports Nodal Officer, coordinates the sporting events of Umang — fixtures, grounds, officials and the smooth conduct of every game across the three days of the fest.",
  },
  {
    img: "/faculty/creative-arts-nodal-prof-shweta-rawat.jpg",
    cls: "fp-shweta",
    alt: "Prof. Shweta Rawat, Creative Arts Nodal Officer of GEC Bhojpur",
    name: "Prof. Shweta Rawat",
    role: "Creative Arts Nodal Officer, GEC Bhojpur — Creative Arts Coordination, Umang 2026–27",
    text: "Prof. Shweta Rawat, the Creative Arts Nodal Officer, looks after the cultural and creative side of the fest — stage programmes, ceremonies and creative activities held alongside the sports events.",
  },
];

function useTilt<T extends HTMLElement>(max: number) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia("(pointer:fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const move = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(900px) rotateY(${x * max}deg) rotateX(${-y * max}deg)`;
    };
    const leave = () => {
      el.style.transform = "";
    };
    el.addEventListener("mousemove", move);
    el.addEventListener("mouseleave", leave);
    return () => {
      el.removeEventListener("mousemove", move);
      el.removeEventListener("mouseleave", leave);
    };
  }, [max]);
  return ref;
}

export default function HomePage() {
  const [heroCur, setHeroCur] = useState(0);
  const heroTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const heroFrameRef = useRef<HTMLDivElement>(null);
  const heroStageRef = useRef<HTMLDivElement>(null);

  const heroGo = useCallback((i: number) => {
    setHeroCur((i + HERO_IMGS.length) % HERO_IMGS.length);
  }, []);
  const heroRestart = useCallback(() => {
    if (heroTimer.current) clearInterval(heroTimer.current);
    heroTimer.current = setInterval(
      () => setHeroCur((c) => (c + 1) % HERO_IMGS.length),
      4500,
    );
  }, []);
  useEffect(() => {
    heroRestart();
    return () => {
      if (heroTimer.current) clearInterval(heroTimer.current);
    };
  }, [heroRestart]);

  // hero 3D parallax (mouse)
  useEffect(() => {
    const stage = heroStageRef.current;
    const frame = heroFrameRef.current;
    if (!stage || !frame) return;
    if (!window.matchMedia("(pointer:fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let tx = 0,
      ty = 0,
      cx = 0,
      cy = 0,
      raf: number | null = null;
    const loop = () => {
      cx += (tx - cx) * 0.07;
      cy += (ty - cy) * 0.07;
      frame.style.transform = `rotateY(${cx * 7}deg) rotateX(${-cy * 6}deg)`;
      const img = frame.querySelector<HTMLElement>(".hero-slide.active img");
      if (img)
        img.style.transform = `scale(1.12) translate(${cx * -14}px, ${cy * -10}px)`;
      const chips = frame.querySelectorAll<HTMLElement>(".hero-chip");
      if (chips[0]) chips[0].style.marginLeft = cx * -10 + "px";
      if (chips[1]) chips[1].style.marginRight = cx * 10 + "px";
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) {
        raf = requestAnimationFrame(loop);
      } else raf = null;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const move = (e: MouseEvent) => {
      const r = stage.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      kick();
    };
    const leave = () => {
      tx = 0;
      ty = 0;
      kick();
    };
    stage.addEventListener("mousemove", move);
    stage.addEventListener("mouseleave", leave);
    return () => {
      stage.removeEventListener("mousemove", move);
      stage.removeEventListener("mouseleave", leave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // faculty slider — manual only (prev/next), never auto-slides
  const [facCur, setFacCur] = useState(0);
  const facGo = (d: number) =>
    setFacCur((c) => (c + d + FACULTY.length) % FACULTY.length);

  // colleges carousel — circular loop, auto-slide
  const trackRef = useRef<HTMLDivElement>(null);
  const [carIdx, setCarIdx] = useState(3);
  const carTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const carSeq = [
    ...SHOWCASE_COLLEGES.slice(-3),
    ...SHOWCASE_COLLEGES,
    ...SHOWCASE_COLLEGES.slice(0, 3),
  ];
  const applyShift = useCallback((idx: number, anim: boolean) => {
    const track = trackRef.current;
    if (!track || !track.children[0]) return;
    const w = (track.children[0] as HTMLElement).getBoundingClientRect().width;
    track.style.transition = anim ? "transform .55s ease" : "none";
    track.style.transform = `translateX(-${idx * w}px)`;
  }, []);
  const carStep = useCallback(
    (d: number) => {
      setCarIdx((prev) => {
        const next = prev + d;
        applyShift(next, true);
        setTimeout(() => {
          let settled = next;
          if (next >= SHOWCASE_COLLEGES.length + 3)
            settled = next - SHOWCASE_COLLEGES.length;
          if (next < 3) settled = next + SHOWCASE_COLLEGES.length;
          if (settled !== next) {
            applyShift(settled, false);
            setCarIdx(settled);
          }
        }, 580);
        return next;
      });
    },
    [applyShift],
  );
  const carRestart = useCallback(() => {
    if (carTimer.current) clearInterval(carTimer.current);
    carTimer.current = setInterval(() => carStep(1), 3800);
  }, [carStep]);
  useEffect(() => {
    applyShift(3, false);
    carRestart();
    const onResize = () => applyShift(carIdx, false);
    window.addEventListener("resize", onResize);
    return () => {
      if (carTimer.current) clearInterval(carTimer.current);
      window.removeEventListener("resize", onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // scroll reveal
  useEffect(() => {
    const els = document.querySelectorAll(".reveal");
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.08 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const idCardRef = useTilt<HTMLDivElement>(7);

  // ── College login gate (user's final flow, 2026-12-06) ──────────
  // A logged-out visitor tapping a game card must NOT be taken
  // inside the game page: the homepage stays in place, blurs, and
  // the small login popup opens right here. After sign-in the popup
  // disappears, the visitor stays on the homepage, and every game
  // card then navigates directly. When registration is closed there
  // is no gate at all — cards navigate normally and the game page's
  // "Registration Closed" notice stays in charge.
  const router = useRouter();
  const [gateChecked, setGateChecked] = useState(false);
  const [gateLoggedIn, setGateLoggedIn] = useState(false);
  const [regClosed, setRegClosed] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([
      fetch("/api/registration-status", { cache: "no-store" })
        .then((r) => r.json())
        .catch(() => ({})),
      fetch("/api/college-session", { cache: "no-store" })
        .then((r) => r.json())
        .catch(() => ({})),
    ]).then(([status, session]) => {
      if (!alive) return;
      const closed = Boolean(status && status.open === false);
      const loggedIn = Boolean(session?.college || session?.organiser);
      setRegClosed(closed);
      setGateLoggedIn(loggedIn);
      setGateChecked(true);
      // Auto-open signal: the game-page guard bounces a logged-out
      // direct-URL visitor back here with /?login=1 (and a
      // sessionStorage flag as backup). Consume it once, then clean
      // the URL so a refresh does not reopen the popup.
      let signal = false;
      try {
        if (sessionStorage.getItem("umang-login") === "1") {
          signal = true;
          sessionStorage.removeItem("umang-login");
        }
      } catch {
        // Storage may be unavailable; the query param still works.
      }
      const url = new URL(window.location.href);
      if (url.searchParams.get("login") === "1") {
        signal = true;
        url.searchParams.delete("login");
        window.history.replaceState(
          null,
          "",
          url.pathname + url.search + url.hash,
        );
      }
      if (signal && !closed && !loggedIn) setLoginOpen(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  const onGameCardClick = (e: React.MouseEvent) => {
    if (gateChecked && !gateLoggedIn && !regClosed) {
      e.preventDefault();
      setLoginOpen(true);
    }
  };

  const onGateLogin = (_session: GateSessionInfo) => {
    // The login API has set the session cookie. Stay on the
    // homepage: flip local state so the cards navigate directly
    // from this moment, refresh the route so server-rendered parts
    // re-check the session, and nudge the header badge — it
    // re-reads the session on window focus by design.
    setGateLoggedIn(true);
    setLoginOpen(false);
    router.refresh();
    window.dispatchEvent(new Event("focus"));
  };

  return (
    <div id="homeContent">
      {/* HERO */}
      <section className="hero" id="top">
        <div className="hero-grid">
          <div className="hero-copy">
            <h1>
              Umang
              <br />
              <span className="yr">2026–27</span>
            </h1>
            <p className="host">6 Colleges · One Ground · One Trophy</p>
            <p>
              Bhojpur, Buxar, Bakhtiyarpur, Kaimur, Sasaram and Chandi —
              players from six colleges on one ground. Registration is fully
              online this time: fill the form, get your Enrollment ID, and
              meet us on the ground.
            </p>
            <div className="hero-dates">
              <span className="date-chip">
                Fest Dates · <b>14 — 15 — 16</b>
              </span>
              <span className="date-chip">
                Registration · <b>Open</b>
              </span>
            </div>
          </div>
          <div className="hero-stage" id="heroStage" ref={heroStageRef}>
            <div className="hero-frame" id="heroFrame" ref={heroFrameRef}>
              <div className="hero-ring ring1"></div>
              <div className="hero-ring ring2"></div>
              <div className="hero-media">
                {HERO_IMGS.map((s, i) => (
                  <div
                    key={s.src}
                    className={`hero-slide${i === heroCur ? " active" : ""}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.src} alt={s.alt} />
                  </div>
                ))}
                <div className="hero-cap">{HERO_CAPS[heroCur]}</div>
                <div className="hero-dots">
                  {HERO_IMGS.map((s, i) => (
                    <button
                      key={s.src}
                      type="button"
                      aria-label={`Photo ${i + 1}`}
                      className={i === heroCur ? "on" : ""}
                      onClick={() => {
                        heroGo(i);
                        heroRestart();
                      }}
                    />
                  ))}
                </div>
                <div className="hero-nav">
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() => {
                      heroGo(heroCur - 1);
                      heroRestart();
                    }}
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() => {
                      heroGo(heroCur + 1);
                      heroRestart();
                    }}
                  >
                    ›
                  </button>
                </div>
              </div>
              <div className="hero-chip chip-a">
                <div className="n">6 Colleges</div>
                <div className="l">All on one ground</div>
              </div>
              <div className="hero-chip chip-b">
                <div className="n">3 Days</div>
                <div className="l">14 · 15 · 16 — Full Energy</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SCOREBOARD */}
      <div className="scoreboard" role="region" aria-label="Umang at a glance">
        <div className="wrap">
          <div className="stat">
            <div className="n">6</div>
            <div className="l">Participating Colleges</div>
          </div>
          <div className="stat">
            <div className="n">9</div>
            <div className="l">Games</div>
          </div>
          <div className="stat">
            <div className="n">3</div>
            <div className="l">Day Fest</div>
          </div>
          <div className="stat">
            <div className="n">100%</div>
            <div className="l">Online Registration</div>
          </div>
        </div>
      </div>

      {/* ABOUT + NOTICE */}
      <section id="about">
        <div className="wrap reveal">
          <h2 className="sec">
            About <span className="accent">Umang</span>
          </h2>
          <p className="sec-sub">
            Umang is the biggest sports event of the year at our college —
            this time at inter-college level.
          </p>
          <div className="about-grid">
            <div>
              <p>
                Umang is the annual sports and literary-cultural competition
                of the Government of Bihar for students of government
                engineering colleges and polytechnic institutes, organised
                under the Department of Science, Technology and Technical
                Education. Started in the 2023–24 academic session, Umang was
                created to give technical students a stage beyond the
                classroom — to build leadership, discipline, teamwork and
                sportsmanship.
              </p>
              <p>
                Umang is held in three stages. Competitions first take place
                at the institute level, the winners move on to the division
                level, and the division champions then represent their
                division at the state-level finals. Every division of Bihar
                holds its own Umang — and this year, the Patna Division Umang
                has come to GEC Bhojpur.
              </p>
              <p>
                At the Patna Division level, six colleges come together for
                three days of competition on 14, 15 and 16 December, with 9
                games and around 500 to 800 student participants, and
                registration is 100% online through this portal. The winners
                here will carry the flag of Patna Division to the
                state-level Umang.
              </p>
            </div>
            <aside className="notice" aria-label="Notice board">
              <h3>Notice Board</h3>
              <ol>
                <li>
                  <span className="d">1. Online Registration is Mandatory</span>
                  Every participant must register online through this portal.
                </li>
                <li>
                  <span className="d">
                    2. Only Registered Participants Can Play
                  </span>
                  Only students who have registered will be allowed to
                  participate in the games.
                </li>
                <li>
                  <span className="d">
                    3. Rule Book and Documents Inside the Game Page
                  </span>
                  The rule book and all other documents for each game are
                  provided inside that game&apos;s own page.
                </li>
              </ol>
            </aside>
          </div>
        </div>
      </section>

      {/* FACULTY */}
      <section className="soft" id="faculty">
        <div className="wrap reveal">
          <h2 className="sec">
            Our Leadership <span className="accent">&amp; Faculty</span>
          </h2>
          <p className="sec-sub">
            Umang 2026–27 is guided by the leadership and faculty of GEC
            Bhojpur — the Principal, the nodal officers and the Dean of the
            college.
          </p>
          <div className="faculty-slider">
            <button
              type="button"
              className="faculty-btn"
              aria-label="Previous faculty member"
              onClick={() => facGo(-1)}
            >
              ‹
            </button>
            <div className="faculty-viewport">
              <div
                className="faculty-track"
                style={{
                  transform: `translateX(-${facCur * 100}%)`,
                  transition: "transform .55s ease",
                }}
              >
                {FACULTY.map((f) => (
                  <article className="faculty-slide" key={f.name}>
                    <div className="principal">
                      <div className="principal-photo">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img className={f.cls} src={f.img} alt={f.alt} />
                      </div>
                      <div className="principal-text">
                        <h3>{f.name}</h3>
                        <p className="p-role">{f.role}</p>
                        <p>{f.text}</p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
            <button
              type="button"
              className="faculty-btn"
              aria-label="Next faculty member"
              onClick={() => facGo(1)}
            >
              ›
            </button>
          </div>
          <div className="faculty-meta" aria-hidden="true">
            <div className="faculty-dots">
              {FACULTY.map((f, i) => (
                <span key={f.name} className={i === facCur ? "on" : ""}></span>
              ))}
            </div>
            <span className="faculty-counter">
              {facCur + 1} / {FACULTY.length}
            </span>
          </div>
        </div>
      </section>

      {/* COLLEGES CAROUSEL */}
      <section id="colleges">
        <div className="wrap reveal">
          <h2 className="sec">
            Participating <span className="accent">Colleges</span>
          </h2>
          <p className="sec-sub">
            Six colleges are taking part in Umang this year. Please select
            your college carefully while registering — your Enrollment ID
            will be issued in that college&apos;s name.
          </p>
          <div className="car-viewport">
            <div className="car-track" ref={trackRef}>
              {carSeq.map((c, i) => (
                <div className="car-card" key={i}>
                  <div className={`car-inner${c.host ? " host-card" : ""}`}>
                    <div className="ph">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={c.img}
                        alt={`${c.name} campus`}
                        loading="lazy"
                      />
                      {c.host && <span className="host-badge">Host</span>}
                    </div>
                    <div className="car-body">
                      <h3>{c.name}</h3>
                      <p className="car-addr">{c.addr}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="car-btns">
            <button
              type="button"
              aria-label="Previous college"
              onClick={() => {
                carStep(-1);
                carRestart();
              }}
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next college"
              onClick={() => {
                carStep(1);
                carRestart();
              }}
            >
              ›
            </button>
          </div>
        </div>
      </section>

      {/* GAMES */}
      <section className="soft" id="games">
        <div className="wrap">
          <h2 className="sec">Games</h2>
          <p className="sec-sub">
            Nine games. Six colleges. Three days of all-out battle — pick
            your arena, register online, and walk onto the ground ready.
            Every game has its own page with the ground, rule book,
            volunteers and coordinator — tap Click to Register and your
            place is booked.
          </p>
          <div>
            {GAMES.map((g) => (
              <Link
                key={g.slug}
                href={`/games/${g.slug}`}
                className="game-row"
                aria-label={`Open the ${g.name} page`}
                style={{ textDecoration: "none", color: "inherit" }}
                onClick={onGameCardClick}
              >
                <div className="game-num">
                  <span className="no">{g.no}</span>
                  <span className="cat">{g.cat}</span>
                </div>
                <div className="game-info">
                  <h3>{g.name}</h3>
                  <p>{g.desc}</p>
                  <div className="game-meta">
                    {g.meta.map((m) => (
                      <span key={m}>{m}</span>
                    ))}
                  </div>
                  <div className="game-actions">
                    <span className="btn btn-red btn-sm">Click to Register</span>
                  </div>
                </div>
                <div className="game-ph">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={g.img}
                    alt={`${g.name} photo`}
                    loading="eager"
                    fetchPriority="high"
                  />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* HOW TO REGISTER */}
      <section className="soft" id="register">
        <div className="wrap reveal">
          <h2 className="sec">
            How to <span className="accent">Register</span>
          </h2>
          <p className="sec-sub">
            The whole process can be done from your phone — in four simple
            steps.
          </p>
          <div className="steps">
            <div className="step">
              <div className="num">1</div>
              <h3>Choose Your Game</h3>
              <p>Pick your game from the list above and open its page to register.</p>
            </div>
            <div className="step">
              <div className="num">2</div>
              <h3>Fill Your Details</h3>
              <p>Fill in your details carefully in the registration form on that game&apos;s page.</p>
            </div>
            <div className="step">
              <div className="num">3</div>
              <h3>Upload Your Documents</h3>
              <p>Upload your passport-size photo, college ID card photo and registration slip.</p>
            </div>
            <div className="step">
              <div className="num">4</div>
              <h3>Get Your Enrollment ID</h3>
              <p>
                Submit the form — your Enrollment ID is sent to your email.
                Keep it safe and show it at the college verification desk on
                the fest day.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* DOCUMENTS + ID CARD */}
      <section id="documents">
        <div className="wrap reveal">
          <h2 className="sec">
            Documents &amp; <span className="accent">Umang ID Card</span>
          </h2>
          <p className="sec-sub">
            Keep these three things ready on your phone before registering,
            and see what your Umang ID card will look like on event day —
            move your mouse over the card and it tilts in 3D too.
          </p>
          <div className="docs-id">
            <div>
              <div className="doc-list">
                <div className="doc-item">
                  <span className="doc-ic">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" /></svg>
                  </span>
                  <div>
                    <h3>Passport-Size Photo</h3>
                    <p>Bring two passport-size photos. Compulsory for every participant.</p>
                  </div>
                </div>
                <div className="doc-item">
                  <span className="doc-ic">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2" /><circle cx="8" cy="11" r="2" /><path d="M5 17c.6-1.6 1.7-2.4 3-2.4s2.4.8 3 2.4M14 9h5M14 13h5" /></svg>
                  </span>
                  <div>
                    <h3>College ID Card</h3>
                    <p>Bring your original college ID card. Compulsory — the original, not a photo.</p>
                  </div>
                </div>
                <div className="doc-item">
                  <span className="doc-ic">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 2h9l5 5v15H6z" /><path d="M14 2v6h6M9 13h7M9 17h7" /></svg>
                  </span>
                  <div>
                    <h3>Registration Slip</h3>
                    <p>Bring your original registration slip. Compulsory.</p>
                  </div>
                </div>
                <div className="doc-item">
                  <span className="doc-ic">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>
                  </span>
                  <div>
                    <h3>Team List</h3>
                    <p>For team games, the captain brings the original list of his college&apos;s team.</p>
                  </div>
                </div>
              </div>
            </div>
            <div>
              <div className="id-tilt">
                <div className="idcard" ref={idCardRef} aria-label="Sample Umang ID card">
                  <div className="idcard-head">
                    <span className="idcard-title">
                      <span className="t">
                        Umang 2026–27 <span>ID Card</span>
                      </span>
                      <span className="org">Organised by GEC Bhojpur</span>
                    </span>
                    <span className="y">2026–27</span>
                  </div>
                  <div className="idcard-body">
                    <table>
                      <tbody>
                        <tr><td>Name</td><td><b>Student Name</b></td></tr>
                        <tr><td>College</td><td>GEC Bhojpur</td></tr>
                        <tr><td>Roll No.</td><td>—</td></tr>
                        <tr><td>Game</td><td>Cricket (Team)</td></tr>
                        <tr><td>Enrollment ID</td><td><b>UMANG-2026-XXXX</b></td></tr>
                      </tbody>
                    </table>
                    <div className="id-photos">
                      <div className="id-photo">
                        <span className="face">A</span>
                        <span>Passport Photo<br />(uploaded)</span>
                      </div>
                      <div className="id-photo live">
                        <span className="face">L</span>
                        <span>Live Photo<br />(taken at the desk)</span>
                      </div>
                    </div>
                  </div>
                  <div className="idcard-foot">
                    <span>GEC Bhojpur · Inter-College Sports Fest</span>
                    <span className="sample-tag">Sample Card</span>
                  </div>
                </div>
              </div>
              <p className="id-note">
                The system generates this card itself from the details and
                passport photo you provide. On event day, your live photo is
                added to it at the desk — both photos appear together so your
                identity is certain.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SPORTS HEAD COORDINATORS */}
      <section className="soft" id="coordinators">
        <div className="wrap reveal">
          <h2 className="sec">
            Sports Head <span className="accent">Coordinators</span>
          </h2>
          <p className="sec-sub">
            The two coordinators heading the sports organisation of Umang
            2026–27.
          </p>
          <div className="coord-cards">
            {[
              {
                role: "Boys",
                name: "Aaditya Kumar",
                roll: "23Cs07",
                phone: "7488564365",
                email: "adityaraj341764@gmail.com",
                photo: "/coordinators/boys-head-coordinator-aaditya-kumar.jpg",
                pos: "center 18%",
              },
              {
                role: "Girls",
                name: "Sonam Singh",
                roll: "23cs01",
                phone: "9199514328",
                email: "Sonamsingh00819@gmail.com",
                photo: "/coordinators/girls-head-coordinator-sonam-singh.jpg",
                pos: "center 66%",
              },
            ].map((c) => (
              <div className="shc-card" key={c.role}>
                <div className="shc-photo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={c.photo}
                    alt={`Photo of ${c.name}, ${c.role} Head Coordinator`}
                    style={{ objectPosition: c.pos }}
                  />
                </div>
                <div className="shc-body">
                  <h3>
                    {c.role} Head <span className="accent">Coordinator</span>
                  </h3>
                  <p className="shc-name">{c.name}</p>
                  <p className="shc-contact">Roll No: {c.roll}</p>
                  <p className="shc-contact">Phone: {c.phone}</p>
                  <p className="shc-contact">Email: {c.email}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* COLLEGE LOGIN POPUP — opens over the blurred homepage when
          a logged-out visitor taps a game card (see gate state
          above); also auto-opens after the game-page guard bounces
          a direct-URL visitor back here. */}
      <HomeGateModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLogin={onGateLogin}
      />
    </div>
  );
}
