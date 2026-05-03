/**
 * content/index.js
 * -----------------------------------------------------------------------------
 * Aggregates every chapter file into a single course manifest read by app.js.
 * Each chapter file (ch01..ch11) sets a global PD_CHnn object; we collect them
 * in declaration order here.
 * -----------------------------------------------------------------------------
 */
window.PD_COURSE = {
  title: "Salesforce Platform Developer 1 — In-Depth Course",
  chapters: [
    window.PD_CH01,
    window.PD_CH02,
    window.PD_CH03,
    window.PD_CH04,
    window.PD_CH05,
    window.PD_CH06,
    window.PD_CH07,
    window.PD_CH08,
    window.PD_CH09,
    window.PD_CH10,
    window.PD_CH11
  ]
};
