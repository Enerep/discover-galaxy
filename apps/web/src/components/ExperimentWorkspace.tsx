import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import type { Snapshot } from '../lib/types.ts';
import { ExperimentColumnChoiceError, MAX_EXPERIMENT_BYTES, parseExperiment } from '../lib/experiment.ts';
import type { ExperimentTable } from '../lib/experiment.ts';
import { buildExperimentQuestions, formatProbability, loadPathwayReference, runExperimentAnalysis } from '../lib/experiment-analysis.ts';
import type { ExperimentAnalysis } from '../lib/experiment-analysis.ts';
import type { EnrichmentResult } from '../lib/enrichment.ts';
import { useReducedMotion } from '../lib/useReducedMotion.ts';
import { Icon } from './ui.tsx';
import { loadGeneIdentityReference, resolveGeneIdentifiers } from '../lib/gene-identifiers.ts';
import type { GeneIdentityReference, GeneMappingReport } from '../lib/gene-identifiers.ts';
import { GeneMappingDetails } from './GeneMappingDetails.tsx';
import { ThresholdSensitivity } from './ThresholdSensitivity.tsx';
import { PathwayGroupMembers } from './PathwayGroupMembers.tsx';
import { useExperimentRobustness } from '../lib/useExperimentRobustness.ts';
import { createExampleExperiment, EXAMPLE_COMPARISON, EXAMPLE_CONTEXT } from '../lib/experiment-example.ts';
import { MAX_CONTEXT_LENGTH, normalizeExperimentContext, SAMPLE_TYPE_LABELS, STUDY_DESIGN_LABELS } from '../lib/experiment-context.ts';
import type { ExperimentContext } from '../lib/experiment-context.ts';
import { ExperimentContextDetails } from './ExperimentContextDetails.tsx';
import { PathwayEvidence } from './PathwayEvidence.tsx';
import { PossibleExplanations } from './PossibleExplanations.tsx';
import { buildApoeExplanationComparison } from '../lib/experiment-explanations.ts';
import { buildPathwayResultsCsv } from '../lib/pathway-results-csv.ts';
import './experiment-workspace.css';

export interface PathwayOrigin {
  name: string;
  trigger: HTMLButtonElement;
  heading: HTMLHeadingElement | null;
}

interface Props {
  snapshot: Snapshot;
  exampleRequest: number;
  onExampleAvailability: (available: boolean) => void;
  onInspectGene: (gene: string, origin: PathwayOrigin) => void;
  onInspectFinding: (claimId: string, origin: PathwayOrigin) => void;
  onResults: (result: ExperimentAnalysis | null) => void;
}

const PAGE_SIZE = 20;
const MEMBER_PAGE_SIZE = 20;
const DEFAULT_GENE_FDR = '0.05';
const DEFAULT_FOLD_CHANGE = '1';
type ResultFocus = 'results' | 'pathway';
const integer = (value: number) => value.toLocaleString('en-US');
const foldChange = (value: number | null) => {
  if (value === null) return 'Not recorded';
  const absolute = Math.abs(value);
  const formatted = absolute > 0 && (absolute < 0.001 || absolute >= 10_000)
    ? value.toExponential(3) : Number(value.toPrecision(4)).toString();
  return `${value > 0 ? '+' : ''}${formatted}`;
};

function downloadCsv(filename: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ExperimentWorkspace({ snapshot, exampleRequest, onExampleAvailability, onInspectGene, onInspectFinding, onResults }: Props) {
  const workspace = useRef<HTMLElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const pathwayListHeading = useRef<HTMLHeadingElement>(null);
  const pathwayList = useRef<HTMLElement>(null);
  const detailPanel = useRef<HTMLElement>(null);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const membersHeading = useRef<HTMLHeadingElement>(null);
  const evidenceHeading = useRef<HTMLHeadingElement>(null);
  const explanationsDetails = useRef<HTMLDetailsElement>(null);
  const pathwayTrigger = useRef<{ id: string; button: HTMLButtonElement } | null>(null);
  const groupToggle = useRef<HTMLInputElement>(null);
  const readSequence = useRef(0);
  const pendingResultFocus = useRef<ResultFocus | null>(null);
  const exampleDestination = useRef<ResultFocus>('results');
  const handledExampleRequest = useRef(0);
  const mappingRegion = useRef<HTMLDivElement>(null);
  const pendingMappingFocus = useRef(false);
  const geneReference = useRef<{ table: ExperimentTable; reference: GeneIdentityReference } | null>(null);
  const [columnInput, setColumnInput] = useState<{ text: string; filename: string; choices: { index: number; label: string }[] } | null>(null);
  const [identifierColumn, setIdentifierColumn] = useState('');
  const [mapping, setMapping] = useState<GeneMappingReport | null>(null);
  const [allowUnresolvedIds, setAllowUnresolvedIds] = useState(false);
  const [ncbiGeneIdsConfirmed, setNcbiGeneIdsConfirmed] = useState(false);
  const [pendingTable, setPendingTable] = useState<ExperimentTable | null>(null);
  const [analysis, setAnalysis] = useState<ExperimentAnalysis | null>(null);
  const [comparison, setComparison] = useState('');
  const [context, setContext] = useState<ExperimentContext>(() => normalizeExperimentContext());
  const [geneFdr, setGeneFdr] = useState(DEFAULT_GENE_FDR);
  const [minimumFoldChange, setMinimumFoldChange] = useState(DEFAULT_FOLD_CHANGE);
  const [allTestedGenes, setAllTestedGenes] = useState(false);
  const [busy, setBusy] = useState<'reading' | 'analyzing' | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('fdr');
  const [significantOnly, setSignificantOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [pathwayId, setPathwayId] = useState<string | null>(null);
  const [memberPage, setMemberPage] = useState(0);
  const [groupOverlaps, setGroupOverlaps] = useState(false);
  const [sensitivityOpen, setSensitivityOpen] = useState(false);
  const robustness = useExperimentRobustness(analysis);
  const reducedMotion = useReducedMotion();
  const emptyResults = !analysis && !pendingTable && !columnInput;
  const loadingExample = emptyResults && busy === 'analyzing';
  const hasDraft = Boolean(comparison || allTestedGenes || geneFdr !== DEFAULT_GENE_FDR || minimumFoldChange !== DEFAULT_FOLD_CHANGE
    || context.model || context.condition || context.design !== 'unspecified' || context.sampleType !== 'unspecified');
  const canStartFromExplore = emptyResults && !busy && !hasDraft;

  useLayoutEffect(() => {
    onExampleAvailability(canStartFromExplore);
  }, [canStartFromExplore, onExampleAvailability]);

  const startRequestedExample = useEffectEvent(() => {
    if (!canStartFromExplore) return;
    reveal(workspace.current);
    void tryExample('pathway');
  });

  useEffect(() => {
    if (exampleRequest === handledExampleRequest.current) return;
    handledExampleRequest.current = exampleRequest;
    startRequestedExample();
  }, [exampleRequest]);

  useLayoutEffect(() => {
    if (groupOverlaps) setPage(0);
  }, [robustness.grouping.result]);

  useLayoutEffect(() => {
    if (!mapping || !pendingMappingFocus.current) return;
    pendingMappingFocus.current = false;
    if (!workspace.current?.getClientRects().length) return;
    mappingRegion.current?.focus({ preventScroll: true });
    mappingRegion.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  }, [mapping, reducedMotion]);

  useLayoutEffect(() => {
    const target = pendingResultFocus.current;
    if (!analysis || !target) return;
    pendingResultFocus.current = null;
    // reveal skips hidden workspaces if the user moved away during loading.
    if (target === 'pathway') reveal(detailHeading.current, 'start', detailPanel.current);
    else reveal(resultHeading.current);
  }, [analysis, reducedMotion]);

  const filtered = useMemo(() => {
    const search = query.trim().toLocaleLowerCase('en-US');
    const rows = (analysis?.pathways ?? []).filter((row) => (!search || `${row.name} ${row.id}`.toLocaleLowerCase('en-US').includes(search))
      && (!significantOnly || row.adjustedPValue <= 0.05));
    if (sort === 'name') rows.sort((a, b) => a.name.localeCompare(b.name, 'en-US') || a.id.localeCompare(b.id, 'en-US'));
    if (sort === 'hits') rows.sort((a, b) => b.overlapSize - a.overlapSize || a.logAdjustedPValue - b.logAdjustedPValue || a.id.localeCompare(b.id, 'en-US'));
    return rows;
  }, [analysis, query, sort, significantOnly]);
  const pathwayLookup = useMemo(() => new Map(analysis?.pathways.map((row) => [row.id, row]) ?? []), [analysis]);
  const listed = useMemo(() => {
    if (!groupOverlaps || !robustness.grouping.result) return filtered.map((row) => ({ row, group: null }));
    const groupsById = new Map(robustness.grouping.result.groups.flatMap((group) => group.members.map(({ id }) => [id, group] as const)));
    const visible = new Set(filtered.map(({ id }) => id));
    const seen = new Set<string>();
    return filtered.flatMap((row) => {
      const group = groupsById.get(row.id)!;
      if (seen.has(group.representativeId)) return [];
      seen.add(group.representativeId);
      return [{ row: pathwayLookup.get(group.representativeId)!, group: { ...group, members: group.members.filter(({ id }) => visible.has(id)) } }];
    });
  }, [filtered, groupOverlaps, robustness.grouping.result, pathwayLookup]);
  const visibleRows = listed.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const selectedPathway = (pathwayId ? pathwayLookup.get(pathwayId) : null) ?? filtered[0];
  const selectedGenes = useMemo(() => new Set(analysis?.selected.map(({ gene }) => gene) ?? []), [analysis]);
  const eligibleGenes = useMemo(() => new Set(analysis?.backgroundGenes ?? []), [analysis]);
  const unannotatedGenes = useMemo(() => new Set(analysis?.unannotatedGenes ?? []), [analysis]);
  const eligibleMembers = useMemo(() => {
    const reference = analysis?.reference.pathways.find(({ id }) => id === selectedPathway?.id);
    const members = new Set(reference?.genes ?? []);
    return (analysis?.rows ?? []).filter(({ gene }) => eligibleGenes.has(gene) && !unannotatedGenes.has(gene) && members.has(gene))
      .sort((a, b) => Number(selectedGenes.has(b.gene)) - Number(selectedGenes.has(a.gene)) || a.gene.localeCompare(b.gene, 'en-US'));
  }, [analysis, selectedPathway?.id, selectedGenes, eligibleGenes, unannotatedGenes]);
  const questions = useMemo(() => analysis && selectedPathway ? buildExperimentQuestions(snapshot, analysis, selectedPathway.id) : [], [snapshot, analysis, selectedPathway]);
  const selectedPathwayId = selectedPathway?.id;
  const explanations = useMemo(() => analysis && selectedPathwayId ? buildApoeExplanationComparison(analysis, selectedPathwayId) : null, [analysis, selectedPathwayId]);
  const explanationsLabel = explanations?.isSynthetic ? 'Example explanations' : 'Possible explanations';
  const curatedGenes = useMemo(() => new Set(snapshot.entities.filter(({ type }) => type === 'gene').map(({ label }) => label)), [snapshot]);
  const changed = analysis && (pendingTable !== analysis.table || comparison.trim() !== analysis.comparison
    || context.model.trim() !== analysis.context.model || context.condition.trim() !== analysis.context.condition || context.design !== analysis.context.design || context.sampleType !== analysis.context.sampleType
    || Number(geneFdr) !== analysis.thresholds.adjustedPMax || Number(minimumFoldChange) !== analysis.thresholds.minAbsLog2FoldChange || !allTestedGenes);

  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (pendingTable?.isSynthetic) setComparison('');
    setContext(normalizeExperimentContext());
    const sequence = ++readSequence.current;
    setBusy('reading'); setError(''); setPendingTable(null); setAllTestedGenes(false);
    setColumnInput(null); setIdentifierColumn(''); setMapping(null); setAllowUnresolvedIds(false); setNcbiGeneIdsConfirmed(false); geneReference.current = null;
    let text = '';
    try {
      if (file.size > MAX_EXPERIMENT_BYTES) throw new Error('Use a results file no larger than 5 MiB.');
      text = await file.text();
      const table = parseExperiment(text, file.name);
      if (sequence === readSequence.current) setPendingTable(table);
    } catch (cause) {
      if (sequence === readSequence.current) {
        if (cause instanceof ExperimentColumnChoiceError) {
          setColumnInput({ text, filename: file.name, choices: cause.columns });
          return;
        }
        setError(cause instanceof Error ? cause.message : 'The file could not be read. Choose a UTF-8 CSV or TSV file.');
        if (fileInput.current) fileInput.current.value = '';
      }
    } finally { if (sequence === readSequence.current) setBusy(null); }
  }

  function chooseColumn(value: string) {
    if (!columnInput) return;
    setIdentifierColumn(value); setError(''); setPendingTable(null); setAllTestedGenes(false);
    setMapping(null); setAllowUnresolvedIds(false); setNcbiGeneIdsConfirmed(false); geneReference.current = null;
    if (value === '') return;
    try { setPendingTable(parseExperiment(columnInput.text, columnInput.filename, { identifierColumn: Number(value) })); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to read this identifier column.'); }
  }

  async function analyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pendingTable || busy) return;
    setBusy('analyzing'); setError('');
    try {
      if (pendingTable.identifierType === 'ncbi_gene' && !ncbiGeneIdsConfirmed) throw new Error('Confirm that the numeric identifiers are NCBI Gene IDs (Entrez), not row numbers.');
      let identities: GeneIdentityReference | undefined;
      if (pendingTable.identifierType !== 'symbol') {
        identities = geneReference.current?.table === pendingTable ? geneReference.current.reference : await loadGeneIdentityReference(pendingTable.identifierType);
        geneReference.current = { table: pendingTable, reference: identities };
        const report = resolveGeneIdentifiers(pendingTable, identities);
        pendingMappingFocus.current = report.collisionCount > 0 || (report.unresolvedCount > 0 && !allowUnresolvedIds);
        setMapping(report);
        if (report.collisionCount) throw new Error('Resolve duplicate gene mappings in your file before analysis. No rows have been merged.');
        if (report.unresolvedCount && !allowUnresolvedIds) return;
      }
      const reference = await loadPathwayReference();
      const result = runExperimentAnalysis(pendingTable, { comparison, context, allTestedGenes, allowUnresolvedIds, ncbiGeneIdsConfirmed,
        thresholds: { adjustedPMax: Number(geneFdr), minAbsLog2FoldChange: Number(minimumFoldChange) } }, reference, identities);
      applyAnalysis(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The analysis could not be completed. Your previous results are still available.');
    } finally { setBusy(null); }
  }

  function applyAnalysis(result: ExperimentAnalysis, destination: ResultFocus = 'results') {
    const pathway = destination === 'pathway' ? result.pathways[0] : undefined;
    pendingResultFocus.current = pathway ? 'pathway' : 'results';
    pathwayTrigger.current = null;
    setAnalysis(result); onResults(result);
    setQuery(''); setPage(0); setMemberPage(0); setPathwayId(pathway?.id ?? null); setSignificantOnly(false);
    if (pathway) setSort('fdr');
    setGroupOverlaps(false); setSensitivityOpen(false);
  }

  async function tryExample(destination = exampleDestination.current) {
    if (busy || !emptyResults) return;
    exampleDestination.current = destination;
    setBusy('analyzing'); setError('');
    try {
      const reference = await loadPathwayReference();
      const table = createExampleExperiment();
      const result = runExperimentAnalysis(table, { comparison: EXAMPLE_COMPARISON, context: EXAMPLE_CONTEXT, allTestedGenes: true,
        thresholds: { adjustedPMax: Number(DEFAULT_GENE_FDR), minAbsLog2FoldChange: Number(DEFAULT_FOLD_CHANGE) } }, reference);
      setPendingTable(table); setComparison(EXAMPLE_COMPARISON); setAllTestedGenes(true);
      setContext({ ...EXAMPLE_CONTEXT });
      setGeneFdr(DEFAULT_GENE_FDR); setMinimumFoldChange(DEFAULT_FOLD_CHANGE);
      applyAnalysis(result, destination);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load the example. Try again.');
    } finally { setBusy(null); }
  }

  function clear() {
    ++readSequence.current;
    pendingResultFocus.current = null;
    exampleDestination.current = 'results';
    pendingMappingFocus.current = false;
    pathwayTrigger.current = null;
    if (pendingTable?.isSynthetic) setComparison('');
    setContext(normalizeExperimentContext());
    setPendingTable(null); setAnalysis(null); setAllTestedGenes(false); setBusy(null); setError('');
    setColumnInput(null); setIdentifierColumn(''); setMapping(null); setAllowUnresolvedIds(false); setNcbiGeneIdsConfirmed(false); geneReference.current = null;
    setGroupOverlaps(false); setSensitivityOpen(false);
    if (fileInput.current) fileInput.current.value = '';
    onResults(null); fileInput.current?.focus();
  }

  function template() {
    downloadCsv('synthetic-rnaseq-format-template.csv', 'gene,log2FoldChange,padj,data_kind\nAPOE,1.5,0.01,synthetic\nABCA1,-1.2,0.02,synthetic\nTREM2,0.3,0.8,synthetic\n');
  }

  function reveal(target: HTMLElement | null, block: ScrollLogicalPosition = 'start', scrollTarget = target) {
    if (!target?.getClientRects().length) return;
    target.focus({ preventScroll: true });
    scrollTarget?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block });
  }

  function choosePathway(id: string, button: HTMLButtonElement) {
    pathwayTrigger.current = { id, button };
    setPathwayId(id);
    setMemberPage(0);
    const narrow = window.matchMedia('(max-width: 960px)').matches;
    requestAnimationFrame(() => {
      const heading = detailHeading.current;
      reveal(heading, narrow ? 'start' : 'nearest', narrow ? detailPanel.current : heading);
    });
  }

  function backToPathways() {
    const trigger = pathwayTrigger.current;
    const selectedButton = trigger && trigger.id === selectedPathwayId && trigger.button.getClientRects().length ? trigger.button
      : pathwayList.current?.querySelector<HTMLButtonElement>('.experiment-pathway-choice[aria-pressed="true"]');
    reveal(selectedButton ?? pathwayListHeading.current, selectedButton ? 'center' : 'start');
  }

  function revealExplanations() {
    const details = explanationsDetails.current;
    if (!details) return;
    details.open = true;
    reveal(details.querySelector('summary'));
  }

  function rememberPathway(pathway: EnrichmentResult, trigger: HTMLButtonElement): PathwayOrigin {
    setPathwayId(pathway.id);
    return { name: pathway.name, trigger, heading: detailHeading.current };
  }

  function changePage(next: number) {
    setPage(next); setPathwayId(listed[next * PAGE_SIZE]?.row.id ?? null); setMemberPage(0);
  }

  return <main ref={workspace} className="experiment-workspace" id="experiment-workspace" tabIndex={-1} aria-labelledby="experiment-title">
    <div className="experiment-heading"><h1 id="experiment-title">Analyze results</h1>
      <div className="experiment-heading-actions">
        {emptyResults && <button className="secondary-button" type="button" onClick={() => void tryExample()} disabled={busy !== null}>{loadingExample ? 'Loading example…' : 'Try example'}</button>}
        <button className="text-button" type="button" onClick={template}><Icon name="download" size={16} />CSV template</button>
      </div>
    </div>
    <p className="sr-only" role="status">{loadingExample ? 'Running the synthetic example.' : ''}</p>
    <form className="experiment-input" onSubmit={analyze} aria-label="RNA-seq analysis">
      <label className="experiment-file"><span>Human RNA-seq results</span>
        <input ref={fileInput} type="file" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values" onChange={chooseFile} disabled={busy !== null} aria-describedby="experiment-format" />
      </label>
      {columnInput && <label><span>Gene identifier column</span><select value={identifierColumn} onChange={(event) => chooseColumn(event.target.value)} disabled={busy !== null} required><option value="">Choose column</option>{columnInput.choices.map(({ index, label }) => <option key={index} value={index}>{label}</option>)}</select></label>}
      <label className="experiment-comparison"><span>Comparison</span>
        <input value={comparison} onChange={(event) => setComparison(event.target.value)} required maxLength={160} placeholder="Treatment / control" aria-describedby="experiment-contrast" disabled={loadingExample} />
      </label>
      <span className="sr-only" id="experiment-contrast">Enter the numerator and denominator. Positive log2 fold changes describe higher expression in the numerator.</span>
      <label><span>Gene FDR</span><input type="number" required min="0" max="1" step="any" value={geneFdr} onChange={(event) => setGeneFdr(event.target.value)} disabled={loadingExample} /></label>
      <label><span>|log₂ fold change|</span><input type="number" required min="0" step="any" value={minimumFoldChange} onChange={(event) => setMinimumFoldChange(event.target.value)} disabled={loadingExample} /></label>
      <details className="experiment-input-details experiment-context-input"><summary>Experiment context (optional)</summary>
        <div className="experiment-context-fields">
          <label><span>Tissue or cell model</span><input value={context.model} onChange={(event) => setContext({ ...context, model: event.target.value })} maxLength={MAX_CONTEXT_LENGTH} placeholder="e.g. iPSC-derived microglia" disabled={busy !== null} /></label>
          <label><span>Treatment or condition</span><input value={context.condition} onChange={(event) => setContext({ ...context, condition: event.target.value })} maxLength={MAX_CONTEXT_LENGTH} placeholder="e.g. AD vs control" disabled={busy !== null} /></label>
          <label><span>Study design</span><select value={context.design} onChange={(event) => setContext({ ...context, design: event.target.value as ExperimentContext['design'] })} disabled={busy !== null}>
            {Object.entries(STUDY_DESIGN_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select></label>
          <label><span>Sample type</span><select value={context.sampleType} onChange={(event) => setContext({ ...context, sampleType: event.target.value as ExperimentContext['sampleType'] })} disabled={busy !== null}>
            {Object.entries(SAMPLE_TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select></label>
        </div>
      </details>
      {pendingTable?.identifierType === 'ncbi_gene' && <label className="experiment-background"><input type="checkbox" required checked={ncbiGeneIdsConfirmed} onChange={(event) => setNcbiGeneIdsConfirmed(event.target.checked)} disabled={busy !== null} />These are NCBI Gene IDs (Entrez), not row numbers</label>}
      <label className="experiment-background"><input type="checkbox" required checked={allTestedGenes} onChange={(event) => setAllTestedGenes(event.target.checked)} disabled={loadingExample} />This table contains all tested genes</label>
      <div className="experiment-run-actions"><button className="primary-button" type="submit" disabled={!pendingTable || busy !== null}>
        {busy === 'analyzing' ? 'Analyzing…' : changed ? 'Apply changes' : 'Analyze results'}<Icon name="arrow" size={16} />
      </button>{(analysis || pendingTable) && <button className="text-button" type="button" onClick={clear} disabled={busy === 'analyzing'}>Remove results</button>}</div>
      {busy === 'reading' && <p className="experiment-input-status" role="status">Reading results…</p>}
      {error && <p className="experiment-error" role="alert">{error}</p>}
      {mapping && pendingTable !== analysis?.table && <div ref={mappingRegion} className="experiment-mapping" tabIndex={-1} role="region" aria-label="Identifier review">
        {mapping.unresolvedCount > 0 && !mapping.collisionCount && <label className="experiment-background"><input type="checkbox" required checked={allowUnresolvedIds} onChange={(event) => setAllowUnresolvedIds(event.target.checked)} />Keep unresolved IDs unannotated in the eligible background</label>}
        <GeneMappingDetails key={pendingTable?.filename} report={mapping} />
      </div>}
      <details className="experiment-input-details"><summary>Input format and privacy</summary>
        <p id="experiment-format">CSV or TSV with one human gene symbol, Ensembl gene ID or NCBI Gene ID per row and columns <code>gene</code>, <code>log2FoldChange</code> and <code>padj</code>. Choose the identifier column if several are present. Include the full tested table, including nonsignificant genes. Maximum 5 MiB and 50,000 rows.</p>
        <p>Ensembl and NCBI Gene IDs use pinned HGNC cross-references, with ambiguous/unmapped IDs reported and duplicate gene mappings blocked. NCBI Gene IDs are positive whole-number identifiers (Entrez IDs), not row numbers. Symbol inputs keep exact spelling. Rows missing either statistic remain in the input but are excluded from enrichment. Input species and annotation release are not verified.</p>
        <p>File contents are processed on this device and stay in this tab. They are not uploaded or automatically saved. The CSV template contains synthetic values and demonstrates the format only.</p>
      </details>
    </form>

    {analysis && <section className="experiment-results" aria-labelledby="experiment-results-title">
      <div className="experiment-results-heading"><h2 ref={resultHeading} tabIndex={-1} id="experiment-results-title">{analysis.comparison}</h2><span>{analysis.table.isSynthetic ? 'Synthetic example · invented measurements' : analysis.table.filename} · {integer(analysis.table.rows.length)} {analysis.table.isSynthetic ? 'example' : 'uploaded'} rows</span></div>
      <dl className="experiment-counts">
        <div><dt>Eligible tested genes</dt><dd>{integer(analysis.backgroundGenes.length)}</dd></div>
        <div><dt>Selected genes</dt><dd>{integer(analysis.selected.length)}</dd></div>
        <div><dt>Reference-mapped genes</dt><dd>{integer(analysis.mappedGenesCount)}</dd></div>
        <div><dt>Tested pathways</dt><dd>{integer(analysis.pathways.length)}</dd></div>
      </dl>
      <div className="experiment-results-layout">
        <section className="experiment-pathways" ref={pathwayList} aria-labelledby="experiment-pathways-title">
          <div className="experiment-pathways-heading">
            <h3 ref={pathwayListHeading} tabIndex={-1} id="experiment-pathways-title">Pathways</h3>
            {analysis.pathways.length > 0 && <button className="secondary-button" type="button" aria-label="Download CSV of all tested pathways"
              onClick={() => {
                const filename = analysis.table.isSynthetic ? 'synthetic-example-pathways.csv' : 'pathway-results.csv';
                downloadCsv(filename, `\uFEFF${buildPathwayResultsCsv(analysis)}`);
              }}>
              <Icon name="download" size={16} />Download CSV
            </button>}
          </div>
          <div className="experiment-table-tools">
            <label className="experiment-pathway-search"><span className="sr-only">Find pathways</span><input type="search" placeholder="Find pathways" value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); setPathwayId(null); setMemberPage(0); }} /></label>
            <label><span className="sr-only">Sort pathways</span><select aria-label="Sort pathways" value={sort} onChange={(event) => { setSort(event.target.value); setPage(0); setPathwayId(null); setMemberPage(0); }}>
              <option value="fdr">Pathway FDR</option><option value="hits">Selected hits</option><option value="name">Pathway name</option>
            </select></label>
            <div className="experiment-pathway-options">
              <label className="experiment-significance"><input type="checkbox" checked={significantOnly} onChange={(event) => { setSignificantOnly(event.target.checked); setPage(0); setPathwayId(null); setMemberPage(0); }} />Pathway FDR ≤ 0.05</label>
              <label className="experiment-significance"><input ref={groupToggle} type="checkbox" checked={groupOverlaps} onChange={(event) => { setGroupOverlaps(event.target.checked); setPage(0); if (event.target.checked) robustness.request('grouping'); }} />Group overlaps</label>
            </div>
          </div>
          {groupOverlaps && robustness.grouping.status === 'running' && <p role="status">Grouping pathways…</p>}
          {groupOverlaps && robustness.grouping.status === 'error' && <div role="alert"><p>{robustness.grouping.error}</p><button className="secondary-button" type="button" onClick={() => { groupToggle.current?.focus({ preventScroll: true }); robustness.request('grouping'); }}>Retry pathway grouping</button></div>}
          {visibleRows.length ? <>
            <div className="experiment-table-scroll" role="region" aria-label="Pathway results" tabIndex={0}>
              <table className="experiment-table"><thead><tr><th scope="col">Pathway</th><th scope="col">Selected hits</th><th scope="col">Eligible members</th><th scope="col">Pathway FDR</th></tr></thead>
                <tbody>{visibleRows.map(({ row, group }) => <tr key={row.id} data-selected={row.id === selectedPathway?.id || group?.members.some(({ id }) => id === selectedPathway?.id)}>
                  <th scope="row"><button type="button" className="experiment-pathway-choice" aria-pressed={row.id === selectedPathway?.id} aria-controls="experiment-pathway-detail"
                    onClick={(event) => choosePathway(row.id, event.currentTarget)}>{row.name}<Icon name="arrow" size={14} /></button>
                    {group && <PathwayGroupMembers group={group} lookup={pathwayLookup} selectedId={selectedPathway?.id} searching={Boolean(query.trim())} onChoose={choosePathway} />}
                  </th>
                  <td>{integer(row.overlapSize)}</td><td>{integer(row.pathwayMeasuredSize)}</td><td>{formatProbability(row.adjustedPValue, row.logAdjustedPValue)}</td>
                </tr>)}</tbody>
              </table>
            </div>
            <div className="experiment-pagination"><span>{integer(page * PAGE_SIZE + 1)}–{integer(Math.min((page + 1) * PAGE_SIZE, listed.length))} of {integer(listed.length)}{groupOverlaps && robustness.grouping.result ? ` groups (${integer(filtered.length)} pathways)` : ''}</span>
              <nav aria-label="Pathway result pages"><button className="secondary-button" type="button" disabled={page === 0} onClick={() => changePage(page - 1)}>Previous</button><button className="secondary-button" type="button" disabled={(page + 1) * PAGE_SIZE >= listed.length} onClick={() => changePage(page + 1)}>Next</button></nav>
            </div>
          </> : <div className="experiment-empty" role="status"><h3>{query.trim() ? 'No matching pathways' : significantOnly ? 'No pathways pass this FDR cutoff' : 'No eligible genes map to the pathway reference'}</h3>
            {(query || significantOnly) && <button className="secondary-button" type="button" onClick={() => { setQuery(''); setSignificantOnly(false); setPage(0); }}>Show all tested pathways</button>}
          </div>}
        </section>
        {selectedPathway && <section className="experiment-pathway-detail" id="experiment-pathway-detail" ref={detailPanel} aria-labelledby="experiment-pathway-title">
          <button className="text-button experiment-back-pathways" type="button" onClick={backToPathways}><Icon name="back" size={16} />Back to pathways</button>
          <h3 ref={detailHeading} tabIndex={-1} id="experiment-pathway-title" aria-describedby={analysis.table.isSynthetic ? 'experiment-pathway-example' : undefined}>{selectedPathway.name}</h3>
          {analysis.table.isSynthetic && <p className="experiment-pathway-example" id="experiment-pathway-example">Synthetic example · invented measurements</p>}
          <dl className="experiment-pathway-metrics">
            <div><dt>Pathway FDR</dt><dd>{formatProbability(selectedPathway.adjustedPValue, selectedPathway.logAdjustedPValue)}</dd></div>
            <div><dt>Selected / eligible members</dt><dd>{integer(selectedPathway.overlapSize)} / {integer(selectedPathway.pathwayMeasuredSize)}</dd></div>
          </dl>
          <a className="experiment-source-link" href={selectedPathway.url} target="_blank" rel="noreferrer">Reactome · {selectedPathway.id}<Icon name="external" size={14} /></a>
          <nav className="experiment-pathway-jumps" aria-label="Pathway detail sections">
            <button className="secondary-button" type="button" onClick={() => reveal(membersHeading.current)}>Genes</button>
            <button className="secondary-button" type="button" onClick={() => reveal(evidenceHeading.current)}>Evidence</button>
            {explanations && <button className="secondary-button" type="button" onClick={revealExplanations}>{explanationsLabel}</button>}
          </nav>
          <ThresholdSensitivity pathway={selectedPathway} open={sensitivityOpen} onToggle={(open) => { setSensitivityOpen(open); if (open) robustness.request('sensitivity'); }} status={robustness.sensitivity.status} report={robustness.sensitivity.result} error={robustness.sensitivity.error} onRetry={() => robustness.request('sensitivity')} />
          <h4 className="experiment-members-heading" ref={membersHeading} tabIndex={-1}>Eligible genes</h4>
          <div className="experiment-table-scroll" role="region" aria-label="Eligible pathway members" tabIndex={0}>
            <table className="experiment-table experiment-member-table"><thead><tr><th scope="col">Gene</th><th scope="col">log₂FC</th><th scope="col">Gene FDR</th><th scope="col">Selected</th></tr></thead>
              <tbody>{eligibleMembers.slice(memberPage * MEMBER_PAGE_SIZE, (memberPage + 1) * MEMBER_PAGE_SIZE).map((row) => <tr key={row.gene}>
                <th scope="row" aria-label={row.gene} className={curatedGenes.has(row.gene) ? 'experiment-member-linked' : undefined}>{curatedGenes.has(row.gene)
                  ? <button type="button" className="experiment-member-gene" aria-label={`View ${row.gene} evidence`}
                    onClick={(event) => onInspectGene(row.gene, rememberPathway(selectedPathway, event.currentTarget))}><span>{row.gene}</span><Icon name="arrow" size={13} /></button>
                  : row.gene}</th><td>{foldChange(row.log2FoldChange)}</td><td>{row.padj === null ? 'Not recorded' : formatProbability(row.padj)}</td><td>{selectedGenes.has(row.gene) ? 'Yes' : 'No'}</td>
              </tr>)}</tbody>
            </table>
          </div>
          {eligibleMembers.length > MEMBER_PAGE_SIZE && <div className="experiment-pagination"><span>{integer(memberPage * MEMBER_PAGE_SIZE + 1)}–{integer(Math.min((memberPage + 1) * MEMBER_PAGE_SIZE, eligibleMembers.length))} of {integer(eligibleMembers.length)}</span><nav aria-label="Eligible member pages"><button className="secondary-button" type="button" disabled={memberPage === 0} onClick={() => setMemberPage(memberPage - 1)}>Previous</button><button className="secondary-button" type="button" disabled={(memberPage + 1) * MEMBER_PAGE_SIZE >= eligibleMembers.length} onClick={() => setMemberPage(memberPage + 1)}>Next</button></nav></div>}
          {explanations && <PossibleExplanations key={`explanations-${analysis.createdAt}-${selectedPathway.id}`} report={explanations} label={explanationsLabel} detailsRef={explanationsDetails} />}
          <PathwayEvidence key={`${analysis.createdAt}-${selectedPathway.id}-${snapshot.dataset_version}`} snapshot={snapshot} analysis={analysis}
            pathwayId={selectedPathway.id} headingRef={evidenceHeading}
            onInspectFinding={(id, trigger) => onInspectFinding(id, rememberPathway(selectedPathway, trigger))} />
          {questions.length > 0 && <section className="experiment-questions" aria-label={analysis.table.isSynthetic ? 'Example questions' : 'Questions to investigate'}><h4>{analysis.table.isSynthetic ? 'Example questions' : 'Questions to investigate'}</h4>
            {questions.map((item) => <article key={item.id}><h5>{item.question}</h5><p>{item.premise}</p><details><summary>Assumptions and proposed test</summary><ul>{item.assumptions.map((assumption) => <li key={assumption}>{assumption}</li>)}</ul><p>{item.suggestedTest}</p></details><ul className="experiment-question-sources">{item.sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.title}<Icon name="external" size={13} /></a></li>)}</ul></article>)}
          </section>}
        </section>}
      </div>
      <details className="experiment-methods"><summary>Methods and reference</summary>
        <details><summary>Applied experiment context</summary><ExperimentContextDetails context={analysis.context} /><p>Context is provided by the researcher and shapes follow-up questions. It does not change the uploaded statistics, pathway reference or enrichment calculations.</p></details>
        {analysis.identifierMapping && <GeneMappingDetails key={analysis.createdAt} report={analysis.identifierMapping} />}
        <dl className="context-list">
          {analysis.table.isSynthetic && <div><dt>Example data</dt><dd>All measurements are invented. This small demonstration background is not a real experiment. Pathway memberships use the same pinned reference as uploaded analyses.</dd></div>}
          <div><dt>Selected set</dt><dd>Gene FDR ≤ {analysis.thresholds.adjustedPMax}; |log₂ fold change| ≥ {analysis.thresholds.minAbsLog2FoldChange}. Supplied gene adjusted p-values are used without recalculation.</dd></div>
          <div><dt>Eligible background</dt><dd>{integer(analysis.backgroundGenes.length)} unique symbols with complete log2FoldChange and padj values, including unannotated eligible genes. {integer(analysis.table.missingStatisticsCount)} incomplete rows remain in the uploaded input and are excluded from the enrichment background and selected set.</dd></div>
          <div><dt>Pathway correction</dt><dd>Right-tailed hypergeometric tests; Benjamini–Hochberg correction across all {integer(analysis.pathways.length)} pathways with eligible members, including zero-overlap pathways.</dd></div>
          <div><dt>Overlap groups</dt><dd>Greedy groups use Jaccard ≥0.5 (shared genes / union) on complete eligible pathway membership, including genes outside the selected set. Representatives are chosen by ascending pathway BH, raw p-value, then ID; each member meets the cutoff against its original representative. Groups are navigation aids, not independent mechanisms or Reactome hierarchy. Original pathway statistics and the full BH family are unchanged. Search can show a group representative beside matching members; Jaccard values always refer to that original representative.</dd></div>
          <div><dt>Interpretation</dt><dd>Up/down genes are pooled for membership testing; signed changes remain visible individually. Pathway FDR tests overrepresentation, not pathway activity. Overlapping parent/child pathways are not independent mechanisms. RNA-seq gene-length and expression-dependent selection bias are not modeled. Questions are proposals for investigation; novelty and experimental feasibility have not been established.</dd></div>
          <div><dt>Reference</dt><dd>{analysis.reference.reference_id}</dd></div>
          <div><dt>Upstream Reactome release</dt><dd>{analysis.reference.upstream_release ?? 'Not recorded'}</dd></div>
          <div><dt>Source</dt><dd><a href={analysis.reference.source.url} target="_blank" rel="noreferrer">Pinned gene-set file<Icon name="external" size={13} /></a><br />Commit: {analysis.reference.source.commit}<br />SHA-256: {analysis.reference.source.sha256}</dd></div>
          <div><dt>Reuse</dt><dd>{analysis.reference.source.attribution} <a href={analysis.reference.source.terms_url} target="_blank" rel="noreferrer">{analysis.reference.source.license}<Icon name="external" size={13} /></a></dd></div>
          <div><dt>Input storage</dt><dd>This tab only. File contents are not uploaded or automatically saved.</dd></div>
        </dl>
      </details>
    </section>}
  </main>;
}
