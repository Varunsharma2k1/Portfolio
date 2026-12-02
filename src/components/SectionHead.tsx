export default function SectionHead({
  index,
  label,
  title,
  sub,
}: {
  index: string;
  label: string;
  title: string;
  sub?: string;
}) {
  return (
    <header className="sec-head reveal">
      <p className="mono sec-head__label">
        <span className="accent">{index}</span> / {label}
      </p>
      <h2>{title}</h2>
      {sub && <p className="sec-head__sub">{sub}</p>}
    </header>
  );
}
