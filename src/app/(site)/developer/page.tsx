import Link from "next/link";

export default function DeveloperPage() {
  return (
    <div>
      <div className="gp-hero dev-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="bg" src="/design/img-02.jpg" alt="" />
        <div className="gp-hero-in">
          <Link className="gp-back" href="/">
            &larr; Back
          </Link>
          <div className="gp-kicker">
            Umang 2026&ndash;27 &middot; Website Developer
          </div>
          <h1>Vishal Kumar</h1>
          <p>
            4th Year CSE Student, GEC Bhojpur &mdash; the student who
            designed and developed this Umang 2026&ndash;27 online
            registration portal.
          </p>
        </div>
      </div>
      <section className="gp-sec">
        <div className="wrap">
          <h2 className="sec">
            About the <span className="accent">Developer</span>
          </h2>
          <div className="dev-card">
            <div className="dev-photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/developer/vishal-kumar.png" alt="Vishal Kumar" />
            </div>
            <div className="dev-info">
              <h3>Vishal Kumar</h3>
              <p className="dev-role">4th Year CSE Student, GEC Bhojpur</p>
              <dl className="dev-details">
                <div className="drow">
                  <dt>Roll Number</dt>
                  <dd>23cs64</dd>
                </div>
                <div className="drow">
                  <dt>Registration Number</dt>
                  <dd>23105156065</dd>
                </div>
                <div className="drow">
                  <dt>Mobile Number</dt>
                  <dd>
                    <a href="tel:+919102199639">9102199639</a>
                  </dd>
                </div>
                <div className="drow">
                  <dt>Email ID</dt>
                  <dd>
                    <a href="mailto:ervishalkumar.dev@gmail.com">
                      ervishalkumar.dev@gmail.com
                    </a>
                  </dd>
                </div>
              </dl>
              <p className="dev-about">
                Vishal Kumar is a 4th year Computer Science &amp;
                Engineering student at Government Engineering College,
                Bhojpur. He is the developer of the Umang 2026&ndash;27
                online registration portal, built so that students of all
                six participating colleges can register online easily,
                without standing in long queues at the college.
              </p>
              <div className="gp-cta-row">
                <Link className="btn btn-line" href="/">
                  Back
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
