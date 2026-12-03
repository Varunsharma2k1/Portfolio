import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/** Each page section is a "stage" in a CI/CD pipeline; scrolling the page deploys it. */
const STAGES = [
  { id: "top", label: "init" },
  { id: "about", label: "about" },
  { id: "experience", label: "experience" },
  { id: "projects", label: "projects" },
  { id: "stack", label: "stack" },
  { id: "contact", label: "contact" },
];

const PARTIALS = ["", "▏", "▎", "▍", "▌", "▋", "▊", "▉"];

function asciiBar(p: number, cells: number) {
  const exact = p * cells;
  const full = Math.floor(exact);
  const partial = full < cells ? PARTIALS[Math.floor((exact - full) * 8)] : "";
  const empty = cells - full - (partial ? 1 : 0);
  return "█".repeat(full) + partial + "░".repeat(Math.max(0, empty));
}

function fmt(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
}

export default function ScrollPipeline() {
  const line = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const startedAt = useRef(performance.now());
  const reachedAt = useRef<number[]>([performance.now()]);
  const doneRef = useRef(false);

  const [stage, setStage] = useState(0);
  const [visible, setVisible] = useState(false);
  const [done, setDone] = useState(false);
  const [total, setTotal] = useState("");

  useEffect(() => {
    let raf = 0;
    let tops: number[] = [];

    const measure = () => {
      tops = STAGES.map(({ id }) => {
        const el = document.getElementById(id);
        return el ? el.getBoundingClientRect().top + window.scrollY : 0;
      });
    };

    const update = () => {
      raf = 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / max));
      const cells = window.innerWidth < 1200 ? 10 : 16;

      // high-frequency parts: write straight to the DOM, no React render
      if (line.current) line.current.style.transform = `scaleX(${p})`;
      if (bar.current) bar.current.textContent = asciiBar(p, cells);
      if (pct.current) pct.current.textContent = `${Math.round(p * 100)}%`.padStart(4, " ");

      // low-frequency parts: React state (only changes when crossing a boundary)
      const probe = window.scrollY + window.innerHeight * 0.5;
      let i = 0;
      while (i < tops.length - 1 && probe >= tops[i + 1]) i++;
      const finished = p > 0.995;
      if (finished) i = STAGES.length - 1;
      for (let k = 1; k <= i; k++) reachedAt.current[k] ??= performance.now();

      setStage(i);
      setVisible(p > 0.015);
      if (finished !== doneRef.current) {
        doneRef.current = finished;
        if (finished) setTotal(fmt(performance.now() - startedAt.current));
        setDone(finished);
      }
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    measure();
    update();
    const ro = new ResizeObserver(() => {
      measure();
      schedule();
    });
    ro.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  const r = reachedAt.current;
  const duration = (i: number) => (r[i + 1] && r[i] ? fmt(r[i + 1] - r[i]) : "");

  return (
    <>
      {createPortal(
        <div className="progress-line" aria-hidden="true">
          <div ref={line} className={`progress-line__fill ${done ? "is-done" : ""}`} />
        </div>,
        document.body
      )}

      <aside
        className={`pipe mono ${visible ? "is-on" : ""} ${done ? "is-done" : ""}`}
        aria-label="Page scroll progress"
      >
        <div className="pipe__status">
          <span className="pipe__dot" aria-hidden />
          <span className="pipe__cmd">{done ? "deployed" : "deploying"}</span>
          <span ref={bar} className="pipe__ascii" aria-hidden />
          <span ref={pct} className="pipe__pct" />
          <span className="pipe__where">
            {done ? `✓ ${total}` : `${stage + 1}/${STAGES.length} ${STAGES[stage].label}`}
          </span>
        </div>

        <div className="pipe__drop">
          <ol className="pipe__stages">
            <li className="pipe__head">
              <span>pipeline · main</span>
              <span className="pipe__dim">#{String(STAGES.length * 7 + stage).padStart(3, "0")}</span>
            </li>
            {STAGES.map((s, i) => {
              const state = done || i < stage ? "passed" : i === stage ? "running" : "pending";
              return (
                <li key={s.id} className={`pipe__stage pipe__stage--${state}`}>
                  <a href={`#${s.id}`}>
                    <span className="pipe__icon" aria-hidden>
                      {state === "passed" ? "✓" : state === "running" ? "●" : "○"}
                    </span>
                    <span className="pipe__label">{s.label}</span>
                    <span className="pipe__dim">
                      {state === "passed" ? duration(i) || "ok" : state === "running" ? "running…" : "queued"}
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
        </div>
      </aside>
    </>
  );
}
