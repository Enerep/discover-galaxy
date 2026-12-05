# Implementation steps

**Current stage.** Human RNA-seq interpretation works alongside source-checked draft maps for Alzheimer’s disease and dementia with Lewy bodies. Independent scientific review remains a future milestone.

Checkboxes distinguish implemented work from remaining milestones. Complete them in order unless a documented dependency allows parallel work. Check an item only after its acceptance criteria are met. Actual setup and check commands are in [README.md](README.md).

The [checkpoint plan](docs/checkpoints.md) now prioritizes interpreting experimental results and developing ideas to investigate. The curated evidence library has two disease maps. A separate pinned human pathway reference supports analysis. Further source curation and independent review remain separate future milestones.

## M0 — Establish the foundation

- [x] Define the Alzheimer's MVP and its limits in [README.md](README.md) and [docs/product.md](docs/product.md).
- [x] Record agent and contributor instructions.
- [x] Document the architecture, data contract, evidence policy, and technical decisions.
- [x] Write this implementation and validation plan.

**Done when:** the documents agree on scope, distinguish plans from working features, and link to one another correctly.

## M1 — Build a runnable vertical slice

The smallest useful flow is: search → select an entity → inspect a relationship → open its original evidence.

- [x] Scaffold `apps/web/` with React, TypeScript, Vite, React Three Fiber, and native Three.js controls; record supported runtime versions and commit a lockfile. Drei is unnecessary for this slice.
- [x] Add actual install, development, typecheck, test, and production-build commands to the README. Lint tooling has not been introduced.
- [x] Create the dataset adapter, machine-readable schema, and validator from [docs/data-model.md](docs/data-model.md). Reject broken IDs and uncited claims, including during development.
- [x] Curate a source-checked development snapshot in `data/alzheimers/`, with valid identities, cited relationships, source context and recorded reuse/publication-status checks or explicit unresolved fields.
- [x] Render selectable nodes and relationships with a legend, restrained motion, and a clear selected state.
- [x] Add alias-aware local search, an entity panel, and a relationship/evidence panel.
- [x] Add a synchronized searchable list, keyboard access to selection and evidence, reduced-motion support, and a WebGL failure state.
- [x] Handle loading, invalid data, no results, and missing optional metadata without inventing content.
- [x] Run the implemented checks and exercise the search-to-evidence flow in desktop/mobile browser tests, including WebGL failure. See [verification](docs/verification.md).

The current snapshot has 45 source-linked entities, 49 draft claims and 49 evidence records, including the original four variant-scoped association findings. The interface uses **Source-checked draft**. The owner has deferred independent scientific review and authorized continued development; the separate future scientific-release gate remains intact. Actual source checks, reuse status, unknown releases and publication-status limits stay recorded. Synthetic fixtures remain isolated in tests.

**Done when:** a clean local setup runs with no service credentials, and a user can search for Alzheimer's, select APOE, inspect a source-checked draft relationship, and open its cited evidence through graph or list. Independent scientific approval belongs to the future release milestone.

The source-checked development journey is usable now; structural checks never manufacture scientific approval.

### Explorer UX refinement

- [x] Record [standing design requirements](docs/design.md) and make `master` the explicit default and merge-target branch in the agent guide.
- [x] Simplify the workspace to one search field, one type filter, one Graph/List switch, and a readable evidence panel.
- [x] Put original-paper links before detailed study metadata; preserve claim context and limitations in disclosures.
- [x] Add keyboard search-result navigation, visible zoom/reset controls, and explicit mobile evidence/back navigation without automatic page scrolling.
- [x] Smooth selection, camera movement, and disclosure transitions; honor reduced motion and verify that graph rendering settles at rest.
- [x] Exercise the revised desktop, touch/mobile, and WebGL-fallback flows in browser checks. Scientific release criteria remain pending.
- [x] Record the owner's copy and UX/DX/AX rules in `AGENTS.md`; group controls, remove repeated labels/instructions, share citation formatting and retain scientific context in disclosures.

### Focused graph navigation

- [x] Start with the selected entity and direct connections, expand one additional level and restore prior graph/search scopes with bounded Back history.
- [x] Keep all entities accessible in Overview/List and original papers available from the evidence panel and explicit paper selection.
- [x] Draw one visual line per endpoint pair while retaining every original finding, active-claim navigation and source meaning.

### Graph readability and visual polish

- [x] Give genes, proteins, pathways and papers distinct silhouettes with matching legend shapes, static lighting and legible node sizes.
- [x] Arrange focused pathways into stable gene/protein rows using explicit identity mappings; preserve direct positions and scientific membership during expansion.
- [x] Show selected relationship captions, preserving variant, gene-level annotation and source-specific finding distinctions; wrap full pathway names and retain mobile evidence access.
- [x] Verify real canvas picking, all three pathways, selected citations, themes, touch/reduced motion, PNG export, WebGL fallback and idle rendering.

### Workspace help

- [x] Add an accessible `?` beside Explore and Analyze results, with purpose, concrete examples and analysis terms available on demand.
- [x] Preserve active selection and pending/applied work while help is open; keep references lazy and use native dialog keyboard behavior.

### Contributions and the next research checkpoint

- [x] Document feature branches and PRs/MRs targeting `master`, replacing the former direct-push workflow.
- [x] Refresh the contribution guide and add bug, evidence-proposal and pull-request templates with concrete starter tasks and checks by scope.
- [x] Link the XERJ selection/licence acknowledgement to its pinned repository snapshot, without claiming a prebuilt hub pack or endorsement of scientific findings.
- [x] Pilot [comparison of possible explanations](docs/checkpoints.md#apoe-pilot-compare-possible-explanations) for selected APOE in an explicitly declared observational bulk-brain pathway result, with inspected human-paper premises, actual applied measurements, nonexclusive alternatives and a proposed distinguishing measurement. Positive-path checks use labeled synthetic data; the real MAYO input is a negative control at default cutoffs.

### Automated checks and staged API review

- [x] Run the same project checks locally and in GitHub Actions for MRs targeting `master`, pushes to `master` and manual runs; preserve read-only permissions, reviewed action pins and script-disabled installation.
- [x] Separate current advisory/pinned-IOC checks from deterministic tests/data/reference/curation/build checks; keep browser and future scientific-release gates explicit.
- [x] Produce offline Markdown/JSON review reports from full normalized packets, with exact-scope prior comparisons, conservative graph references, distinct record/provenance changes and no automatic promotion.
- [x] Reverify UniProt, Reactome, Open Targets and OpenAlex on 2026-11-14; compare seven fresh packets against their earlier counterparts while keeping raw/payload hashes, versions, terms and actual limits. Database records remain unchanged; observed OpenAlex differences are provider timestamps, not new experimental findings.

### Sharing and review preparation

- [x] Export the current graph and selected finding as a cited PNG; provide an evidence card in List mode or without WebGL.
- [x] Offer native image sharing where available and preserve a download option.
- [x] Copy validated links that restore the entity, finding, query, filter, and view; test reload, navigation, invalid links, and clipboard denial.
- [x] Add a static social-link thumbnail and crawler-visible Open Graph/Twitter metadata for the public Vercel address; verify the production artifacts separately from social-platform caches.
- [x] Generate a reproducible AD review packet for the four existing findings without changing their draft status.

### Appearance

- [x] Verify Light, Dark, and System controls, local preference persistence, operating-system changes, and the `#1F1F24` dark background.
- [x] Check readable evidence, controls, dialogs, mobile layout, and sharing in both themes without resetting the current view; record observed results in [verification](docs/verification.md).

### Evidence comparison and candidate intake

- [x] Implement two-finding comparison with original citations, exact recorded context labels, preserved unknowns, source-specific participant counts, and a complete downloadable Markdown brief.
- [x] Verify comparison through keyboard, both themes, narrow screens, and unavailable WebGL; record observed checks separately from scientific review.
- [x] Verify bounded OpenAlex metadata intake and archived-response normalization, keeping candidates unreviewed and outside the graph; record live API availability separately from offline contract checks. Offline/simulated-network checks pass; the initial checkpoint's live request failed, with later access recorded below.
- [x] Complete a successful bounded live OpenAlex request and inspect its five-result candidate packet; retain the legacy packet's missing raw digest and actual abstract-level source-check limits in the [APOE/ABCA1 batch](data/annotations/apoe-abca1-intake.md).
- [x] Capture a successful live OpenAlex 0.2.0 packet with its original-response digest: query `ABCA1 AND APOE`, page 1/limit 5, completed 2026-11-05T11:18:18.716Z. Preserve the earlier legacy unknown digest and failed 503/504 attempts separately.

This work provides a reading and curation workflow. It does not add reviewed claims, establish study independence, classify scientific contradictions, or complete M3's disagreement/hypothesis criteria.

### Research brief workspace

- [x] Pin existing findings and include one comparison without changing scientific records or the underlying explorer view.
- [x] Provide separate fields for the user's question, explanation, assumptions and proposed experiment, with no generated or prefilled scientific conclusions.
- [x] Save one bounded draft locally, retain notes across reloads, and expose recovery for unavailable/corrupt storage and another tab's edits.
- [x] Preserve references across dataset changes, show unavailable findings and require explicit refresh before evidence additions or export.
- [x] Export a user-authored draft with complete cited findings/comparison, source contexts, unknowns, limitations and actual review metadata.
- [x] Verify keyboard, themes, mobile touch, WebGL fallback, saved-state recovery and downloaded Markdown in browser checks.

This is a user writing workflow. It does not add curator-reviewed questions, establish novelty, supply a live AI service or complete M3's scientific-content criteria. Notes remain device-local; Markdown download is the current sharing option, with imports and multiple saved briefs deferred.

### Experimental-data interpretation

- [x] Parse bounded local human-symbol RNA-seq CSV/TSV results with explicit nulls, duplicate/identifier errors and complete input retention.
- [x] Pin a broad Reactome reference independently of the curated graph, recording immutable bytes, CC0 attribution and unknown upstream release.
- [x] Require a named contrast and full-tested-table declaration; define background from complete statistics before cutoffs, retain eligible unmapped genes and report incomplete exclusions.
- [x] Implement right-tailed hypergeometric ORA and BH across the complete eligible pathway family, with stable extreme tails and separate input gene/pathway FDR values.
- [x] Inspect signed member results, source records and rule-based follow-up questions with assumptions; link covered genes to a separate transcript observation in the existing evidence panel.
- [x] Validate numerical results against independent SciPy calculations on a real public human RNA-seq reanalysis, with conversion/provenance limits recorded and no raw table bundled.
- [x] Exercise upload/recovery/privacy, keyboard/themes/mobile/WebGL fallback and existing explorer flows in browser QA; record final observations in verification.
- [x] Add pinned HGNC/Ensembl mapping, explicit column choice, original-ID/version traceability, ambiguity acknowledgement and blocked duplicate mappings.
- [x] Validate supplied public MAYO AD and original Ensembl airway results against independent SciPy calculations; record conversions, source scopes and rejected data-quality candidates.
- [x] Accept explicitly confirmed NCBI Gene IDs using a separate pinned HGNC reference; retain unresolved genes without allowing numeric pathway-label collisions.
- [x] Check a real APOE-positive GBM/normal full results table at unchanged default cutoffs against SciPy and the browser workflow, recording source/model/reuse limits separately from biological validation.
- [x] Compare nearby gene cutoffs in local workers while preserving the eligible background and complete pathway-BH family.
- [x] Group overlapping eligible pathway memberships with original statistics, explicit similarity and access to every member; avoid claims of independent mechanisms.
- [x] Add a one-click synthetic example using the normal analysis, sensitivity, grouping and evidence-navigation flows, with persistent synthetic provenance.
- [x] Launch the example from Explore and focus the first pathway’s details. Keep work in Analyze results available when a file, edits or results are present.
- [x] Download the complete applied pathway results as CSV with gene counts, cutoffs and reference provenance.
- [x] Capture optional tissue/cell model, treatment/condition and explicit study design; scope follow-up questions while preserving numerical results, applied provenance and tab-only privacy.
- [x] Summarize original-paper findings for each pathway's selected genes, distinguish database-only/uncovered library coverage, retain cited study-context notes and navigate to exact findings without changing analysis statistics or creating scientific records.

This completes the product milestone for a **public research preview**: processed human RNA-seq input → identifier audit → pathway analysis → sensitivity/overlap inspection → cited evidence and follow-up questions. Observed numerical/browser checks remain distinct from scientific release approval. Hosting requires the normal production build; no server or AI key is needed.

This workflow interprets processed results; it does not run raw-count differential expression, verify input species/identity, model gene-length/expression selection bias, prove pathway activity or promote questions into the curated scientific snapshot. No backend, upload service or live AI model was added.

### Live sources research-preview checkpoint

- [x] Share the existing pure provider request/validation contracts between browser and Node adapters without changing CLI schemas or provenance.
- [x] Add explicit, bounded, keyless lookups for the exact curated human APOE/ABCA1 gene/protein identities; keep uploaded data outside requests.
- [x] Separate four unreviewed provider views from curated findings, retaining meanings, version/terms/digest/retrieval provenance and access to all returned rows.
- [x] Preserve partial successes, explicit retry/refresh, stale-request cancellation and keyboard focus.
- [x] Verify deterministic desktop/mobile/fallback failure/privacy flows and actual four-provider browser requests; record exact observed scope.

This checkpoint completes the planned real-input → cited evidence → optional current-provider lookup research-preview flow. Broader scientific review and observed researcher feedback remain future work; provider metadata never creates an approved finding or biological validation.

### Reproducible database annotation intake

- [x] Add bounded, identity-checked UniProt/Reactome/Open Targets adapters with archived-response replay, byte digests, actual/offline retrieval provenance and separate database/experimental meanings.
- [x] Test malformed/partial responses, species/identity mismatches, duplicate mappings, first-page scope, secret-safe errors, response/timeout limits and no automatic scientific promotion.
- [x] Extract a reproducible four-gene identity/membership seed from the existing pinned HGNC and Reactome references, without changing the broad enrichment reference or claiming a live API result.
- [x] Inspect and add that bounded seed through a separate source-checked snapshot diff: four genes, four separate proteins, four identity cross-references and four gene-level pathway annotations, with no new empirical/disease claim.
- [x] Complete and inspect live UniProt/Reactome/Open Targets APOE/ABCA1 packets, preserving identities, raw-response hashes, reported versions/terms and page limits; prepare eight selected staging records separately from graph promotion.

### Prepare the next AD evidence pass

- [x] Stage a bounded, source-linked reading list: six publications and two Reactome pathway records, with lookup dates, actual access limits, and unknown context preserved.
- [x] Generate a [candidate-source coverage table](data/alzheimers/candidate-coverage.md) connecting three reading questions to existing finding context and candidate studies without asserting support or independence.
- [x] Validate identities, baseline references, freshness, and the unreviewed/outside-graph boundary; keep article content and approval attestations out of the packet.
- [x] Expand through a separately source-checked dataset diff: 21 entities, distinct gene/protein identities, two pathways, and recorded database assertions.
- [ ] Later scientific-release milestone: record an actual independent scientific review and resolve remaining source/release checks. This is deferred, not a blocker for source-checked development.

The two pathway candidates now have source-checked draft annotations in 0.2.0; six publications remained in that original reading plan before the separate 0.8.0 source pass consumed Wahrle 2004. That snapshot expansion used targeted source checks, not live adapter imports, and its exact Reactome release remains unknown. The later APOE/ABCA1 staging batch records live access separately, without itself changing the graph or that reading plan; the later 0.8.0 checkpoint is a separate source-checked diff. The entity-count target is met; other MVP criteria remain separate.

Snapshot 0.3.0 adds two APOE–TREM2 protein-binding findings and one paper projection from a separate original-source check of Atagi 2015. Caption-level scope, assay controls, replicate units and shared-paper identity are retained; raw figures and full methods were not reviewed. No staged metadata was promoted automatically.

Snapshot 0.4.0 adds Bailey 2015's baseline and R47H plate-binding findings, with original captions, selected indexed methods/results, technical-well units and its recorded in-article correction. The two Atagi findings gain structured preparation/presentation fields without filling their unknowns. Different publication IDs do not establish independent replication.

Snapshot 0.5.0 adds Lessard 2018's scoped APOE3 BLI finding and one source-checked draft context comparison with Atagi's R47H report. Unknown run totals, source-specific readouts and limits on interpreting non-significance remain explicit. The separate future scientific-release approvals are unchanged.

- [x] Expand coverage from a real public AD pathway result: MARCO/SCARA5, APOB ligand context, separate proteins, the scavenger-receptor pathway and two original modified-apoB binding findings; retain database inference and assay-specific limits in the 32-entity snapshot.

### Visible APOE/ABCA1 evidence checkpoint

- [x] Inspect original methods, Results and figure/captions for Wahrle 2004 particle-lipidation and Hirsch-Reinshagen 2005 soluble-ApoE experiments; preserve model/readout-specific scope and unknowns.
- [x] Add three mouse perturbation findings, two mouse/human orthology annotations, one mouse gene/product mapping and two separately labeled Open Targets aggregates through a source-checked draft diff.
- [x] Reuse the inspected UniProt/Reactome identities/mappings without duplicate membership claims and keep OpenAlex as literature metadata. Preserve raw hashes, versions/terms and the legacy unknown digest in [checkpoint provenance](data/annotations/apoe-abca1-checkpoint-provenance.json).
- [x] Enforce species/source-kind boundaries and human-RNA coverage limits; retain citations, distinct finding navigation, comparisons and exports in both browser layouts.

Snapshot 0.8.0 has 45 entities, 49 claims, 49 evidence records and 49 sources plus one unchanged context comparison. This is a visible evidence checkpoint, not completion of the broader possible-explanations pilot, hypotheses or independent scientific-release gate. [The change record](data/alzheimers/CHANGELOG.md#alzheimers-source-checked-080--2026-11-05) retains actual source limits; browser verification is recorded separately. Wahrle 2004 has left the reading plan; five publication candidates remain.

### Human APOE RNA evidence comparison

- [x] Check two original human brain studies and keep their cell types, pathology measures, donor counts and statistical methods with their own findings.
- [x] Add the two APOE RNA findings and paper links as a source-checked draft, including a context comparison and the Mathys correction.
- [x] Open the paired comparison from the APOE inspector and surface the original findings in pathway evidence for selected APOE.

This comparison deepens the existing Alzheimer's branch. The [source record](data/alzheimers/CHANGELOG.md#alzheimers-source-checked-090--2026-11-27) identifies the inspected figure, supplement rows and review limits.

### Dementia with Lewy bodies map

- [x] Inspect three original human studies and preserve the scoped APOE, SNCA and GBA1 findings and publication correction.
- [x] Compare the two APOE ε4 low co-pathology results with their own thresholds and controls.
- [x] Offer both maps in Explore with collection-aware links and drafts, and preserve pending and applied RNA-seq work across the switch.

[DLB dataset and source record](data/lewy-bodies/README.md)

### Pathway evidence navigation

- [x] Show the pathway’s statistics and direct controls for genes, evidence and available explanations in the details.
- [x] Open the selected paper finding in Explore and return to the same pathway, disclosure and focused control.
- [x] Provide a direct return to the selected pathway row on narrow screens.

### Compare APOE ε4 across disease maps

- [x] Check the original case definitions, adjusted estimates and shared controls in Tsuang et al. (2013).
- [x] Add the Alzheimer’s case finding and open the same comparison from human APOE in either map.
- [x] Link each group to its exact finding and include both dataset versions and original citations in the download.

[APOE source check](docs/apoe-map-comparison.md)

## M2 — Deliver the curated Alzheimer's explorer

Future content work can continue from the 52-claim source packet and five staged publications. Keep metadata candidates separate from experimental evidence and distinguish independent studies from follow-ups or reused cohorts. [Future AD content work](docs/checkpoints.md#future-content-work-deepen-the-alzheimers-evidence)

- [x] Reach **20–50 source-checked draft entities**, including paper nodes. The Alzheimer’s map has 48 entities with scope and original references retained.
- [x] Represent three human Reactome pathways and fifteen distinct proteins (fourteen human and one mouse), retaining source-linked participation and state context where applicable; variant nodes remain deferred.
- [x] Record access dates, observed entry versions where obtained, attribution, source context and actual check status. Exact Reactome release provenance remains unresolved.
- [x] Expose all current entity types in one filter, with active state visible.
- [ ] Add relationship/evidence filters when a concrete research task requires them.
- [x] Display scoped, source-linked statements, summaries and limitations; distinguish database annotations from original papers.
- [ ] Introduce Python/NetworkX tooling for reproducible validation and snapshot preparation; document its actual setup and commands.
- [x] Validate IDs, references, evidence links, draft states, source coverage and snapshot version.
- [x] Exercise typed pathway journeys, alias search, selection, connection navigation and the production build; record observed coverage in verification.

**Done when:** the complete curated snapshot works offline after app assets are loaded, all public scientific relationships have reviewed evidence and traceable citations, and the same content is available through the list view.

## M3 — Add disagreements and research questions

- [x] Record one source-checked draft study-context comparison with cited findings and methodological limits; this is not a definitive contradiction or an independently approved scientific record.
- [x] Show that note beside the named findings and their exact comparison, with both original studies, a methodological disclosure and complete provenance in the downloaded brief.
- [ ] Curate potential disagreements, preserving each study's claim, organism, population, intervention, endpoint, and limitations.
- [x] Present differences in context alongside results; label uncertainty without treating every difference or null result as a contradiction. This is verified for the current R47H comparison; further scientific curation remains separate.
- [ ] Add a small set of curator-reviewed, testable research questions with premises, assumptions, limitations, and a suggested way to investigate each one.
- [ ] Keep research questions separate from evidence-backed graph claims. Explain why an absent connection in this dataset does not demonstrate an unexplored topic.
- [ ] Review the resulting wording and evidence before release. If no comparable conflicting findings are verified, show an honest empty state and keep that feature pending.

**Done when:** users can compare at least one reviewed disagreement and inspect at least one grounded research question, with no implied causal proof or clinical recommendation. An empty state alone does not complete this milestone.

## M4 — Optional evidence-grounded AI

Depends on M2 and the evidence presentation rules in M3. This is not required to ship the curated explorer.

- [ ] Choose an AI provider and evaluate whether a server-side FastAPI endpoint is needed. Record the decision and any operating requirements.
- [ ] Retrieve only the relevant reviewed evidence packet, retaining source and claim IDs.
- [ ] Generate explanations and suggested questions that cite those IDs, separate evidence from interpretation, and abstain when support is insufficient.
- [ ] Validate generated references and evaluate unsupported-claim, misleading-citation, disagreement, and insufficient-evidence cases.
- [ ] Keep credentials server-side; add request limits, timeouts, and a curated-summary fallback.
- [ ] Show which text is generated, which sources it used, and its limitations.

**Done when:** evaluated outputs remain grounded in the supplied evidence, invalid citations are rejected, and the core explorer works when AI is disabled or unavailable. Citation validation alone is not a factuality check.

## M5 — Optional persistent services and wider coverage

Start only when multi-user curation, larger queries, frequent updates, or another concrete requirement exceeds static snapshots.

- [ ] Add FastAPI/PostgreSQL with migrations, explicit provenance tables, and import/review boundaries.
- [ ] Implement source-specific imports with current access requirements, rate limits, release tracking, caching, and license checks.
- [ ] Publish reviewed dataset snapshots reproducibly; imports must not silently change the public graph.
- [x] Reuse the tested Alzheimer’s evidence workflow for a focused DLB development snapshot.
- [ ] Evaluate graph algorithms as hypothesis-generation aids, preserving their assumptions and avoiding claims of biological validation.

**Done when:** the adopted service has a documented operational purpose, repeatable setup, and checks for data integrity and recovery. There is no current requirement for a graph database or a distributed architecture.

## Before the first public release

- [ ] Meet the MVP acceptance criteria in [docs/product.md](docs/product.md).
- [ ] Complete a scientific review of all exposed claims, summaries, disagreements, and questions.
- [x] Choose the [MIT License](LICENSE) for original software and project-authored documentation.
- [ ] Verify scientific source terms and attribution separately from the software license.
- [ ] Verify keyboard/list access, reduced motion, WebGL fallback, search, and reference links.
- [ ] Run the implemented data checks, typecheck, relevant tests and production build; record results. No lint command is implemented.
- [ ] Document the actual local setup and known limitations. Keep private keys and unreviewed data out of distributed assets.

Hosting and scientific release are separate actions. The owner reports a working Vercel development preview; no backend is implemented. A hosted preview does not complete the scientific release criteria above.
