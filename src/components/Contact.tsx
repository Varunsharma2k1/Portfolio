import { useState, type FormEvent } from "react";
import { LINKS, SUBSCRIBE_URL } from "../data";
import SectionHead from "./SectionHead";

type Status = { kind: "idle" | "loading" | "ok" | "err"; text: string };

export default function Contact() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle", text: "" });

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus({ kind: "loading", text: "POST /subscribe …" });
    try {
      const res = await fetch(SUBSCRIBE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (res.ok) {
        setStatus({ kind: "ok", text: `${res.status} OK: you're subscribed.` });
        setEmail("");
      } else {
        setStatus({ kind: "err", text: `${res.status}: subscription failed, try again.` });
      }
    } catch {
      setStatus({ kind: "err", text: "network error: please try again." });
    }
  };

  return (
    <section id="contact" className="section section--last">
      <SectionHead index="05" label="contact" title="Let's build something that scales." />

      <div className="contact">
        <div className="contact__links reveal">
          <p className="muted">
            Open to backend and cloud engineering roles, and happy to talk Node.js, AWS or search.
            The quickest way to reach me is email.
          </p>
          <a href={LINKS.email} className="contact__big">
            varunsharma2k1@gmail.com <span aria-hidden>↗</span>
          </a>
          <div className="contact__row mono">
            <a href={LINKS.github} target="_blank" rel="noopener noreferrer">
              github
            </a>
            <a href={LINKS.linkedin} target="_blank" rel="noopener noreferrer">
              linkedin
            </a>
          </div>
        </div>

        <form className="term term--form reveal" onSubmit={submit}>
          <div className="term__bar">
            <i /> <i /> <i /> <span className="mono">subscribe — api-gateway → λ → dynamodb</span>
          </div>
          <div className="term__body mono">
            <p className="muted">// get a note when I ship something new</p>
            <label htmlFor="email" className="term__line">
              <span className="term__prompt">$</span> curl -X POST /subscribe -d email=
            </label>
            <div className="term__input">
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                autoComplete="email"
              />
              <button type="submit" className="btn btn--primary btn--sm" disabled={status.kind === "loading"}>
                {status.kind === "loading" ? "sending…" : "↵ send"}
              </button>
            </div>
            <p className={`term__status term__status--${status.kind}`} aria-live="polite">
              {status.text}
            </p>
          </div>
        </form>
      </div>

      <footer className="foot mono">
        <span>© {new Date().getFullYear()} Varun Sharma</span>
        <span>react + three.js · deployed on vercel</span>
      </footer>
    </section>
  );
}
