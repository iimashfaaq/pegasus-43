// Lighthouse CI config. Throttling/screen settings come from lighthouse.config.cjs,
// which mirrors "Web Platform Slow 4G Mobile Check Profile.yaml". The score
// threshold is read from speed-budget.json so the budget file stays the source of truth.
const budget = require("./speed-budget.json");

// LHCI_URL points the run at a deployed page (the post-deploy workflow sets it
// to the live Vercel URL). Without it, the check builds and serves the app locally.
const liveUrl = process.env.LHCI_URL;

module.exports = {
  ci: {
    collect: {
      ...(liveUrl ? {} : { startServerCommand: "npm run start", startServerReadyPattern: "Ready" }),
      url: [liveUrl || "http://localhost:3000/"],
      numberOfRuns: 3,
      settings: { configPath: "./lighthouse.config.cjs" },
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: budget.performance_score_min / 100 }],
        // Budget requires 0 px of size-grid movement; any layout shift fails.
        "cumulative-layout-shift": ["error", { maxNumericValue: 0 }],
      },
    },
    upload: { target: "temporary-public-storage" },
  },
};
