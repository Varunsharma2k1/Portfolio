import { useEffect, useState } from "react";
import { RESUME_URL } from "../data";
import { getLenis } from "../smooth";
import ScrollPipeline from "./ScrollPipeline";

const SECTIONS = ["about", "experience", "projects", "stack", "contact"];

export default function Nav() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const [scrolled, setScrolled] = useState(false);

  // freeze page scroll behind the full-screen mobile menu
  useEffect(() => {
    if (open) getLenis()?.stop();
    else getLenis()?.start();
  }, [open]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    SECTIONS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => {
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
    };
  }, []);

  return (
    <header className={`nav ${scrolled ? "nav--solid" : ""} ${open ? "nav--open" : ""}`}>
      <div className="nav__left">
        <a href="#top" className="nav__brand mono" onClick={() => setOpen(false)}>
          <span className="dot dot--green" /> ~/varun
        </a>
        <ScrollPipeline />
      </div>

      <nav className="nav__links" aria-label="Sections">
        {SECTIONS.map((id, i) => (
          <a
            key={id}
            href={`#${id}`}
            className={active === id ? "is-active" : ""}
            onClick={() => setOpen(false)}
          >
            <span className="mono nav__num">0{i + 1}</span>
            {id}
          </a>
        ))}
        <a href={RESUME_URL} target="_blank" rel="noopener noreferrer" className="nav__resume">
          resume ↗
        </a>
      </nav>

      <button
        className="nav__toggle mono"
        aria-expanded={open}
        aria-label="Toggle menu"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? "close" : "menu"}
      </button>
    </header>
  );
}
