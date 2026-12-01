"use client";

import Image from "next/image";
import { useRef, useState } from "react";

type Photo = { src: string; alt: string };

// Swipeable photo strip in one fixed box (aspect-ratio in CSS), so the box has its
// final size before any image arrives. The counter and dots sit on top of the
// photo, so changing slides never changes the height of anything.
export default function Gallery({ photos }: { photos: Photo[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== index) setIndex(i);
  };

  const go = (i: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div className="gallery">
      <div className="gallery__thumbs">
        {photos.map((p, i) => (
          <button
            key={p.src}
            type="button"
            className="thumb"
            aria-label={`Show photo ${i + 1} of ${photos.length}`}
            aria-current={i === index}
            onClick={() => go(i)}
          >
            <Image src={p.src} alt="" width={80} height={80} loading="lazy" unoptimized />
          </button>
        ))}
      </div>
      <div
        ref={track}
        className="gallery__track"
        data-testid="main-photo"
        role="region"
        aria-roledescription="carousel"
        aria-label="Product photos"
        tabIndex={0}
        onScroll={onScroll}
      >
        {photos.map((p, i) => (
          <div
            key={p.src}
            className="slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${photos.length}`}
          >
            <Image
              src={p.src}
              alt={p.alt}
              fill
              sizes="(min-width: 1024px) 700px, (max-width: 600px) 100vw, 600px"
              style={{ objectFit: "cover" }}
              // Photo 1 is the LCP image: eager and high priority. The rest wait.
              preload={i === 0}
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "auto"}
              unoptimized
            />
          </div>
        ))}
      </div>
      <span className="gallery__count" aria-hidden="true">
        {index + 1} / {photos.length}
      </span>
      <span className="gallery__dots" aria-hidden="true">
        {photos.map((p, i) => (
          <i key={p.src} className={i === index ? "is-on" : undefined} />
        ))}
      </span>
    </div>
  );
}
