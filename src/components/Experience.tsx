import { JOBS } from "../data";
import SectionHead from "./SectionHead";

export default function Experience() {
  return (
    <section id="experience" className="section">
      <SectionHead
        index="02"
        label="experience"
        title="Deployment history"
        sub="Where I've shipped, newest release first."
      />

      <ol className="timeline">
        {JOBS.map((job, i) => (
          <li key={job.org} className="release reveal">
            <div className="release__rail" aria-hidden>
              <span className={`dot ${i === 0 ? "dot--green pulse" : "dot--muted"}`} />
            </div>

            <article className="panel release__card">
              <header className="release__head">
                <div>
                  <h3>{job.role}</h3>
                  <p className="muted">{job.org}</p>
                </div>
                <div className="release__meta mono">
                  <span className={`badge ${job.tag === "prod" ? "badge--green" : ""}`}>{job.tag}</span>
                  <span>{job.period}</span>
                </div>
              </header>

              <ul className="release__log">
                {job.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>

              <div className="chips">
                {job.stack.map((s) => (
                  <span key={s} className="chip mono">
                    {s}
                  </span>
                ))}
              </div>
            </article>
          </li>
        ))}
      </ol>
    </section>
  );
}
