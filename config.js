// Ops Floor TV — view configuration
//
// Two configurations are provided below. Set USE which one is active by
// commenting/uncommenting at the bottom of the file.
//
//   v0 (rotate existing dashboards) — ship-today path. 3 dashboards × 5 min.
//   v1 (single unified scorecard)    — for the new dashboard once built.
//
// To add/remove a view: edit the relevant array, commit, push. The TV picks
// up the change on its next reload (~1 min via GitHub Pages CDN).

// ---- v0 — Rotate the 3 existing dashboards (ship-today path) ----
// Cycles through Email/Hour, Occupancy + Single Unit, and QAI dashboards.
// Each URL has &standalone=1 appended to strip Preset chrome.
const VIEWS_V0 = [
  {
    name: "Email/Hour by TL",
    url: "https://610430a5.eu5a.app.preset.io/superset/dashboard/233/?native_filters_key=m82ge8FAZcQ&standalone=1"
  },
  {
    name: "Occupancy + Single Unit (CS/FS)",
    url: "https://610430a5.eu5a.app.preset.io/superset/dashboard/296/?native_filters_key=vDN60Tqhz38&standalone=1"
  },
  {
    name: "QAI (Pass Rate)",
    url: "https://610430a5.eu5a.app.preset.io/superset/dashboard/456/?native_filters_key=3pufrEVGIkQ&standalone=1"
  }
];

// ---- v1 — Single unified scorecard dashboard (built later) ----
// Phase 1 of the plan: one dashboard with all 5 panels in Last Week / MTD /
// Target format. Phase 2 adds per-TL filter rotation by adding entries here.
const VIEWS_V1 = [
  {
    name: "Company-wide",
    url: "about:blank"  // TODO: replace with the unified dashboard URL once built
  }
  // Phase 2 example (uncomment & fill in once REPORTING_TO filter is added):
  // { name: "Eirini's team", url: "https://610430a5.eu5a.app.preset.io/superset/dashboard/<id>/?native_filters=...&standalone=1" },
];

// ---- Active configuration ----
// Switch this to VIEWS_V1 once the unified dashboard is built.
const VIEWS = VIEWS_V0;

// Milliseconds between view rotations. Set to 0 to disable rotation.
const ROTATION_MS = 5 * 60 * 1000;
