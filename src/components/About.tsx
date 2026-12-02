import { CERTS } from "../data";
import SectionHead from "./SectionHead";

export default function About() {
  return (
    <section id="about" className="section">
      <SectionHead index="01" label="about" title="I like systems that stay up." />

      <div className="about">
        <div className="about__text reveal">
          <p>
            I'm a software engineer at <strong>Tata Consultancy Services</strong>, where I've spent
            the last three years on the backend of healthcare platforms: Node.js microservices,
            REST APIs, and the AWS environments underneath them.
          </p>
          <p>
            Most of my work sits where code meets infrastructure: asynchronous Node.js services,
            search that ranks results with NLP instead of plain keyword matching, and CloudWatch
            alarms so the patient-critical stuff doesn't go dark. I'm an AWS Certified Developer
            (Associate).
          </p>
          <p>
            Lately I've been into semantic search, turning text into vectors and letting meaning
            do the matching instead of keywords.
          </p>
        </div>

        <aside className="about__side reveal">
          <div className="photo">
            <img src="/mypic.jpg" alt="Varun Sharma" loading="lazy" />
            <span className="photo__tag mono">instance: varun-01 · running</span>
          </div>

          <div className="panel">
            <p className="mono panel__label">education</p>
            <p className="panel__title">B.Tech, Computer Science</p>
            <p className="muted">Manav Rachna International University · 2019 — 2023</p>
          </div>

          <div className="panel">
            <p className="mono panel__label">certifications</p>
            <ul className="certs">
              {CERTS.map((c) => (
                <li key={c.name}>
                  <a href={c.url} target="_blank" rel="noopener noreferrer">
                    <span>
                      <span className="certs__name">{c.name}</span>
                      <span className="certs__issuer mono">{c.issuer}</span>
                    </span>
                    <span className="certs__arrow" aria-hidden>
                      ↗
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </section>
  );
}
