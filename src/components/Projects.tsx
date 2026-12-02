import { PROJECTS, type Project } from "../data";
import SectionHead from "./SectionHead";

function Card({ p }: { p: Project }) {
  return (
    <article className={`panel project reveal ${p.featured ? "project--featured" : ""}`}>
      <header className="project__route mono">
        <span className="method">{p.method ?? "GET"}</span>
        <span className="path">{p.route}</span>
        {p.inProgress ? (
          <span className="status status--pending">
            <span className="dot dot--orange pulse-orange" /> 202 ACCEPTED · in progress
          </span>
        ) : (
          <span className="status">200 OK</span>
        )}
      </header>

      <h3>{p.title}</h3>
      <p className="muted">{p.summary}</p>

      {p.points && (
        <ul className="list list--tight">
          {p.points.map((pt) => (
            <li key={pt}>{pt}</li>
          ))}
        </ul>
      )}

      <div className="chips">
        {p.tech.map((t) => (
          <span key={t} className="chip mono">
            {t}
          </span>
        ))}
      </div>

      {(p.link || p.repo) && (
        <footer className="project__links">
          {p.link && (
            <a href={p.link} target="_blank" rel="noopener noreferrer" className="btn btn--primary btn--sm">
              {p.linkLabel ?? "Live"} ↗
            </a>
          )}
          {p.repo && (
            <a href={p.repo} target="_blank" rel="noopener noreferrer" className="btn btn--ghost btn--sm">
              Source
            </a>
          )}
        </footer>
      )}
    </article>
  );
}

export default function Projects() {
  return (
    <section id="projects" className="section">
      <SectionHead
        index="03"
        label="projects"
        title="Endpoints I've shipped"
        sub="Every project is a route. Hit one."
      />
      <div className="projects">
        {PROJECTS.map((p) => (
          <Card key={p.title} p={p} />
        ))}
      </div>
    </section>
  );
}
