"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { fmtSize, type SizeStock } from "../lib/sizes";
import { useLiveStock } from "../lib/useLiveStock";

function messageFor(size: SizeStock | undefined): string {
  if (size?.stock_status === "low_stock") return `Only ${size.stock_quantity} left`;
  return "";
}

const isSoldOut = (s: SizeStock) => s.stock_status === "sold_out";

type Props = { sizes: SizeStock[]; productName: string; price: number };

export default function SizePicker({ sizes: initialSizes, productName, price }: Props) {
  const sizes = useLiveStock(initialSizes);
  const [selected, setSelected] = useState<number>(-1);
  // Index of a selected size that sold out in a stock update.
  const [lost, setLost] = useState<number>(-1);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const addRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Sticky bar shows once the in-page Add to Bag button is above the viewport.
  const [barOn, setBarOn] = useState(false);

  useEffect(() => {
    const btn = addRef.current;
    if (!btn) return;
    // The root reaches far below the viewport, so the only edge the button can
    // cross is the top one. A fast fling or a jump link that skips past the
    // viewport in one frame still flips the state.
    const io = new IntersectionObserver(([e]) => setBarOn(!e.isIntersecting), {
      rootMargin: "0px 0px 100000px 0px",
    });
    io.observe(btn);
    return () => io.disconnect();
  }, []);
  const current = selected >= 0 ? sizes[selected] : undefined;
  const canAdd = !!current && !isSoldOut(current);

  // A stock update can sell out the selected size: drop the selection and say so.
  if (current && isSoldOut(current)) {
    setSelected(-1);
    setLost(selected);
  }

  const lostSize = lost >= 0 && selected < 0 ? sizes[lost] : undefined;
  const message =
    lostSize && isSoldOut(lostSize)
      ? `M ${fmtSize(lostSize.size_us_men)} / W ${fmtSize(lostSize.size_us_women)} just sold out`
      : messageFor(current);

  const select = (i: number) => {
    setSelected(i);
    setLost(-1);
  };

  // Next available (not sold-out) index from `from` in direction `step`; -1 if none.
  const findAvailable = (from: number, step: number) => {
    for (let i = from; i >= 0 && i < sizes.length; i += step) {
      if (!isSoldOut(sizes[i])) return i;
    }
    return -1;
  };

  // Roving tabindex + arrow keys, per the ARIA radio group pattern.
  // Sold-out sizes are disabled, so arrow keys skip over them.
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const cols = 4;
    const moves: Record<string, number> = {
      ArrowRight: 1,
      ArrowDown: cols,
      ArrowLeft: -1,
      ArrowUp: -cols,
    };
    let next = -1;
    if (e.key in moves) {
      const step = moves[e.key];
      const target = i + step;
      if (target >= 0 && target < sizes.length) {
        next = isSoldOut(sizes[target]) ? findAvailable(target, step > 0 ? 1 : -1) : target;
      }
    } else if (e.key === "Home") next = findAvailable(0, 1);
    else if (e.key === "End") next = findAvailable(sizes.length - 1, -1);
    else return;
    e.preventDefault();
    if (next < 0) return;
    select(next);
    refs.current[next]?.focus();
  };

  const tabStop = canAdd ? selected : findAvailable(0, 1);

  return (
    <section className="sizes" aria-labelledby="size-heading">
      <div className="sizes__head">
        <h2 id="size-heading" className="sizes__heading" ref={headingRef}>
          Select size
        </h2>
      </div>
      <div
        className="size-grid"
        data-testid="size-grid"
        role="radiogroup"
        aria-labelledby="size-heading"
        style={{ ["--rows" as string]: Math.ceil(sizes.length / 4) }}
      >
        {sizes.map((s, i) => {
          const soldOut = isSoldOut(s);
          const isSel = i === selected;
          const men = fmtSize(s.size_us_men);
          const women = fmtSize(s.size_us_women);
          const status =
            s.stock_status === "low_stock" ? ", low stock" : soldOut ? ", sold out" : "";
          return (
            <button
              key={s.sku}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isSel}
              aria-label={`Men's ${men}, women's ${women}${status}`}
              disabled={soldOut}
              tabIndex={i === tabStop ? 0 : -1}
              className={`size-btn size-btn--${s.stock_status}`}
              data-testid={soldOut ? "size-button-sold-out" : "size-button"}
              data-sku={s.sku}
              onClick={soldOut ? undefined : () => select(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
            >
              <span className="size-btn__men">M {men}</span>
              {/* Separate keys: a stock update swaps in a new element, so the
                  re-centred label is not counted as a layout shift. */}
              {soldOut ? (
                <span key="sold-out" className="size-btn__women">Sold out</span>
              ) : (
                <span key="women" className="size-btn__women">W {women}</span>
              )}
              {s.stock_status === "low_stock" && <span className="size-btn__dot" aria-hidden />}
            </button>
          );
        })}
      </div>
      <p className="size-msg" data-testid="size-message" aria-live="polite">
        {message}
      </p>
      <button ref={addRef} type="button" className="add-btn" disabled={!canAdd} aria-disabled={!canAdd}>
        Add to Bag
      </button>

      {/* Phone only. position: fixed and moved with transform/opacity only, so it
          never moves page content. The page keeps room for it from first paint. */}
      <div className={`buybar${barOn ? " is-on" : ""}`} data-testid="buy-bar" aria-hidden={!barOn} inert={!barOn}>
        <div className="buybar__in">
          <div className="buybar__info">
            {/* New key per size restarts the short fade when the size changes. */}
            <p key={current?.sku ?? "none"} className="buybar__size">
              {current ? `M ${fmtSize(current.size_us_men)} / W ${fmtSize(current.size_us_women)}` : "Select a size"}
            </p>
            <p className="buybar__sub">
              {productName} · ${price.toFixed(0)}
            </p>
          </div>
          <button
            type="button"
            className="buybar__btn"
            onClick={
              canAdd
                ? undefined
                : () => {
                    // No size yet: take the shopper back to the grid instead.
                    headingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                    refs.current[tabStop]?.focus({ preventScroll: true });
                  }
            }
          >
            {canAdd ? "Add to Bag" : "Choose size"}
          </button>
        </div>
      </div>
    </section>
  );
}
