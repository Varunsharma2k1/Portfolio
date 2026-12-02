import { HOBBIES, STACK } from "../data";
import SectionHead from "./SectionHead";

export default function Stack() {
  return (
    <section id="stack" className="section">
      <SectionHead
        index="04"
        label="stack"
        title="The layers I work in"
        sub="From the runtime down to the infrastructure it runs on."
      />

      <div className="stack">
        {STACK.map((layer, i) => (
          <div key={layer.layer} className="stack__row reveal" style={{ ["--i" as string]: i }}>
            <p className="mono stack__layer">
              <span className="accent">L{STACK.length - i}</span> {layer.layer}
            </p>
            <div className="chips">
              {layer.items.map((it) => (
                <span key={it} className="chip chip--lg">
                  {it}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="offcall panel reveal">
        <p className="mono panel__label">off-call</p>
        <h3>When the pager's quiet</h3>
        <div className="chips">
          {HOBBIES.map((h) => (
            <span key={h} className="chip">
              {h}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
