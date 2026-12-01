import { description } from "../lib/content";
import { product } from "../lib/sizes";

// Static, server-rendered text: nothing here loads late, so nothing here shifts.
export default function Details() {
  const specs = [...description.specs, { label: "Style", value: product.styleCode, unit: "" }];
  return (
    <section className="section" aria-labelledby="about-heading">
      <h2 id="about-heading" className="section__h">
        About this shoe
      </h2>
      <div className="desc__grid">
        <div>
          <p className="desc__lede">{description.lede}</p>
          <ul className="desc__list">
            {description.features.map(([title, text]) => (
              <li key={title}>
                <span>
                  <b>{title}</b> {text}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <dl className="specs">
            {specs.map((s) => (
              <div key={s.label}>
                <dt>{s.label}</dt>
                <dd className={s.value ? undefined : "tbc"}>
                  {s.value ?? "TBC"}
                  {s.unit && ` ${s.unit}`}
                </dd>
              </div>
            ))}
          </dl>
          {description.more.map((m) => (
            <details key={m.title} className="more">
              <summary>{m.title}</summary>
              <p className="more__body">{m.body}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
