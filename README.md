# Discovery Galaxy

**Explore humanity's scientific knowledge in 3D.**

Discovery Galaxy is an interactive map of scientific evidence in development. Glowing objects represent biological entities and papers; connections lead to the original studies, source-specific context, and limitations behind a finding.

The `?` beside Explore and Analyze results explains each workspace with a concrete example. Gene diamonds, rounded proteins and ring pathways match the legend. Focused pathways use spaced gene/protein rows, and selecting a relationship reveals its name on the connection. The 3D view starts with one entity’s direct connections. Expand one level, use Back to retrace a branch, or open Overview and the complete searchable List; original findings and citations remain in the evidence panel.

Researchers can also bring their own processed human RNA-seq results into **Analyze results**: test pathway overrepresentation, inspect signed gene changes, and investigate source-linked questions. This is the current product focus. Explore provides two curated disease maps. Pathway statistics use a separate pinned human reference.

Each relationship in the maps links to its original sources. The Alzheimer's map meets the **20–50 curated entity** size target. The smaller dementia with Lewy bodies (DLB) map focuses on human genetic evidence.

## Project status

**Human RNA-seq interpretation is implemented.** A local CSV/TSV table connects to a [pinned 2,751-pathway Reactome reference](data/reference/README.md), with explicit background eligibility, separate gene/pathway FDR values, source records and rule-based follow-up questions. Files stay in this browser tab and are not uploaded or automatically saved. The exact upstream Reactome release is recorded as unknown; the mirror commit and file digests identify the reproducible reference used here.

**The public research-preview milestone includes threshold sensitivity and overlap grouping.** Researchers can inspect how a pathway's FDR changes across nearby gene cutoffs and navigate related pathways without changing their original statistics. These local checks support interpretation of supplied results; they do not validate a disease mechanism. [Public-preview scope](docs/checkpoints.md#public-research-preview-milestone) and [observed checks](docs/verification.md) distinguish this product milestone from the future scientific-release gates.

Each analyzed pathway now has an **Evidence** view: coverage of its selected genes, findings grouped by original paper, and direct navigation to the exact finding in the explorer. Database-only coverage and genes outside the curated library remain visible. Matches follow exact gene symbols and cited gene–protein mappings; these studies provide context, not evidence that the pathway is active in the uploaded experiment. An uncovered gene is a library gap, not an assertion that science has not studied it.

[Database intake tooling](tools/curation/README.md#gene-and-protein-api-intake) supports bounded UniProt, Reactome and Open Targets responses with archived replay and source provenance. These tools run outside the browser and stage facts for a separate snapshot diff. The [first reproducible seed](data/annotations/README.md) used pinned HGNC/Reactome references while live access was blocked; the later APOE/ABCA1 checkpoint records successful provider access on 2026-11-05. Neither intake workflow transmits uploaded genes. The separate [browser lookup](docs/live-sources.md) supports explicit, read-only requests for the curated human APOE/ABCA1 identities.

**The Alzheimer's map contains 48 entities and 52 cited claims, with 52 evidence records.** It includes the disease, fourteen human and two mouse genes, fourteen human and one mouse protein, three pathways, and thirteen papers. The selectable 3D graph, alias-aware search, type filters, synchronized list, evidence inspector, original references, reduced-motion support, and WebGL fallback are implemented.

**Explore dementia with Lewy bodies.** Choose it in the **Disease map** picker in Explore. The map links APOE, SNCA and GBA1 to seven findings from three original human studies. **Compare findings** opens the two APOE ε4 studies on DLB with low or absent Alzheimer's co-pathology, with each study's estimates, controls and pathology thresholds. [DLB sources and inspection record](data/lewy-bodies/README.md)

**Compare APOE ε4 across disease maps.** Select **APOE** in either map and open **Compare across maps**. See how Tsuang and colleagues defined both autopsy case groups and estimated their odds against the same 269 controls. Open either exact finding or download the cited comparison. [Source check](docs/apoe-map-comparison.md)

**Compare APOE RNA in human brain cells.** In Explore, select **APOE**, choose the Mathys or Smith RNA finding and open **Compare findings**. The two columns align microglial and astrocytic APOE results, brain regions, donor counts and analysis methods. Open either original paper or download the comparison for a research brief. The two pathology comparisons and Smith's supplementary results are documented in the [0.9.0 change record](data/alzheimers/CHANGELOG.md#alzheimers-source-checked-090--2026-11-27).

The pinned-reference batch adds **COL1A1, COL1A2, COL3A1 and SAA1** with separate proteins, approved identity cross-references and gene-level scavenger-pathway annotations. These use the [reproducible pinned-reference seed](data/annotations/README.md); they are database records, not new paper findings or a successful live API import. They appear in the 3D/list explorer and analysis coverage audit.

The earlier evidence expansion adds **MARCO, SCARA5 and APOB**, separate proteins, a scavenger-receptor pathway and two cited modified-apoB binding findings. MARCO/SCARA5 were prioritized from the validated public AD analysis; RNA values stay separate from the curated network. [Source checks and scope](data/alzheimers/CHANGELOG.md#alzheimers-source-checked-060--2026-10-24) distinguish database participation from the original protein assays.

One toolbar groups search, the type filter and Graph/List. The selected entity, finding and original citation lead the evidence panel; **Entity details** and **Study details and limitations** hold the extra metadata. Keyboard search, visible camera controls and explicit mobile navigation support the search-to-study flow. Selection and camera transitions ease between states, respect reduced motion, and stop rendering when idle. The [design guide](docs/design.md) applies the standing rule to cut taglines/helper text and improve UX, DX and AX together.

The appearance control offers Light, Dark, and System. System follows the operating system by default; explicit choices are remembered locally. Dark uses a `#1F1F24` page background. The graph stays dark in either theme, and exported citation cards keep their light background.

Sharing supports a PNG of the graph and selected finding, with source references, dataset version, and draft status. Native image sharing is offered where supported; downloading works without it. Copied links restore the disease map, entity, finding, search, filter and view. Existing links open the Alzheimer's map. Images are created in the browser without an upload service.

Pasting the website link into a compatible social app uses a separate **1200 × 630 social preview**, with Open Graph and Twitter metadata in the initial HTML. It represents the explorer as a whole; selected findings in URL fragments do not create different thumbnails. The public address is [discover-galaxy-web.vercel.app](https://discover-galaxy-web.vercel.app/). See [social preview maintenance](docs/social-preview.md) for checks, domain changes, and cache behavior.

**Compare findings** opens two findings side by side with their original citations, study populations, variants, endpoints, limitations, and review status. Recorded fields are labeled matching, different, or missing; those labels do not determine agreement, contradiction, or study independence. A downloadable Markdown brief keeps the complete context and dataset version. Reading prompts identify source checks to make, not verified research gaps or new hypotheses.

**Research brief** turns selected evidence into a working document. Pin findings or add a comparison, write your question, explanation, assumptions and proposed experiment, then download a cited Markdown brief. Each map saves one local draft with up to 12 findings and one comparison. Notes stay separate from the scientific records and retain their user-authored status in the export. Download the file to share it or keep a copy: explorer links and PNG sharing do not include your notes, and device storage is not cloud sync or a backup.

The interface uses **Source-checked draft**. Each finding records its source, inspected location, context, and limitations. Five human genetic-association findings keep their variant and population scopes. The database assertions include fifteen gene–protein mappings, eleven protein-level pathway-participation annotations, four gene-level pathway annotations, one TREM2–DAP12 binding annotation, two mouse/human orthology annotations and two separately labeled Open Targets aggregate associations. Database records are labeled separately from original papers. Use **View …** in a finding to follow a connection from a gene to its protein and pathway, with keyboard focus preserved.

Four findings connect APOE and TREM2 proteins through the binding assays reported by Atagi and Bailey (2015), with baseline and R47H results kept separate. Source-specific protein preparations, surface presentation and replicate units remain attached to the original paper. Bailey's plasma-derived APOE isoform is unknown, and its triplicate wells are not three independent studies. The source records its in-article correction and the actual inspection limits.

A fifth finding from Lessard (2018) reports no significant wild-type/R47H APOE3 affinity difference under a different assay setup. **Different R47H binding results** appears beside either compared finding, with both original studies and a **What differs** disclosure. The source retains its lipidated-protein BLI setup, unresolved run count, inspected locations and CC BY attribution.

The assay setup appears beside the citation, and finding labels name the study and recorded condition. **Compare findings** opens an explicitly curated pair first, otherwise the same recorded binding condition in another publication when available; within-paper comparisons remain selectable. The context note is included only for its cited pair and survives the Markdown export with its limits, locators and actual review record. Assay details come first in experimental comparisons, with preparation, immobilization, replicate units and unknowns retained. Original correction links are available in the source details and downloaded brief. Shared links preserve protein and pathway filters.

Independent scientific review is deferred to a future milestone, as requested by the owner; it does not block expanding or hosting the source-checked development explorer. Source-checking is a limited inspection, not an independent approval or a full-paper review. All scientific records retain draft status, and outstanding source reuse/publication checks remain recorded. One source-checked study-context note records differing assay reports; it is a draft comparison, not a definitive contradiction. Curator-reviewed hypothesis records, an AI service, backend and database remain unimplemented. The curated explorer reads its local snapshot. An optional **Live sources** panel requests current provider metadata only after an explicit click on the supported public APOE/ABCA1 identities.

See the [dataset notes](data/alzheimers/README.md) and [change log](data/alzheimers/CHANGELOG.md) for source checks and lookup limits. The development snapshot meets the **20–50 entity size target**; the remaining MVP capabilities and future scientific-release checks in [steps.md](steps.md) are separate.

The owner reports a working Vercel development deployment. In Analyze results, **Evidence** follows the map selected in Explore. Switching maps preserves the applied analysis and any pending input. [Checkpoint plan](docs/checkpoints.md)

The [APOE/ABCA1 evidence checkpoint](data/alzheimers/CHANGELOG.md#alzheimers-source-checked-080--2026-11-05) adds three original-paper mouse findings: altered ApoE particle lipidation in cultured astrocytes and lower soluble ApoE in two mouse brain models. Follow human **ABCA1 → Abca1 (mouse) → ApoE protein (mouse)** to inspect them. Explicit mouse identities and orthology links keep these experiments separate from human findings. Open Targets connections say **Database association**; metadata is not another experiment. Human RNA evidence coverage does not borrow mouse papers through orthology.

## Analyze an experiment

From **Explore**, choose **Try RNA-seq example** to run the built-in 120-gene example and open the first pathway by Pathway FDR. Its details identify the measurements as synthetic and offer **Genes** and **Evidence**. The example uses the same pinned Reactome reference as uploads. Choose **Analyze results** to resume existing work or use **Try example** in the empty analysis workspace. **Remove results** clears the example.

1. Open **Analyze results** and choose a UTF-8 CSV or TSV of gene-level differential-expression results.
2. Provide human gene symbols, Ensembl gene IDs or NCBI Gene IDs (Entrez), `log2FoldChange` and `padj`. Choose the identifier column when several are present; unnamed R row-name columns are supported. The CSV template contains synthetic format examples. Raw counts and duplicate gene identities require preprocessing.
3. Name the comparison in numerator / denominator order and confirm that the file contains the full tested table, including nonsignificant genes.
4. Choose gene FDR and absolute fold-change cutoffs, then run the analysis. Open a pathway to see its Pathway FDR, selected and eligible member counts, and Reactome record. Use **Genes** and **Evidence** to jump to those sections.
5. Open **Threshold sensitivity** on a pathway to compare nearby gene cutoffs; **Group overlaps** reduces repeated pathway entries while keeping every original result accessible. These controls leave the applied analysis unchanged.
6. Under **Evidence**, expand a paper and choose **View finding**. A gene link in the member table opens its RNA observation alongside curated findings. Use **Back to pathway** in Explore to return to the same pathway and the paper or gene you opened.

Choose **Download CSV** beside **Pathways** to save the complete ranked results from the applied analysis, including zero-hit pathways. Each row records the Pathway FDR, raw p-value, gene counts, applied cutoffs, and pinned Reactome reference. The file identifies demo results as synthetic and is created in your browser.

**Experiment context (optional)** records the tissue/cell model, treatment or condition, and explicit study design. Apply changes to scope follow-up questions: observational comparisons prompt sample-composition/covariate checks, while treatment studies prompt controlled perturbation or rescue designs. Context is researcher-supplied and does not change gene selection, pathway membership or numerical results. Blank context stays unspecified; neither a comparison label nor an uploaded filename determines the study design. Applied context is available under **Methods and reference** and beside a matched gene's RNA result. Choosing a new file or removing results clears the context fields. Context stays in tab memory with the table, outside saved briefs, shared links and exported images.

**Possible explanations** is a narrow APOE pilot. Explicitly select **Bulk brain tissue** and **Observational comparison** in Experiment context and apply. When APOE passes the applied gene cutoffs and belongs to the selected pathway, use **Possible explanations** at the top of its details to open the report. It compares cell proportions with APOE RNA differences within cell types. Both may contribute. Original human-brain study premises, a same-cohort methods reanalysis, assumptions and a proposed measurement remain source-linked. The built-in synthetic example retains **Example explanations** after context edits. The report stays in tab memory. [Source checks and limits](docs/apoe-explanations-sources.md)

The comparison is a display label for the groups already compared in the input; a slash is optional. Changing the label or context does not recalculate the original gene-expression contrast.

The enrichment background includes all uploaded genes with complete fold-change and adjusted-p statistics, before applying either cutoff. Incomplete rows are retained in the input and reported as excluded from enrichment. Eligible genes without matching annotations still count in the background. BH correction covers every pathway with an eligible member, including zero-hit pathways. Original gene padj values are not recalculated. **Methods and reference** records the actual thresholds, background, family size, reference and limitations; enrichment does not measure pathway activity or establish causality. Up/down changes are pooled for this membership test and remain visible individually.

Inputs are limited to 5 MiB and 50,000 rows. Symbols match exactly. Ensembl and NCBI Gene IDs use [pinned HGNC cross-references](docs/experimental-validation.md#pinned-identifiers), retaining original IDs and Ensembl version suffixes in the audit. Numeric inputs require confirmation that they are NCBI Gene IDs, not row numbers. Unresolved/ambiguous IDs remain unannotated after explicit acknowledgement, and duplicate gene mappings block analysis. Neither mapping nor syntax verifies sample species or the experiment's annotation release. The workflow works without WebGL, an AI key or a backend. Switching workspaces retains the analysis in memory; reloading the page drops the uploaded table. Proposed questions are deterministic starting points, not scientific approvals or claims of novelty. This tool interprets an existing differential-expression analysis and does not rerun DESeq2 or analyze raw reads/counts. A [real GBM workflow check](docs/experimental-validation.md#real-apoe-positive-workflow-gse147352) exercises the APOE report at default cutoffs; it does not validate a disease mechanism.

## Check live sources

Select the human **APOE** or **ABCA1** gene/protein in Explore, open **Live sources** below its findings, then choose **Check live sources**. UniProt identity, Reactome pathway mappings, Open Targets direct associations and OpenAlex literature metadata load independently. Retry a failed provider without replacing successful results; retrieval times, response digests, versions, terms and coverage stay accessible.

Only the fixed public identifiers are sent. Uploaded rows, statistics and context stay local. Live results remain unreviewed and separate from curated findings; analysis keeps its pinned references. [Scope and verification](docs/live-sources.md) describe the four-provider research-preview checkpoint.

## Run locally

**`master` is the default branch and merge target.** Start a feature branch from the fetched `origin/master` and open a pull request (merge request/MR) targeting `master`. Commit and push the feature branch; do not work directly on `master`. This repository does not use `main`.

Use **Node.js 24** and **npm 11.9.x**. From the repository root:

```sh
npm run check:dependencies
npm ci --ignore-scripts
npm audit
npm run dev
```

Open the printed local address, normally `http://localhost:5173`. The explorer requires no service credentials. `npm run dev -- --port 5174` selects another port. Production output is written to `apps/web/dist/`.

```sh
npm test
npm run validate:data
npm run reference:check
npm run build
npm run preview
```

`npm run validate:release` deliberately fails for this starter: it is not scientifically approved. `npm run typecheck` can run separately. Tests and offline curation/reference checks also require Python 3 (standard library only). There is no lint command yet.

**GitHub Actions** runs tests, build/typechecking, data/reference/curation checks and dependency checks on every MR targeting `master` and every push to `master`. The same commands are available locally with the declared npm 11.9.0 package manager:

```sh
npm run check:ci:security
npm run check:ci
```

The security command requires network access for npm advisories and the pinned IOC feeds; scientific APIs are never queried by CI. Browser checks remain explicit local checks. [CI setup and safeguards](docs/ci.md) describe the read-only workflow and required-check settings.

**Review API updates** with `npm run --silent curation:review -- --packet data/staging/normalized-packet.json`; repeat `--packet` for a small batch and add matching `--previous` packets for a diff. The offline report separates record changes from retrieval/release/terms changes and shows conservative graph identifier matches. It writes to stdout, keeps unreviewed status and never updates the website or graph. See [commands and review limits](tools/curation/README.md#review-staged-api-updates).

The [AD source-review packet](data/alzheimers/review-packet.md) collects the 51 current claims, 51 evidence records, citations, source context, and outstanding checks. It is a generated extract, not scientific approval. Check or regenerate it from the repository root:

```sh
npm run curation:check
npm run --silent curation:packet > data/alzheimers/review-packet.md
```

Generate the DLB extract with `npm run --silent curation:packet -- lewy-bodies`.

Record actual scientific reviews in the source dataset, then regenerate; do not edit the packet as a separate review record. The packet generator makes no API requests and does not change the graph.

The separate [OpenAlex candidate-intake tool](tools/curation/README.md) collects a bounded first page of literature metadata or normalizes an archived response:

```sh
npm run --silent curation:intake -- --limit 20
```

Its output is unreviewed staging material, not graph evidence. It excludes abstracts and full text, retains retrieval/query provenance, and does not create claims or review approvals. Live network availability and observed checks belong in the [verification record](docs/verification.md); offline normalization does not verify a live API request.

A separate [candidate-source coverage packet](data/alzheimers/candidate-coverage.md) keeps **five publications** in staging around ABCA1–ApoE lipid handling, TREM2–APOE interactions, and TREM2 model comparisons. The two earlier pathway candidates now have separately checked draft annotations in the explorer. The remaining papers need assay-level source extraction before adding empirical findings. The packet records lookup limits and reading checks; it is separate from the OpenAlex adapter and never imports or approves content. Edit its [source JSON](data/alzheimers/candidate-coverage.json), then regenerate and check:

```sh
npm run --silent curation:coverage > data/alzheimers/candidate-coverage.md
npm run curation:coverage:check
```

Dependency lifecycle scripts are disabled in [.npmrc](.npmrc); direct versions are exact and the lockfile is committed. Read the [npm security policy](docs/npm-security.md) before changing dependencies. Its checks include release dates, registry integrity, audit findings, and pinned Shai-Hulud indicators. Optional standard-library Python tooling runs the IOC comparison with `python3 tools/security/check-iocs.py`.

In this cloud workspace, npm's default cache directory may be read-only. Use `export npm_config_cache=/tmp/discovery-galaxy-npm-cache` for the session if that occurs.

## The first experience

1. Search for “Alzheimer's disease” and focus its curated neighborhood.
2. Select an entity such as APOE, ABCA1, or TREM2.
3. Inspect its recorded relationships in the evidence panel.
4. Open a relationship to see the claim, study context, limitations, and original references.
5. Choose **Compare findings** to inspect two findings' source-specific context and download a cited reading brief.
6. Follow **View APOE protein**, then its cholesterol-regulation connection; inspect the original Reactome record or follow another participant such as ABCA1.
7. Select the Atagi or Lessard R47H binding finding to read **Different R47H binding results**, then compare the cited assays.
8. Pin useful findings, or choose **Add to research brief** from a comparison. Open **Research brief**, write your question and reasoning, and download the cited document for discussion.

The current explorer implements these steps, including two study-context comparisons and a user-authored brief. The TREM2 protein → DAP12 signaling route is also available. Further disagreement curation and curator-reviewed research questions remain planned; a user's notes do not complete those milestones. Pathway annotations do not demonstrate AD-specific mechanisms; gene, protein, variant, and protein-state meanings remain distinct.

Briefs save automatically after editing. If another tab changes the saved draft or saved data cannot be read, automatic saving pauses until **Save this version** is chosen. If the dataset changes, inspect the current pinned findings, remove unavailable references, then choose **Refresh evidence** before adding evidence or exporting. When storage is unavailable, writing and downloading still work in memory.

A keyboard-operable searchable list exposes the same information as the 3D view. The galaxy is a way to navigate evidence; its layout does not measure biological distance, causality, or therapeutic promise.

## MVP boundaries

The first release will include local search, graph selection and filtering, an evidence inspector, curated summaries, reviewed disagreement notes, and a small set of testable research questions. Paper nodes count toward the 20–50 entity budget; evidence records and source records are stored separately.

AI explanations are a later, optional layer over the reviewed evidence. The first usable build must work without an AI key, backend, or database. Neither generated hypotheses nor graph algorithms establish new biological facts. This is a research exploration tool, not a system for diagnosis, treatment recommendations, or claims of discovering cures.

Broad disease coverage, automatic literature ingestion, automatic contradiction detection, accounts, and clinical use are outside the first release.

## Recommended technology

| Layer | Initial choice | Why |
| --- | --- | --- |
| Interface | React, TypeScript, Vite | A small interactive app with a clear data contract |
| 3D visualization | Three.js through React Three Fiber; native OrbitControls | Integrates the scene with React without an extra helper dependency |
| Knowledge data | Versioned, source-checked JSON snapshot | Makes a 20–50 entity graph reproducible and inspectable |
| Data tooling | Native Node.js/TypeScript tools now; Python and NetworkX when needed | Reuse the data contract for validation, review packets, and candidate staging |
| API, when needed | Python and FastAPI | Support controlled retrieval and server-side AI calls |
| Storage, when needed | PostgreSQL | Persist provenance and support updates beyond snapshots |

This keeps the proposed React / Three.js / Python / NetworkX / PostgreSQL direction, while introducing each component when it has a job to do. The current client pins React 19.3.0, React Three Fiber 9.8.1, Three.js 0.186.1, Vite 8.3.3, and TypeScript 5.9.3. Python security checks are development tooling; NetworkX analysis and reviewed scientific import/promotion remain planned.

## Scientific resources

| Resource | Intended role |
| --- | --- |
| [Open Targets Platform](https://platform.opentargets.org/) | Find target–disease associations and their underlying evidence |
| [Reactome](https://reactome.org/) | Find pathway definitions, stable identifiers, and supporting references |
| [OpenAlex](https://openalex.org/) | Resolve literature metadata and discover candidate papers |

These resources help find and contextualize evidence. Database associations, metadata, and aggregate scores do not replace reviewing the original studies. OpenAlex has a metadata-only staging adapter; bounded UniProt, Reactome and Open Targets annotation adapters support archived-response replay. The [APOE/ABCA1 batch](data/annotations/apoe-abca1-intake.md) records successful live access to all four providers, eight selected staging records, original-source inspection limits and later OpenAlex 503/504 failures. Its earlier OpenAlex packet retains an unknown raw digest; the later [0.8.0 evidence checkpoint](data/alzheimers/CHANGELOG.md#alzheimers-source-checked-080--2026-11-05) adds a successful digest-enabled capture and separately inspected graph records. Verify access, release provenance, attribution, and reuse terms before adopting new source data. No candidate intake automatically changes the explorer.

## Contributing and community

Contributions are welcome for input compatibility, accessible exploration and source-backed evidence. The [contribution guide](CONTRIBUTING.md) has concrete starter tasks, local setup and checks by change type. Use the [bug report](https://github.com/Enerep/discover-galaxy/issues/new?template=bug_report.md) or [evidence proposal](https://github.com/Enerep/discover-galaxy/issues/new?template=evidence_proposal.md) templates to share a reproducible problem or a precise source.

Selected for the [XERJ Corpus Hub](https://hub.xerj.org/corpus/enerep--discover-galaxy), with licence clearance under MIT with credit. The listing pins repository snapshot [67b58cfc5e](https://github.com/Enerep/discover-galaxy/commit/67b58cfc5ec704d8291a23c22f22c1d586e044d2) (2026-10-24) and highlights the public AD/airway validation tooling.

## Repository guide

| Document | Purpose |
| --- | --- |
| [steps.md](steps.md) | Ordered milestones, dependencies, and completion criteria |
| [Checkpoint plan](docs/checkpoints.md) | Experimental-data interpretation, evidence comparison, and future coverage |
| [Experimental validation](docs/experimental-validation.md) | HGNC identity mapping, public AD/airway calculations, provenance and reproducible QA |
| [Live sources](docs/live-sources.md) | Explicit public-identity lookups, provider meanings, privacy and browser verification |
| [Pathway reference](data/reference/README.md) | Pinned Reactome data, CC0 reuse, preparation, and external validation provenance |
| [Product specification](docs/product.md) | Audience, user journeys, scope, and release criteria |
| [Design guide](docs/design.md) | Simple workflows, clean presentation, plain language, and purposeful motion |
| [Architecture](docs/architecture.md) | Data flow, technical boundaries, and planned layout |
| [Data model](docs/data-model.md) | Entities, claims, evidence, sources, and dataset rules |
| [Evidence policy](docs/evidence-policy.md) | Curation, uncertainty, disagreements, and AI grounding |
| [npm security policy](docs/npm-security.md) | Script-disabled installs, exact versions, and known-IOC checks |
| [Dataset notes](data/alzheimers/README.md) | Source checks, pathway scope, provenance, and access limits |
| [Dataset change log](data/alzheimers/CHANGELOG.md) | Versioned content additions and inspection locations |
| [AD review packet](data/alzheimers/review-packet.md) | Current findings, source-specific context, and outstanding review tasks |
| [Candidate-source coverage](data/alzheimers/candidate-coverage.md) | Six staged publications, reading questions, provenance, and checks before a dataset diff |
| [Curation tools](tools/curation/README.md) | Scientific metadata/annotation intake, staging boundaries and reproducible packets |
| [Verification record](docs/verification.md) | Observed checks, browser coverage, and limitations |
| [Decision log](docs/decisions.md) | Why the main technical choices were made |
| [LICENSE](LICENSE) | MIT license for original software and project documentation |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to make and validate changes |
| [AGENTS.md](AGENTS.md) | Instructions for coding agents working in this repository |
| [agent.md](agent.md) | Entry point pointing to the canonical agent instructions |

## License

The project's original software and project-authored documentation are licensed under the [MIT License](LICENSE), copyright 2026 Discovery Galaxy contributors. You may use, modify, redistribute, and commercially use that material while retaining the copyright and license notice.

Third-party dependencies, scientific datasets, and cited publications retain their own terms; the software license does not grant rights to redistribute them or complete pending source reuse checks. Follow the recorded source attribution and reuse status in the [starter dataset notes](data/alzheimers/README.md) and [evidence policy](docs/evidence-policy.md).
