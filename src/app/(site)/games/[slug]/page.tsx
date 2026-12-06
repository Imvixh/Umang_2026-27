import Link from "next/link";
import { notFound } from "next/navigation";
import { GAMES, DISCLAIMER_TEXT, gameBySlug } from "@/data/content";
import RegistrationForm from "@/components/site/RegistrationForm";
import GamePageGuard from "@/components/site/GamePageGuard";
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
      <GamePageGuard />
      <div className="gp-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="bg" src={game.heroImg ?? game.img} alt={game.name} />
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
              : game.regType === "event"
                ? "Choose your event in the form below — all its participants register together in the one form."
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
              <h3>
                {game.rulebookLabel
                  ? `${game.rulebookLabel} — Umang 2026–27`
                  : `${game.name} Rule Book — Umang 2026–27`}
              </h3>
              <p>
                {game.rulebookLabel
                  ? `The official rule book and fixtures for ${game.name} from the organising committee — match rules, squad rules, points, conduct and the fixture list, all in one document. Read it before you register; the same rules apply to all six colleges.`
                  : `The official rule book for ${game.name} from the organising committee — match rules, squad rules, points and conduct. Read it before you register; the same rules apply to all six colleges.`}
              </p>
            </div>
            <RuleBookButtons
              gameName={game.name}
              pdf={game.rulebook}
              openLabel={
                game.rulebookLabel
                  ? `Open ${game.rulebookLabel}`
                  : undefined
              }
            />
          </div>
          {game.fixture && (
            <div className="rulebook" style={{ marginTop: 16 }}>
              <div className="rb-ic">PDF</div>
              <div style={{ flex: "1 1 320px" }}>
                <h3>{game.name} Match Fixtures &mdash; Umang 2026&ndash;27</h3>
                <p>
                  The official fixture list for {game.name} — group matches
                  and cross matches between the colleges. Check your
                  team&rsquo;s matches before the fest days.
                </p>
              </div>
              <RuleBookButtons
                gameName={game.name}
                pdf={game.fixture}
                openLabel="Open Fixtures"
              />
            </div>
          )}
        </div>
      </section>

      <section className="gp-sec">
        <div className="wrap">
          <h2 className="sec">
            {game.name} <span className="accent">Coordinator</span>
          </h2>
          <p className="sec-sub">
            For any question about {game.name}, contact the coordinator
            below.
          </p>
          {game.coordinators && game.coordinators.length > 0 ? (
            <div
              className={
                game.coordinators.length >= 3
                  ? "coord-duo coord-trio"
                  : "coord-duo"
              }
            >
              {game.coordinators.map((c) => (
                <div className="principal" key={c.name}>
                  <div className="principal-photo">
                    {c.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={c.photo}
                        alt={c.name}
                        style={{ objectPosition: c.pos ?? "center 20%" }}
                      />
                    ) : (
                      <span className="coord-av">C</span>
                    )}
                  </div>
                  <div className="principal-text">
                    <h3>{c.name}</h3>
                    <p className="p-role">
                      {game.name} Coordinator
                      {c.tag ? ` (${c.tag})` : ""}
                      {c.branch ? ` · ${c.branch} Branch` : ""}
                    </p>
                    <p>
                      {c.name} is {/^[AEIOU]/i.test(game.name) ? "an" : "a"}{" "}
                      {game.name} Coordinator at Umang 2026&ndash;27, helping
                      with fixtures, teams and match-day arrangements.
                      {(c.phone || c.email) &&
                        ` For any question about ${game.name}, contact directly on the number below.`}
                    </p>
                    {(c.phone || c.email) && (
                      <p>
                        {c.phone && (
                          <>
                            Phone: <b style={{ color: "#33241a" }}>{c.phone}</b>
                          </>
                        )}
                        {c.phone && c.email && <br />}
                        {c.email && (
                          <>
                            Email: <b style={{ color: "#33241a" }}>{c.email}</b>
                          </>
                        )}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : game.coordinator ? (
            <div className="principal">
              <div className="principal-photo">
                {game.coordinator.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={game.coordinator.photo}
                    alt={game.coordinator.name}
                    style={{
                      objectPosition: game.coordinator.pos ?? "center 20%",
                    }}
                  />
                ) : (
                  <span className="coord-av">C</span>
                )}
              </div>
              <div className="principal-text">
                <h3>{game.coordinator.name}</h3>
                <p className="p-role">
                  {game.name} Coordinator
                  {game.coordinator.branch
                    ? ` · ${game.coordinator.branch} Branch`
                    : ""}
                </p>
                <p>
                  {game.coordinator.name} is the {game.name} Coordinator for{" "}
                  {game.name} at Umang 2026&ndash;27, looking after the{" "}
                  {game.name} fixtures, teams and match-day arrangements. For
                  any question about {game.name} &mdash; rules, fixtures or
                  registration help &mdash; contact directly on the number
                  below.
                </p>
                <p>
                  {game.coordinator.phone && (
                    <>
                      Phone: <b style={{ color: "#33241a" }}>{game.coordinator.phone}</b>
                    </>
                  )}
                  {game.coordinator.phone && game.coordinator.email && <br />}
                  {game.coordinator.email && (
                    <>
                      Email: <b style={{ color: "#33241a" }}>{game.coordinator.email}</b>
                    </>
                  )}
                </p>
              </div>
            </div>
          ) : (
            <div className="gp-card">
              <div className="coord">
                <span className="coord-av">C</span>
                <div>
                  <h3>
                    {game.name} Coordinator{" "}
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
                    The phone number of the {game.name} coordinator will
                    appear here — students can call for fixtures, rules and
                    registration help.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
