import { useState, type FormEvent } from "react";
import { CONTACT_EMAIL, LINKS, WEB3FORMS_KEY } from "../data";
import SectionHead from "./SectionHead";

type Status = { kind: "idle" | "loading" | "ok" | "err"; text: string };

/**
 * Contact form → Web3Forms (free, no backend): submissions arrive in Varun's inbox.
 * Without an access key it falls back to opening the visitor's mail app, pre-filled.
 */
export default function Contact() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle", text: "" });

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;

    if (!WEB3FORMS_KEY) {
      const subject = encodeURIComponent("Hello from your portfolio");
      const body = encodeURIComponent(`${message}\n\n— ${email}`);
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
      return;
    }

    setStatus({ kind: "loading", text: "POST /contact …" });
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: "New message from your portfolio",
          from_name: "Portfolio contact form",
          email,
          replyto: email,
          message,
          botcheck: (form.elements.namedItem("botcheck") as HTMLInputElement).checked,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { success?: boolean };
      if (res.ok && data.success) {
        setStatus({ kind: "ok", text: "200 OK: got it! I'll get back to you soon." });
        setEmail("");
        setMessage("");
      } else {
        setStatus({ kind: "err", text: `${res.status}: couldn't send. Email me directly instead.` });
      }
    } catch {
      setStatus({ kind: "err", text: "network error: please email me directly." });
    }
  };

  return (
    <section id="contact" className="section section--last">
      <SectionHead index="05" label="contact" title="Let's catch up." />

      <div className="contact">
        <div className="contact__links reveal">
          <p className="muted">
            Want to bounce an idea around, talk Node.js, cloud or search, or just say hi? Drop a
            message here or email me. Always up for a good conversation.
          </p>
          <a href={LINKS.email} className="contact__big">
            {CONTACT_EMAIL} <span aria-hidden>↗</span>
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
            <i /> <i /> <i /> <span className="mono">contact — straight to my inbox</span>
          </div>
          <div className="term__body mono">
            <label htmlFor="email" className="term__line">
              <span className="term__prompt">$</span> export FROM=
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
            </div>

            <label htmlFor="message" className="term__line">
              <span className="term__prompt">$</span> cat &lt;&lt;EOF | send
            </label>
            <textarea
              id="message"
              className="term__textarea"
              required
              rows={4}
              maxLength={2000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Hey Varun, what's up? Wanted to chat about…"
            />

            {/* honeypot: real users never see or tick this */}
            <input type="checkbox" name="botcheck" className="hp" tabIndex={-1} autoComplete="off" />

            <div className="term__actions">
              <span className="muted">EOF</span>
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
