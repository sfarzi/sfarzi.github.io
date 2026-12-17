# CPC interactive scientific companion

Website version 3.0.0 (decision engine unchanged) — educational implementation, not a validated clinical evaluation tool.

## Open and explore

Open `index.html` in a modern browser (Chrome, Edge, Firefox or Safari). It is a **self-contained HTML file**: CSS, JavaScript, scientific data and figure assets are embedded. No installation, backend, accounts, CDN or network connection is required. The site can also be hosted on any static server.

The navigation follows the manuscript: overview → double invisibility → claim taxonomy → three realities and qualification → six-stage lifecycle → worked example → foundations and limitations. Every page starts at **See** (Level 1). Click a scientific visual, then use the discreet **More detail** link to progress through Understand, Specify and Formalise; the preceding level can be restored with Less detail. The Foundations page remains available in the footer. Click the circles, diagram hotspots, claim classes, standards, pyramid bands and activity buttons to explore the content. The original figures are available under the corresponding interactive diagrams.

## Scientific scope and provenance

Primary source: *Concordance Plausibility Check for Intervention-Conditioned Human Digital Twins*, Farzi et al., supplied manuscript `Counterfactual_Evalution_framework_Nature_17_10_2026 (2).pdf`, 22 pages. The date in the filename is used to identify the supplied version, not a publication date. The supplied standalone diagrams are embedded as figure references. No additional clinical examples, external literature, patient data, new qualification standards or scientific decision rules have been introduced. Labels, visual transitions, condensed explanations and navigation are editorial presentation of the paper. Public-facing explanations are editorial paraphrases, not new scientific results. Detailed primary explanations use manuscript passages; table rows, formal notation and remaining technical summaries are transcribed or condensed from the same manuscript. Original source locations appear in scientific detail panels.

| Website component | Manuscript source |
|---|---|
| Overview and double invisibility | Abstract; §1; Fig. 1 |
| Claim explorer (nine classes in five families) | §2; Tables 1, B.1 and B.2 |
| Causal assumptions (A1–A6) | Appendix A; Eqs. A.1–A.6 |
| Three realities and informative tensions | §3; Fig. 2; Table 2; Appendix C.3 |
| Qualification (12 observed, 12 virtual, 11 knowledge) | Tables D.1–D.3 |
| Six evaluation stages and activities | §4; Fig. 3; Appendix C.1–C.6 |
| Hypothetical mandatory check ledger | Table C.1; Eq. 1/C.4 |
| Five Indeterminate reason codes | §4; Appendix C.6 |
| Four worked-example scenarios | Appendix E, pp. 18–20 |
| Methodological foundations and research limitations | Table A.1; Discussion |

The original manuscript defines a framework, not an empirical validation study. The optional medical LLM is described only within Knowledge Reality. No LLM is called. All 35 qualification standards are presented with their required evidence, failure consequence and core/high-risk indicators. No qualification verdict is computed. Where Appendix D supplies no universal quantitative assessment, the formal view explicitly states this rather than inventing an equation. Table D.3 includes its optional LLM-related requirements; read them in the context of the table's caption. Formula text uses Unicode/plain mathematical notation to remain self-contained.

## Architecture and source files

```
cpc-website/
  index.html                 # generated, single-file distributable website
  build.py                   # dependency-free Python 3 bundler
  src/
    index.template.html      # semantic shell and inline build placeholders
    style.css                # responsive design, accessibility, print styles
    content.js               # manuscript-derived records and source locations
    engine.js                # pure deterministic aggregation + example arithmetic
    app.js                   # state, navigation, rendering and interaction controller
  assets/                    # PNG renders of the supplied original figures
  tests/
    engine.test.js            # Node's built-in test runner
    browser_test.py           # Playwright/Chromium browser tests
    engine-results.txt        # executed test log
    browser-results.txt       # executed browser test log
  README.md
  DEVELOPER_GUIDE.md
```

### Rebuild

Edit the appropriate `src` file, then run:

```sh
python build.py
```

The build script embeds all assets in the template, writing `index.html`. Avoid hand-editing generated HTML: modifications will be overwritten by the next build. No npm install or framework build process is required. The deliberately lightweight architecture keeps the paper-derived educational website easy to inspect and deploy.

### Test

```sh
node --test tests/engine.test.js
# Browser tests: Python Playwright and a Chromium installation are required.
# Set CHROMIUM_PATH if the executable is not /usr/bin/chromium.
python tests/browser_test.py
```

Test run in the supplied development environment: **10 automated unit/inventory test groups passed**, including exhaustive verification of **972** grade combinations; **103 browser checks passed**. Browser coverage includes all 35 standard detail views, all nine formal claim classes, six formal assumptions, six stages, four manuscript scenarios, clickable trajectory/reality nodes, state and filter restoration, and horizontal overflow checks at 360, 768 and 1440 CSS pixels. No external network requests or JS exceptions were observed during the browser test. In this environment Chromium blocked both direct file navigation and localhost due to administrator policy; therefore the browser test loads the exact built HTML with Playwright's `set_content` and exercises its hash navigation and interactive controls. Direct file opening and deployment were not independently tested here. No full manual screen-reader/WCAG certification, clinical validation or user study has been performed. Print functionality is included but printed-page layout has not been separately certified.

## Decision engine boundaries

`decide(records, requireVirtual)` accepts already stipulated check grades. Its output follows Eq. C.4: any mandatory F → F; otherwise any I → I; otherwise P. An absent/invalid mandatory grade is I-E rather than P. Virtual is required under Appendix C.1 for CC-ITE, CC-PS, CC-ATTR, cross-world CC-STR, or where paired/pathway evidence is invoked. Otherwise it is excluded from the mandatory ledger. Reason codes are non-exclusive and are not ranked.

`interval` uses integer basis points (100 basis points = 1 percentage point) to calculate the numerical relations illustrated in Appendix E. The competing conclusion is a non-negative risk difference; a boundary touch counts as intersection. This is **point arithmetic only**, not an uncertainty-aware clinical grade. `replay` fixes the four manuscript scenarios and their explicitly stipulated grades. It never estimates an actual effect, qualifies evidence or performs a falsification test. No general-purpose clinical verdict engine exists here.

- Baseline: estimate −5%, reference −6% to −4%, tolerance 1 pp, expanded −7% to −3%, width 4 pp; conditional P.
- Scenario A: different preregistration with maximum width 3 pp; I-E even though the expanded region excludes the competing conclusion.
- Scenario B: same numerical results, A2 unresolved; I-A.
- Scenario C: different twin, estimate +6%, point distance 10 pp; F only under the stipulated qualified uncertainty-aware contradiction.

The report is an illustration, not clinical approval. Values are identified as registered, calculated or stipulated. All examples are explicitly hypothetical.

## Version 2 redesign

- Existing navy/blue/teal/gold theme, six-stage structure and evidence definitions retained.
- Homepage uses five illustrated scenes (six seconds each, 30 seconds total) to introduce the patient and digital twin before the treatment decision and the two worlds. Play, pause, replay and manual scene selection are available. Reduced-motion preferences disable autoplay and transitions.
- Each page opens with a single public-facing view. Detail panes and technical controls render only on explicit navigation.
- Claims reveal nine questions through five family tiles; qualification standards remain behind the selected reality's methodological view.
- The worked example advances through the six manuscript stages, with numerical calculations and scenario alternatives hidden behind optional controls. The final report contains the stipulated grades and calculated arithmetic.
- The site-wide status ribbon has been removed; the proposed and non-validated status remains in Foundations, and example qualifications remain local to the example.
- The existing deterministic decision engine is unchanged.

Run `python build.py`, `node tests/engine.test.js` and `python tests/browser_test.py`. The latter requires Playwright and Chromium.

### Version 3 refinements

- All three workflow outcomes open manuscript-based explanations in the existing detail pane. Indeterminate exposes all five reason codes as expandable items.
- The worked example shows a six-band framework with the active stage, its number and formal name. The stage map is an orientation aid, not a grading ledger.
- The scientific content module and decision engine are unchanged. All new introductory illustrations and plain-language text communicate existing manuscript concepts.

### Interactive prototype
The highlighted homepage link opens `prototype/CPC_Interactive_Prototype_v3.html`, bundled with this website. Keep the directory structure intact. Both pages work without external dependencies.
