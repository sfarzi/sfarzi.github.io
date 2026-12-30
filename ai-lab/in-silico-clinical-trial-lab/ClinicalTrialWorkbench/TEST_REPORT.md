# Version 2 verification — 26 December 2026

## Automated
20 Node tests pass. Coverage: original source integrity, exact visit counts, membership and duplicate rejection, missing observations, distributions, CSV escaping, optional comorbidities, generic model schema and binary validation, baseline-versus-complete eligibility, hand-calculated interval/contrast cases, deterministic sampling, checksum-verified protocol restore, and dementia audit. Build succeeds. Source CSVs are byte-identical to the two originally supplied files.

## Browser QA (Chromium preview)
- Page loads with memory score and baseline eligibility defaults.
- Load example enrols 10 participants per arm; Run simulation yields 100 rows, 7 placebo and 5 statin observed at Y5. Endpoint missing counts 3 and 5 are visible.
- Results show arm intervals, assessment contrast, difference in paired within-participant changes, longitudinal charts and an accessible contrast table. No application-origin console errors observed in this tested workflow.
- Navigating from results back to protocol prompts before clearing previous results. Switching to complete-case yields 991 and 975 eligible participants at Y5, removes 8 no-longer-eligible enrolments and disables Run until targets are met.
- Browser screenshot visually inspected at desktop width.
- Not independently tested in Safari/Firefox, on touch devices or with a screen reader. No claim of WCAG conformance. Protocol save/restore and custom import are checked in Node; full file-dialog roundtrip not verified in the browser.

## Enrolment profile amendment — 29 December 2026

- 23 automated tests pass, including profile measure exclusions, figure category fallback, and violin summary edge cases.
- Build succeeds; CSV files unchanged.
- Chromium preview: Load example; female Placebo_0001 and male Placebo_0004 profile switch; numeric memory score violin with selected-participant marker and percentile; dropdown excludes visit metadata; Gender displays categorical frequencies instead of a numeric density. No application-origin error observed in the tested profile interactions. A browser-extension metadata error appeared, unrelated to the application.
- Desktop preview inspected. No new touch, screen-reader, Safari or Firefox testing was performed.

## Protocol and enrolment amendment — 29 December 2026

- 26 automated tests pass, including abbreviated IDs, measure filtering, shared-scale cohort statistics, alternative trajectory compatibility and assignment restoration/checksum rejection.
- Build succeeds; original CSVs unchanged.
- Chromium preview: protocol model selector absent; Load example enrols 10 per arm; table and profile show only the four selected additional measures; numeric participant IDs; 10 CHDT selectors in the placebo arm; click summary link reveals whole cohort and both arm box plots and click again collapses; run simulation reaches 20 participants and 100 visit records.
- Alternative assignment behaviour tested with a synthetic matched fixture in Node, not a second real model or browser import. No new cross-browser, screen-reader or touch testing.

## Compact protocol and profile — 29 December 2026

- 29 Node tests passed, including numeric presentation, chart annotations over widths from 250 to 900, and single-observation or missing participant values. The production and offline builds succeeded.
- Chrome desktop preview showed the short endpoint message with the three optional controls collapsed. Opening Analysis settings exposed them. View statistics revealed the baseline table.
- Loaded the example and opened participant 1. Verified the female illustration and age plot. Selecting Whole brain with Enter showed 1,022,023.44 and percentile 71.08. Participant 4 showed the male figure and the same plot updated to 979,468.31. The example simulation returned 20 participants and 100 visits, with 7 and 5 visits at year 5. Clearing all additional measures produced a link to select measures.
- Visual checks used Chrome desktop. Physical mobile devices, other browsers and screen readers were not tested in this revision.

## Generator selection and enrolment controls — 29 December 2026

- All 32 Node tests passed. New tests cover all 4,000 displayed IDs, selection of unavailable generators, separate assignments and the resolution of a matching alternative using a test fixture.
- Checked the two welcome views, required selection, Select all, Back, keyboard navigation, Analysis settings disclosure, Statin IDs, profile assignment and cohort statistics in desktop Chrome.
- Switching a participant to GNet showed a data import prompt. Switching back to CHDT allowed the fully enrolled trial to run. With CCHDT alone selected and no corresponding files, the example remained blocked and the import form prefilled CCHDT.
- The CHDT example returned 20 participants and 100 visits. Year 5 visit counts were 7 for placebo and 5 for statin. Both published CSVs have the original SHA-256 digests.
- No real GNet or CCHDT files were provided. Browser file import and protocol reopening, screen readers, mobile devices and other browsers were not tested in this revision.

## Participant trajectories and one-click enrolment — 29 December 2026

- All 38 automated tests passed. Coverage includes both arms from baseline through Year 9, missing visits, small samples, separate generator assignments and reproducible sampling that preserves manual selections.
- In the desktop Chrome preview, manually enrolled a participant, filled the remaining places in both arms and ran the trial. Switched arms, participants, visits and measures, checked focus after Escape and opened all five analysis links.
- The bundled CHDT example returned 20 participants and 100 visit records. At Year 5 the hippocampal volume plots used 7 of 10 placebo and 5 of 10 statin participants. Missing visits displayed no participant marker. Enrolment retained the original arm's baseline reference pool.
- Both the deployed layout and the self-contained HTML built successfully. The source and build CSV checksums match the original files.
- This pass covered desktop Chrome. It did not include physical mobile devices, screen readers, other browsers, protocol reopening or imports of external GNet or CCHDT files.

## Protocol-wide Results and contact footer — 30 December 2026

- All 48 automated tests passed. For six measures and nine follow-up years, 60 unique analysis rows included baseline and every follow-up. Tests checked values, differences, denominators, missing records, interval fields, complete cases, single endpoints and baseline balance.
- Desktop Chrome preview verified the five analysis links, the research notice disclosure and all three contact link destinations. The nine-year example retained the edited set of six measures. A standard enrolment trial showed seven measures including the primary endpoint through Year 9, and the analysis download started successfully. A three-year primary-only protocol showed one row through Year 3.
- The source and build CSVs matched the original checksums. This pass did not include a screen reader, physical mobile device or other browser.

## Welcome image and three Results panels — 30 December 2026

- All 52 automated tests passed. An independent count of dementia flags in both CSVs matched the plotted percentages and differences at every visit across all nine possible durations. Missing estimates remain unavailable.
- Chrome preview verified the opening example, research notice, nine-year results for 4,000 participants, red twin visits starting in Year 8 for placebo 27 and Year 7 for statin 31, and the five alphabetised links below the chart. The chart stayed on dementia when the Year 7 statin profile switched to memory score. A separate three-year trial ended at Year 3 in both the chart and treatment comparison.
- Chrome downloaded the results PDF. An independent run of the same export code produced seven pages with all nine years on every page. The bundled file ran at 390 px and the hosted layout was previewed at 768 px and desktop width. The HDT.webp welcome artwork retained the complete heading and both figures at all three widths. No application console errors were observed.
- Testing covered Chrome layouts, without physical touch devices, additional browsers or a screen reader. The source data and status of the unvalidated dementia flag remain unchanged.
