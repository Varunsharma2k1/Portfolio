import { useEffect, useState } from "react";
import { METRICS, RESUME_URL } from "../data";

const COMMAND = "node whoami.js";

export default function Hero() {
  const [typed, setTyped] = useState("");

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyped(COMMAND);
      return;
    }
    let i = 0;
    const id = window.setInterval(() => {
      i++;
      setTyped(COMMAND.slice(0, i));
      if (i >= COMMAND.length) window.clearInterval(id);
    }, 70);
    return () => window.clearInterval(id);
  }, []);

  const done = typed.length === COMMAND.length;

  return (
    <section className="hero" id="top">
      <div className="hero__inner">
        <p className="eyebrow mono">
          <span className="dot dot--green pulse" /> available for backend &amp; cloud roles
        </p>

        <h1 className="hero__title" aria-label="Varun Sharma">
          <span className="line">
            <span>Varun</span>
          </span>
          <span className="line">
            <span>
              Sharma<span className="accent">.</span>
            </span>
          </span>
        </h1>

        <p className="hero__lede">
          Backend &amp; cloud engineer. I build <strong>Node.js</strong> services and the{" "}
          <strong>AWS</strong> infrastructure they run on: APIs, search, pipelines and the
          monitoring that keeps them at 99.9%.
        </p>

        <div className="term" role="img" aria-label="Terminal: whoami output">
          <div className="term__bar">
            <i /> <i /> <i /> <span className="mono">zsh — ap-south-1</span>
          </div>
          <pre className="mono term__body">
            <span className="term__prompt">$</span> {typed}
            <span className={`caret ${done ? "caret--idle" : ""}`} />
            {done && (
              <span className="term__out">
                {"\n"}
                {"{ "}
                <span className="k">role</span>: <span className="s">"Software Developer @ TCS"</span>,{"\n  "}
                <span className="k">runtime</span>: <span className="s">"node"</span>,{" "}
                <span className="k">cloud</span>: <span className="s">"aws"</span>,{"\n  "}
                <span className="k">based</span>: <span className="s">"Faridabad, IN"</span>
                {" }"}
              </span>
            )}
          </pre>
        </div>

        <div className="hero__cta">
          <a href="#projects" className="btn btn--primary">
            View work <span aria-hidden>↓</span>
          </a>
          <a href={RESUME_URL} target="_blank" rel="noopener noreferrer" className="btn btn--ghost">
            Resume <span aria-hidden>↗</span>
          </a>
        </div>
      </div>

      <dl className="metrics">
        {METRICS.map((m) => (
          <div key={m.label} className="metric">
            <dt className="mono">{m.label}</dt>
            <dd>
              {m.value}
              <span>{m.unit}</span>
            </dd>
          </div>
        ))}
      </dl>

      <div className="scroll-hint mono" aria-hidden>
        scroll <span className="scroll-hint__line" />
      </div>
    </section>
  );
}
