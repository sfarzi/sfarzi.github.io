# Developer guide

This guide documents implementation decisions. It is not a new CPC methodology.

## Design contract

1. Keep the visual first view short; reveal deeper content only through explicit selection.
2. All scientific nodes must have a source, limit and four depth entries. Technical detail that is absent from the manuscript must remain absent rather than being extrapolated.
3. Preserve the six-stage workflow separately from the six-row check ledger. Registration is not a graded check; Virtual is not always mandatory.
4. Never translate failed qualification into an automatic clinical Fail. No clinical-grade classifier is implemented.
5. The example is locked to the paper's four scenarios. Changing scenario selects another stipulated manuscript replay; it does not retrospectively tune thresholds.

## Content records (`src/content.js`)

The factory `node(id,title,source,limit,levels,children)` creates a stable scientific node. `id` is unique and URL-safe. `levels` contains four strings, ordered See/Understand/Specify/Formalise. `limit` is always visible. `children` holds independently accessible activities. The controller indexes these records and creates standard detail nodes directly from the source table data. A standard row is `[name, requiredEvidence, failureConsequence, highRiskFlag]`; all are core Y. The claim records extend nodes with `family` and `requirements`.

When updating a manuscript version, change only the relevant content records, update the source reference and inventory tests, then rebuild and retest. Do not put new scientific rules into rendering code.

## Engine API (`src/engine.js`)

- `virtualRequired(claim, {crossWorld, paired}) -> boolean`: applicability only (C.1).
- `decide(records, requireVirtual) -> {grade,reasons,active}`: grade aggregation (C.4). `records` is an object keyed by the check names defined in `mandatory`; each value has `grade` and optional `reasons`.
- `interval({lower,upper,tolerance,estimate,competitor,maxWidth})`: pure integer-basis-point arithmetic for the Appendix E interval demonstration. `competitor` is a lower boundary for the competing half-line. Validates the inputs. Does not grade evidence.
- `replay(id)`: fixed baseline/width/assumption/contradiction cases. Returns numerical arithmetic, stipulated records and aggregate decision.

Engine has no network, random state, DOM, or UI dependency. Node tests import it directly. Missing mandatory inputs are conservative I-E. The ledger offers hypothetical grades explicitly chosen by the user; real clinical inputs cannot be uploaded. The four replay grades are sourced from Appendix E rather than inferred from the point estimate.

## State and rendering (`src/app.js`)

Hash routes work without server routing. Example: `#realities?node=observed-standard-2&depth=2` opens the Temporal validity standard at Specify. `#example?scenario=width&step=5` opens the last stage of Scenario A. `claim=CC-ITE` applies the selected claim lens; `step` is zero-based. `readRoute` validates identifiers and bounds. `go` writes the next route; `hashchange` restores the content. The transient ledger inputs and standard filters are session-local in memory (not encoded into the URL); claim, scientific node, depth, scenario and stage are encoded. No cookies or patient data are stored.

`renderers` maps the seven main pages to HTML-producing functions. `pane` is the shared depth/detail component. `graph`, `numberLine`, and `workflow` implement the scientific figures using responsive SVG or semantic native buttons. `standards` and `standardTiles` provide filter/search and nested standard detail. `decisionExplorer` uses the pure engine and exposes Table C.1 criteria. `example` shows the paper's inputs and grades in stages; realised numerical reference evidence appears at Stage 3. The original supplied diagrams are optionally shown as embedded images. `esc` escapes text inserted into markup; only known manuscript records and allowlisted route values populate scientific views.

Event handlers are delegated from the document. Native buttons, form controls, focus indication and semantic labels support keyboard access. On mobile the detail pane stacks beneath the visual and selection focuses the new heading. Reduced-motion preference disables animated transitions. Print styling hides navigation and prints the illustrative report. No external libraries or runtime assets are used.

## Testing and changes

The engine suite exhaustively compares the non-compensatory rule to all 972 combinations, tests missing records, reason-code union, applicability and all Appendix E calculations, and verifies scientific inventory counts. The browser suite loads the built document offline, traverses real controls and hash views, verifies actual outcomes, and checks reflow. Its logs are included as reproducibility evidence, not a claim of formal accessibility or scientific validation.

After edits: `python build.py`, `node --test tests/engine.test.js`, `python tests/browser_test.py`. Before publishing, obtain author review of paraphrases and formula presentation, conduct an accessibility and usability review, verify actual browser/hosting deployment, and check any new manuscript version against the source inventory.

## Public-first version 2

The source data and engine are separated from the public presentation. `publicClaims`, `families`, `publicStage`, `glyph`, `animatedTwin`, `flowDiagram` and the page renderers in `app.js` implement the public visual layer. `pane` renders only a selected node and one depth; no default technical pane is rendered. The `manuscriptPhrases` mapping in `content.js` retains source wording for the primary explanations. `style.css` appends the public-first styles using the original theme variables.

`step` changes reset depth to 0; `scenario` changes restart the worked example. Scenario choices are revealed only after the final verdict. Registration criteria remain fixed and numerical inputs are never retuned. The five-scene film uses inline SVG art and finite CSS transitions. The controller owns one six-second timer; it starts when visible, stops on navigation, and supports explicit play/pause, replay and scene selection. Reduced motion disables automatic playback; manual chapter navigation still works. `exampleFramework(step)` renders the active stage independently of the ledger. `workflowOutcomes()` and `outcomeReasons()` render deep-linkable outcome explanations. No external requests are needed.

The original global status banner is deliberately removed from the public overview; maintain the research-status disclosure in Foundations and the hypothetical labels in the example and its report.

Browser regression tests check default absence of technical controls, family expansion, all standards and claim classes, depth progression, the ledger, manuscript replays, and horizontal reflow at 360, 768 and 1440 pixels. These are automated functional tests, not formal usability or accessibility certification.
