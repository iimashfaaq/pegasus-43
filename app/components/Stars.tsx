// Five star glyphs; the decorative text is hidden and the caller gives the label.
export default function Stars({ value }: { value: number }) {
  const full = Math.round(value);
  return (
    <span className="stars" aria-hidden="true">
      {"★".repeat(full)}
      <span className="stars__off">{"★".repeat(5 - full)}</span>
    </span>
  );
}
