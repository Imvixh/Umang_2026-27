import Link from "next/link";
import { notFound } from "next/navigation";
import { GAMES, DISCLAIMER_TEXT, gameBySlug } from "@/data/content";
import RegistrationForm from "@/components/site/RegistrationForm";
import {
  GameHeroCtas,
  RuleBookButtons,
} from "@/components/site/GamePageExtras";

export function generateStaticParams() {
  return GAMES.map((g) => ({ slug: g.slug }));
}

export default async function GamePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const game = gameBySlug(slug);
  if (!game) notFound();

  return (
    <div>
      <div className="gp-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="bg" src={game.img} alt={game.name} />
        <div className="gp-hero-in">
          <Link className="gp-back" href="/#games">
            &larr; Back to All Games
          </Link>
          <div className="gp-kicker">
            Umang 2026&ndash;27 &middot; Game {game.no} of 09
          </div>
          <h1>{game.name}</h1>
          <p>{game.desc}</p>
          <div className="gp-chips">
            {game.meta.map((m) => (
              <span key={m}>{m}</span>
            ))}
            <span>{game.venue} &middot; GEC Bhojpur</span>
          </div>
          <GameHeroCtas />
        </div>
      </div>

      <section className="gp-sec">
        <div className="wrap">
          <h2 className="sec">
            About <span className="accent">{game.name}</span>
          </h2>
          <div className="gp-grid2">
            <div className="gp-card">
              <h3>The Game at Umang</h3>
              <p>{game.about}</p>
            </div>
            <div className="gp-card">
              <h3>Good to Know</h3>
              <ul className="gp-list">
                {game.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              <div className="gp-disclaimer">
                <span className="disc-label">Disclaimer</span>
                <p>{DISCLAIMER_TEXT}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="gp-sec soft">
        <div className="wrap">
          <h2 className="sec">
            The <span className="accent">Ground</span>
          </h2>
          <p className="sec-sub">{game.groundDesc}</p>
          <div className="gp-gallery">
            <div className="main">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={game.gallery[0]} alt={game.ground} />
              <span className="gp-cap">{game.ground}</span>
            </div>
            <div className="side">
              <figure>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={game.img} alt={`${game.name} in action`} loading="lazy" />
              </figure>
              <figure>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={game.gallery[1]} alt="GEC Bhojpur campus" loading="lazy" />
              </figure>
            </div>
          </div>
        </div>
      </section>

      <section className="gp-sec" id="gp-register">
        <div className="wrap">
          <h2 className="sec">
            Registration &mdash; <span className="accent">{game.name}</span>
          </h2>
          <p className="sec-sub">
            Registration is fully online.{" "}
            {game.regType === "team"
              ? "The captain registers the whole team here — nobody else from the team needs to fill a separate form."
              : game.regType === "group"
                ? "Register your act here with every performer's details."
                : "Fill your own form here — it takes just a few minutes from your phone."}
          </p>
          <RegistrationForm game={game} />
        </div>
      </section>

      <section className="gp-sec soft" id="gp-rules">
        <div className="wrap">
          <h2 className="sec">
            Rule <span className="accent">Book</span>
          </h2>
          <div className="rulebook">
            <div className="rb-ic">PDF</div>
            <div style={{ flex: "1 1 320px" }}>
              <h3>{game.name} Rule Book &mdash; Umang 2026&ndash;27</h3>
              <p>
                The official rule book for {game.name} from the organising
                committee — match rules, squad rules, points and conduct.
                Read it before you register; the same rules apply to all six
                colleges.
              </p>
            </div>
            <RuleBookButtons gameName={game.name} />
          </div>
        </div>
      </section>

      <section className="gp-sec">
        <div className="wrap">
          <h2 className="sec">
            Coordinator &amp; <span className="accent">Nodal Officer</span>
          </h2>
          <p className="sec-sub">
            For any question about {game.name}, contact the coordinator
            below.
          </p>
          <div className="gp-card">
            <div className="coord">
              <span className="coord-av">C</span>
              <div>
                <h3>
                  Main Coordinator &mdash; {game.name}{" "}
                  <span className="sample-tag">Sample</span>
                </h3>
                <p className="role">Contact for all {game.name} queries</p>
                <p
                  style={{
                    margin: 0,
                    color: "var(--ink-soft)",
                    fontSize: ".95rem",
                  }}
                >
                  Phone and email of the {game.name} coordinator will appear
                  here — students can call or write for fixtures, rules and
                  registration help.
                </p>
              </div>
            </div>
          </div>
          <div className="gp-card" style={{ marginTop: 16 }}>
            <div className="coord">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/faculty/sports-nodal-prof-deonath-kumar.jpg"
                alt="Prof. Deonath Kumar"
                style={{
                  width: 92,
                  height: 92,
                  borderRadius: "50%",
                  objectFit: "cover",
                  border: "3px solid var(--gold)",
                }}
              />
              <div>
                <h3>Prof. Deonath Kumar</h3>
                <p className="role">
                  Nodal Officer &middot; Sports Nodal Officer, GEC Bhojpur
                </p>
                <p
                  style={{
                    margin: 0,
                    color: "var(--ink-soft)",
                    fontSize: ".95rem",
                  }}
                >
                  Nodal Officer for {game.name} and all sporting events of
                  Umang 2026&ndash;27 — fixtures, grounds and officials are
                  coordinated under his guidance.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
