import Link from "next/link";
import { TEAM } from "@/data/content";

export default function OurTeamPage() {
  return (
    <div>
      <div className="gp-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="bg" src="/hero/hero-team-umang.jpg" alt="" />
        <div className="gp-hero-in">
          <Link className="gp-back" href="/">
            &larr; Back to Home
          </Link>
          <div className="gp-kicker">
            Umang 2026&ndash;27 &middot; GEC Bhojpur
          </div>
          <h1>Our Team</h1>
          <p>
            Behind Umang 2026&ndash;27 is a team of students of GEC Bhojpur
            who plan, coordinate and run the fest &mdash; from the grounds
            and fixtures to registrations and match-day arrangements.
          </p>
        </div>
      </div>

      <section className="gp-sec">
        <div className="wrap">
          <h2 className="sec">
            Meet the <span className="accent">Team</span>
          </h2>
          {TEAM.length > 0 ? (
            <div className="team-grid">
              {TEAM.map((m) => (
                <div className="team-card" key={m.name}>
                  <div className="team-photo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={m.photo}
                      alt={m.name}
                      style={{ objectPosition: m.pos ?? "center" }}
                    />
                  </div>
                  <div className="team-body">
                    <p className="team-name">{m.name}</p>
                    {m.role && <p className="team-role">{m.role}</p>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="team-empty">Team members will be added here soon.</p>
          )}
        </div>
      </section>
    </div>
  );
}
