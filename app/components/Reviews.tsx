import { ratingSummary, sampleReviews } from "../lib/content";
import Stars from "./Stars";

// SAMPLE CONTENT ONLY. Every card is labelled so no one reads it as a real customer.
// Server-rendered with fixed card heights, so the list never reflows after load.
export default function Reviews() {
  const { count, average } = ratingSummary(sampleReviews.distribution);
  const max = Math.max(...sampleReviews.distribution, 1);

  return (
    <section className="section" id="reviews" aria-labelledby="reviews-heading">
      <div className="rv-wrap">
        <div>
          <h2 id="reviews-heading" className="section__h">
            Reviews
          </h2>
          <p className="sample-banner">
            <b>Sample content.</b> Placeholder reviews for layout only. These are not real customers or
            real ratings.
          </p>
          <div className="rv-summary">
            <div className="rv-score">
              <b>{average.toFixed(1)}</b>
              <Stars value={average} />
              <span className="rv-score__n">Sample · {count} reviews</span>
            </div>
            <ul className="bars" aria-label="Sample rating breakdown">
              {sampleReviews.distribution.map((n, i) => (
                <li key={i} className="bar" aria-label={`${5 - i} stars: ${n}`}>
                  <span aria-hidden="true">{5 - i}</span>
                  <i aria-hidden="true" style={{ ["--w" as string]: `${(n / max) * 100}%` }} />
                  <span aria-hidden="true">{n}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="fit" aria-label="Sample fit: about true to size">
            <div className="fit__label" aria-hidden="true">
              <span>Runs small</span>
              <span>True to size</span>
              <span>Runs large</span>
            </div>
            <div
              className="fit__track"
              aria-hidden="true"
              style={{ ["--pos" as string]: `${sampleReviews.fitPosition * 100}%` }}
            />
          </div>
        </div>
        <div>
          <ul className="rv-list">
            {sampleReviews.items.map((r) => (
              <li key={r.author} className="rv">
                <div className="rv__top">
                  <span role="img" aria-label={`${r.stars} out of 5 stars`}>
                    <Stars value={r.stars} />
                  </span>
                  <span className="pill">Sample</span>
                </div>
                <h3 className="rv__h">{r.headline}</h3>
                <p className="rv__body">{r.body}</p>
                <p className="rv__by">
                  <span>{r.author}</span>
                  <span aria-hidden="true">·</span>
                  <span>Fit: {r.fit}</span>
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
