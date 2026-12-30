# In Silico Clinical Trial Workbench — v2.0.0

## Start immediately
Extract the ZIP and open **dist/ClinicalTrialWorkbench.html** in a modern browser. The file runs offline. Choose **Load example** on the opening screen, read the research notice and select **View example results**. The nine-year CHDT example enrols 2,000 participants per arm at baseline. The first two displayed trajectories illustrate predictions changing from 0 to 1 for placebo participant 27 at Year 8 and statin participant 31 at Year 7. These choices affect only the portraits. The separate **Load example** shortcut in Trial protocol still uses the first ten eligible participants per arm at the selected follow-up duration.

Dementia is the default primary outcome. The whole-cohort chart shows the statin minus placebo difference in the observed percentage flagged at each visit with 95% Newcombe–Wilson intervals. Baseline is a reference. These are unadjusted comparisons of preassigned groups with missing visits. They cannot establish a causal effect. The flag can reverse and is not a measure of cumulative incidence. **Save PDF** downloads the chart and all planned outcomes through the chosen horizon, including values for the two participants on screen.

The deployed layout uses dist/index.html and the external assets. Serve over HTTPS or localhost (SHA-256 provenance requires a secure browser context). For a local HTTP preview: `python -m http.server 8000 --bind 127.0.0.1 --directory dist`.

## Three stages
1. In Trial protocol, set the intervention, follow-up duration and additional measures. Select a measure chip to see its distribution. Open Analysis settings for the primary endpoint, assessment visit and eligibility mode.
2. Enrolment: choose baseline criteria per arm; use the ID search separately. Set target sample sizes directly. Enrol in order, by seeded random sample or from individual profiles. Apply criteria removes incompatible selected IDs. Criteria can differ across arms; this is not random allocation. Seed is set before enrolment. Ten per arm remains the example, not the limit.
3. Results: see assessment summaries, within-participant change and between-arm contrasts, confidence intervals, missing-outcome counts, baseline balance, trends and individual trajectories. The visit selector and accessible tables provide alternatives to chart clicking. Save protocol JSON, export visit CSV and export analysis CSV.

**Baseline mode:** eligibility depends only on baseline records and baseline filters; no future measurements are required. Missing follow-up stays in the enrolled denominator. Analysis uses available observations for each measure separately.
**Complete-case exploration:** selected outcomes/markers must be available at the assessment visit. This conditions on future data and can bias comparisons; it is not conventional clinical trial enrolment.

## Statistical methods and limitations
- Continuous assessment summaries display means and conservative two-sided t intervals. Contrasts are intervention minus control. The primary baseline-aware contrast is the difference between mean changes, calculated using baseline and follow-up observations from the same participant within each arm. Welch intervals use conservative tabulated t critical values (degrees of freedom rounded down).
- Binary summaries show percentage coded 1 and Wilson score intervals. Risk differences in percentage points use Newcombe's Wilson-based method. These are visit-specific proportions, not incidence or survival estimates.
- The balance table reports baseline means and standardised mean differences using the average within-arm variance; unavailable estimates remain blank. It is not a confounding adjustment. There is no ANCOVA regression, missing-data imputation, propensity adjustment, causal effect estimator or model-uncertainty quantification.
- Samples are independent preassigned arms, not paired counterfactual twins. Random sampling is within arms; it does not randomise treatment. Sampling intervals are illustrative approximations conditional on the generated records, not confidence in clinical efficacy, and may be inappropriate for nonrandom or dependent simulated cohorts.
- The supplied AD indicator has unexplained 1→0 reversions and prevalence jumps. The audit counts participants with such a reversal and flags changes of at least 20 percentage points between adjacent observed visit proportions. These are diagnostics, not evidence of a particular failure mechanism. No source values were corrected. The dementia flag is not validated as an endpoint.
- Unknown source units are labelled as source scale; the original CSV does not identify assay units. No units or clinical definitions are invented.

## Reproducibility
Protocol JSON saves app version, model/run, exact file names and SHA-256 digests, endpoint, horizon, mode, eligibility filters, seed, selection strategy, IDs, schema, estimand and analysis plan. Reopen via Data sources (the exact model pair must already be loaded); checksums are enforced for v2 protocols. Manual or mixed sampling is reproducible by the saved ID list, not necessarily by seed alone. Version 1 protocols are not guaranteed to reopen.
Original CHDT data:
- placebo.csv: b2726208e3139778c54d31839ac486a9b9df85bcec392bf84b36ad0053f7c7de
- statin.csv: e18cb760a7084c710afb8ec78029e2d08b0d41d828b200a2dbe6fc89f3e52e12

## Model interoperability
The model registry in src/index.html holds a common schedule (annual visits 0–9 by default), with per-model files, control label, treatment, version, outcome columns, optional measure list, binary fields, labels and units. Core required headers: patient_id, arm, visit. Use one file per arm, one row per participant and visit, unique ID within an arm and a baseline at visit 0. Non-comorbidity columns must match. Additional numeric fields may be missing; optional Gender and Race are categorical, medication (if present) must follow configured codes. Other categorical columns need a schema extension. Binary fields must be 0/1 or missing. The import panel supports control label, model/run, custom binary and outcome columns and JSON unit mappings. Source data remains browser-local for the session.

For more models, place compatible CSVs under data/ and register each pair in the JSON config. The current release is two-arm and annual-schedule based, not an arbitrary multi-arm or irregular-time trial engine. The CHDT training model itself is outside the website.

## Research use and citation
**Illustrative, model-generated data only. No real patient observations. These simulations do not establish any effect of statins on dementia. For non-commercial research only. Do not use for clinical decisions.**

Saeed Farzi, Sofia Michopoulou, Christopher Kipps and Rahman Attar (2026). *Intervention-Conditioned Counterfactual Human Digital Twin Generator*. [arXiv:2610.40664](https://arxiv.org/abs/2610.40664). [DOI](https://doi.org/10.48550/arXiv.2610.40664).

## Build and test
Use Node.js 24 or a compatible recent Node release:
```sh
npm ci
npm test
npm run build
```
Source: src/app.html, app.js (UI); trial.js, settings.js (schema, selection, restoration); analysis.js (intervals, reproducibility and validation); distribution.js, spectrum.html, plot.js (visualisations); workbench.css (layout). dist/ contains the browser-ready release; assets/ contains original branding and font licences. The ZIP excludes installed dependencies and Git history. The original private Site identity is in .openai/hosting.json; use a different identity for an independent deployment.

See TEST_REPORT.md for verification results.

### Enrolment profile amendment (29 December 2026)

The individual baseline profile excludes visit metadata from Patient measure. Numeric measures use a kernel-density violin with the selected participant, quartiles, mean, observed range, sample variance, SD, midrank percentile and missing count; categorical variables use frequency summaries. The profile table is replaced with a sex/gender-category-specific illustrative figure and labelled baseline measurements; unknown categories use a neutral figure. Illustrations are generic, not patient images. This is a presentation-only change: eligibility, model definitions, trial analysis and source data are unchanged.

### Protocol and enrolment amendment (29 December 2026)

Protocol no longer contains a Simulation model selector. Enrolment lists and baseline profiles display only the additional measures chosen in the protocol, and the known Placebo/Statin ID prefixes and padding are hidden in enrolment (raw IDs are unchanged). Choose **View enrolment statistics** under the two arm panels to see follow-up counts and diagrams for the whole cohort and each arm.

Choose one or more generators on the opening screen. The supplied data cover CHDT only. For GNet or CCHDT, import the corresponding control and treatment CSVs. The import links prefill the generator name. Until matching data are available the workbench identifies the CHDT baseline pool and blocks simulation for participants assigned to an unavailable generator. Use **Reset trial** to return to generator selection.

Open a participant ID. The **Human digital twin** dropdown beside **Enrol participant** sets the generator for this individual, including after enrolment. The active baseline source is the default when selected. Otherwise the first selected generator is the default. To add trajectories while preserving enrolment, choose **Add as alternative twin without changing enrolment** in Data sources. A participant can use an alternative only for the same named arms, matching raw participant ID and matching recorded baseline clinical fields, field schema, units and binary coding, sufficient model horizon and the selected eligibility mode. The researcher must establish source identity and provenance independently. This replays stored trajectories, not live AI inference. Selected alternative trajectories feed the existing analysis; protocol JSON records generator choices, assignments and checksums and visit CSV records twin name/version. Older saved protocols without assignments default to the original source.

### Compact protocol and baseline profile (29 December 2026)

Trial protocol displays intervention, follow-up duration and additional measures. The endpoint summary appears inside Analysis settings. Baseline statistics and data quality details expand on request. The existing assessment schedule and eligibility rules are retained.

Open a participant ID and select a characteristic around the illustration to update the plot. The comparison uses all recorded baseline values in that source arm. The continuous chart labels the individual value, midrank percentile, mean, sample standard deviation, sample variance, minimum, first quartile, median, third quartile and maximum. The violin uses the same Gaussian density estimate as before. The chart displays two decimal places and retains larger integer parts. Counts remain integers. A dash indicates an unavailable statistic, including sample standard deviation and variance for a single observation. Binary measures use category frequencies. Choose additional measures in the protocol to populate an empty profile.

### Participant trajectories and one-click enrolment (29 December 2026)

**Enrol both arms** fills the remaining places in each preassigned arm using the trial seed and eligibility criteria. Your manual selections stay in place. If either target cannot be met, both selections stay as they were. Sampling within an arm does not randomise treatment.

In **Results**, select an arm and participant. Select baseline or a year on the horizontal timeline to open the same illustrated profile used in Enrolment. Choose a measure around the figure to see its value and distribution. Escape closes the profile and returns focus to the visit.

Each Results plot uses the enrolled participants in that arm at that visit, with each participant's assigned generator. The plot gives the observed count, total enrolled and missing count. An absent value has no marker and is never carried forward. Continuous measures use an annotated violin and categorical measures use frequencies. The Enrolment profile keeps its original baseline reference pool.

The links below the timeline open the treatment comparison, longitudinal analysis, statistical results, baseline balance and visit details. Profile measurements use two decimal places. The shorter on-screen IDs retain their arm context. The protocol and CSV files keep the source identifiers.

### Results for the full protocol (30 December 2026)

The five analysis links use the primary endpoint and the additional measures selected in Trial protocol. The primary assessment labels one visit. Follow-up duration determines the entire schedule from baseline onwards. Load example retains the selected measures, assessment, eligibility mode and follow-up duration.

- **Treatment comparison** shows the difference between arms at each visit. The second line for a continuous measure shows the difference in changes from baseline. Select a cell for estimates, sample sizes and intervals.
- **Longitudinal analysis** shows a chart per measure. Use Details to inspect the two selected participants and the between-arm contrast over time. The participants are independent selections from their respective arms.
- **Statistical results** shows the two arm means or percentages with observed counts. Select a cell to see its distribution, descriptive statistics and missing counts.
- **Baseline balance** uses only the selected measures at baseline. **Visit details** shows each selected participant across the full protocol, distinguishing absent visits from missing values.

The analysis CSV includes one row per measure per scheduled visit, including rows without observations. The primary assessment is marked separately. The estimate is a baseline mean difference for continuous measures at baseline, a difference in within-participant changes at follow-up, or a visit-specific percentage-point difference for binary measures. Raw visit differences and each arm's estimates are separate columns. Counts for a change require both baseline and follow-up. Intervals exclude model uncertainty. Additional comparisons are exploratory.

The full research notice, citation and copy button are available from the research link at the top. The contact footer contains email, LinkedIn and personal website links.
