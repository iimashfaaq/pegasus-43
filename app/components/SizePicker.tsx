"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { bagCap, fmtSize, PER_CUSTOMER_LIMIT, type SizeStock } from "../lib/stock";
import { useLiveStock } from "../lib/useLiveStock";

function messageFor(size: SizeStock | undefined): string {
  if (size?.stock_status === "low_stock") return `Only ${size.stock_quantity} left`;
  return "";
}

const isSoldOut = (s: SizeStock) => s.stock_status === "sold_out";
const sizeName = (s: SizeStock) => `M ${fmtSize(s.size_us_men)} / W ${fmtSize(s.size_us_women)}`;

const BAG_TIMEOUT_MS = 10_000;
const BAG_KEY = "pegasus-43-bag";

// idle -> adding -> idle (count goes up) | failed. Sold out comes back as a stock update.
type BagState = "idle" | "adding" | "failed";

type BagResult = { status: "added" } | { status: "limit"; max: number } | { status: "sold_out" | "failed" | "offline" };

// Pairs per SKU, kept in the browser so the bag survives a reload.
type Bag = Record<string, number>;

function loadBag(): Bag {
  try {
    const raw = JSON.parse(localStorage.getItem(BAG_KEY) ?? "{}");
    const bag: Bag = {};
    for (const [sku, n] of Object.entries(raw)) if (Number.isInteger(n) && (n as number) > 0) bag[sku] = n as number;
    return bag;
  } catch {
    return {};
  }
}

function saveBag(bag: Bag) {
  try {
    localStorage.setItem(BAG_KEY, JSON.stringify(bag));
  } catch {
    // Private mode or storage full: the bag still works until reload.
  }
}

// Message when the shopper has as many of a size as they may have. Each fits one
// line on a 320 px phone.
function capNote(inBag: number): string {
  return inBag >= PER_CUSTOMER_LIMIT
    ? `Limit ${PER_CUSTOMER_LIMIT} per customer, ${inBag} in your bag`
    : `Only ${inBag} left, and it's in your bag`;
}

async function postToBag(sku: string, qty: number): Promise<BagResult> {
  if (!navigator.onLine) return { status: "offline" };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), BAG_TIMEOUT_MS);
  try {
    const res = await fetch("/api/bag", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sku, qty }),
      cache: "no-store",
      signal: controller.signal,
    });
    if (res.ok) return { status: "added" };
    if (res.status === 409) {
      const body = await res.json().catch(() => ({}));
      if (body.status === "limit" && Number.isInteger(body.max)) return { status: "limit", max: body.max };
      return { status: "sold_out" };
    }
    return { status: "failed" };
  } catch {
    return { status: navigator.onLine ? "failed" : "offline" };
  } finally {
    clearTimeout(timeout);
  }
}

type StepperProps = {
  variant: "page" | "bar";
  name: string;
  count: number;
  atCap: boolean;
  busy: boolean;
  onAdd: () => void;
  onRemove: () => void;
  plusRef: (el: HTMLButtonElement | null) => void;
  minusRef: (el: HTMLButtonElement | null) => void;
};

// Replaces Add to Bag once a pair of the size is in the bag: − count +, in exactly
// the box the button had, so swapping one for the other moves nothing.
function Stepper({ variant, name, count, atCap, busy, onAdd, onRemove, plusRef, minusRef }: StepperProps) {
  const label = busy ? "Adding…" : `${count} in bag`;
  return (
    <div className={`stepper stepper--${variant}`} role="group" aria-label={`${name} in your bag`} data-testid={`bag-stepper-${variant}`}>
      <button
        ref={minusRef}
        type="button"
        className="stepper__btn"
        data-testid={`bag-remove-${variant}`}
        aria-label={count === 1 ? `Remove ${name} from bag` : `Remove one pair of ${name}`}
        disabled={busy}
        onClick={onRemove}
      >
        <span aria-hidden="true">−</span>
      </button>
      <span className="stepper__count" data-testid={`bag-count-${variant}`}>
        <span key={label}>{label}</span>
      </span>
      <button
        ref={plusRef}
        type="button"
        className="stepper__btn"
        data-testid={`bag-add-${variant}`}
        aria-label={`Add another pair of ${name}`}
        // aria-disabled, not disabled: a tap at the cap still explains the limit.
        aria-disabled={atCap || busy || undefined}
        aria-busy={busy || undefined}
        onClick={onAdd}
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  );
}

type Props = { sizes: SizeStock[]; productName: string; price: number };

export default function SizePicker({ sizes: initialSizes, productName, price }: Props) {
  const { sizes, stale, apply } = useLiveStock(initialSizes);
  const [selected, setSelected] = useState<number>(-1);
  // Index of a selected size that sold out in a stock update.
  const [lost, setLost] = useState<number>(-1);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  // The slot that holds Add to Bag or the stepper. Watched for the sticky bar.
  const addRef = useRef<HTMLDivElement>(null);
  // Focus targets that come and go as the button and stepper swap.
  const focusEls = useRef<Record<string, HTMLButtonElement | null>>({});
  const pendingFocus = useRef<string | null>(null);
  const focusRef = (key: string) => (el: HTMLButtonElement | null) => {
    focusEls.current[key] = el;
  };
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Sticky bar shows once the in-page Add to Bag button is above the viewport.
  const [barOn, setBarOn] = useState(false);
  const [bag, setBag] = useState<BagState>("idle");
  const [bagNote, setBagNote] = useState("");
  const [bagItems, setBagItems] = useState<Bag>({});
  // Read after mount: the server render has no bag, and the label swap moves nothing.
  useEffect(() => setBagItems(loadBag()), []);
  const setCount = (sku: string, n: number) =>
    setBagItems((prev) => {
      const next = { ...prev, [sku]: n };
      if (n <= 0) delete next[sku];
      saveBag(next);
      return next;
    });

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
    lostSize && isSoldOut(lostSize) ? `${sizeName(lostSize)} just sold out` : bagNote || messageFor(current);

  const select = (i: number) => {
    setSelected(i);
    setLost(-1);
    if (bag !== "adding") {
      setBag("idle");
      setBagNote("");
    }
  };

  const inBag = current ? (bagItems[current.sku] ?? 0) : 0;

  // After the button and the stepper swap, put focus where the shopper's tap was.
  useEffect(() => {
    const key = pendingFocus.current;
    const el = key ? focusEls.current[key] : null;
    // The target may not exist yet (still "Adding…"): try again on the next render.
    if (!el) return;
    pendingFocus.current = null;
    el.focus({ preventScroll: true });
  });

  // `from` says which control was used ("page" or "bar"), to keep focus there.
  const removeFromBag = (from: "page" | "bar") => {
    if (!current || inBag <= 0 || bag === "adding") return;
    const n = inBag - 1;
    setCount(current.sku, n);
    setBag("idle");
    setBagNote(n > 0 ? `Removed one · ${n} in bag` : `Removed ${sizeName(current)} from your bag`);
    if (n === 0) pendingFocus.current = `add-${from}`;
  };

  const addToBag = async (from: "page" | "bar" = "page") => {
    if (!current || !canAdd || bag === "adding") return;
    if (inBag === 0) pendingFocus.current = `plus-${from}`;
    const size = current;
    // Already holding as many as allowed: say so without asking the server.
    if (inBag >= bagCap(size)) {
      setBagNote(capNote(inBag));
      return;
    }
    setBag("adding");
    setBagNote("");
    const result = await postToBag(size.sku, inBag + 1);
    // Only a successful add brings up the stepper to move focus into.
    if (result.status !== "added") pendingFocus.current = null;
    if (result.status === "added") {
      const n = inBag + 1;
      setCount(size.sku, n);
      setBag("idle");
      setBagNote(n >= bagCap(size) ? capNote(n) : `Added ${sizeName(size)} · ${n} in bag`);
    } else if (result.status === "limit") {
      // Stock fell since the page loaded: keep what fits, and say how many that is.
      const n = Math.min(inBag, result.max);
      if (n !== inBag) setCount(size.sku, n);
      setBag("idle");
      setBagNote(capNote(n));
    } else if (result.status === "sold_out") {
      // The server knows better: mark it sold out, which clears the selection and
      // shows "just sold out" through the same path as a stock update.
      setBag("idle");
      setBagNote("");
      apply([{ sku: size.sku, stock_status: "sold_out", stock_quantity: 0 }]);
    } else {
      setBag("failed");
      setBagNote(
        result.status === "offline"
          ? "You're offline. Reconnect and try again."
          : "Couldn't add to bag. Please try again.",
      );
    }
  };

  const busy = bag === "adding";
  const atCap = !!current && inBag >= bagCap(current);
  // Stepper once this size is in the bag. While the first pair is being added
  // the button stays, showing "Adding…".
  const showStepper = canAdd && inBag > 0;
  const addLabel = bag === "adding" ? "Adding…" : "Add to Bag";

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
        {/* Always in the DOM with a fixed height, so showing it moves nothing. */}
        <p className="sizes__stale" data-testid="stock-stale" role="status">
          {stale ? "Stock may be out of date" : ""}
        </p>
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
        {/* New element per message: replacing text in place after a network reply
            is counted as a (tiny) layout shift; swapping the node is not. */}
        {message && <span key={message}>{message}</span>}
      </p>
      {/* Fixed 56 px slot: the button and the stepper both fill it exactly. */}
      <div ref={addRef} className="add-slot">
        {showStepper ? (
          <Stepper
            variant="page"
            name={sizeName(current!)}
            count={inBag}
            atCap={atCap}
            busy={busy}
            onAdd={() => addToBag("page")}
            onRemove={() => removeFromBag("page")}
            plusRef={focusRef("plus-page")}
            minusRef={focusRef("minus-page")}
          />
        ) : (
          /* aria-disabled (not disabled) while adding keeps focus on the button. */
          <button
            ref={focusRef("add-page")}
            type="button"
            className="add-btn"
            data-testid="add-to-bag"
            data-state={bag}
            disabled={!canAdd}
            aria-disabled={busy || undefined}
            aria-busy={busy || undefined}
            onClick={() => addToBag("page")}
          >
            {/* New element per label, for the same reason as the message line. */}
            <span key={addLabel}>{addLabel}</span>
          </button>
        )}
      </div>

      {/* Phone only. position: fixed and moved with transform/opacity only, so it
          never moves page content. The page keeps room for it from first paint. */}
      <div className={`buybar${barOn ? " is-on" : ""}`} data-testid="buy-bar" aria-hidden={!barOn} inert={!barOn}>
        <div className="buybar__in">
          <div className="buybar__info">
            {/* New key per size restarts the short fade when the size changes. */}
            <p key={current?.sku ?? "none"} className="buybar__size">
              {current ? sizeName(current) : "Select a size"}
            </p>
            <p className="buybar__sub">
              {productName} · ${price.toFixed(0)}
            </p>
          </div>
          {showStepper ? (
            <Stepper
              variant="bar"
              name={sizeName(current!)}
              count={inBag}
              atCap={atCap}
              busy={busy}
              onAdd={() => addToBag("bar")}
              onRemove={() => removeFromBag("bar")}
              plusRef={focusRef("plus-bar")}
              minusRef={focusRef("minus-bar")}
            />
          ) : (
          <button
            ref={focusRef("add-bar")}
            type="button"
            className="buybar__btn"
            data-state={canAdd ? bag : undefined}
            aria-disabled={(canAdd && busy) || undefined}
            aria-busy={(canAdd && busy) || undefined}
            onClick={
              canAdd
                ? () => addToBag("bar")
                : () => {
                    // No size yet: take the shopper back to the grid instead.
                    headingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                    refs.current[tabStop]?.focus({ preventScroll: true });
                  }
            }
          >
            <span key={canAdd ? addLabel : "choose"}>{canAdd ? addLabel : "Choose size"}</span>
          </button>
          )}
        </div>
      </div>
    </section>
  );
}
