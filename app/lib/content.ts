// Page copy and placeholder content for the launch page.
// PLACEHOLDERS: spec values shown as "TBC" and every review below are stand-ins
// for layout only. Replace them with real content when it is available.

// Photo 1 is the LCP image: the page loads it eagerly at high priority.
export const photos = [
  { src: "/photos/pegasus-43-side.avif", alt: "Running shoe, white with navy and green, outer side view" },
  { src: "/photos/pegasus-43-upper.avif", alt: "Close-up of the upper, laces and tongue" },
  { src: "/photos/pegasus-43-heel.webp", alt: "Rear three-quarter view showing the heel" },
];

export const description = {
  lede:
    "A daily trainer for the miles that make up most of your week. Soft enough for easy days, with enough bounce underfoot to pick up the pace when you want to.",
  features: [
    ["Responsive foam midsole.", "Cushions each landing and returns energy on toe-off."],
    ["Breathable mesh upper.", "Lightweight and airy, with a secure fit through the midfoot."],
    ["Durable rubber outsole.", "Grips wet and dry roads and holds up to high mileage."],
  ] as const,
  // value null = not confirmed yet, shown as "TBC".
  specs: [
    { label: "Drop", value: null as string | null, unit: "mm" },
    { label: "Weight (M 10)", value: null as string | null, unit: "g" },
    { label: "Use", value: "Road, daily" as string | null, unit: "" },
  ],
  more: [
    { title: "Materials & care", body: "Placeholder copy. Wipe clean with a damp cloth and air dry away from direct heat." },
    { title: "Delivery & returns", body: "Placeholder copy." },
  ],
};

export type Review = { stars: number; headline: string; body: string; author: string; fit: string };

// SAMPLE ONLY. These are not real customers and must never be shown as real.
export const sampleReviews: { distribution: number[]; fitPosition: number; items: Review[] } = {
  // Number of reviews per star rating, from 5 stars down to 1.
  distribution: [6, 3, 2, 1, 0],
  fitPosition: 0.52, // 0 = runs small, 1 = runs large
  items: [
    {
      stars: 5,
      headline: "Placeholder headline for a positive review",
      body: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.",
      author: "Sample Reviewer A",
      fit: "true to size",
    },
    {
      stars: 4,
      headline: "Placeholder headline for a mixed review",
      body: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.",
      author: "Sample Reviewer B",
      fit: "runs small",
    },
    {
      stars: 3,
      headline: "Placeholder headline for a critical review",
      body: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.",
      author: "Sample Reviewer C",
      fit: "true to size",
    },
  ],
};

export function ratingSummary(distribution: number[]) {
  const count = distribution.reduce((a, b) => a + b, 0);
  const total = distribution.reduce((sum, n, i) => sum + n * (5 - i), 0);
  return { count, average: count ? Math.round((total / count) * 10) / 10 : 0 };
}
