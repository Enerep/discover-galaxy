import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { DISEASE_COLLECTIONS, isCollectionId } from '../../../data/collections.ts';
import type { CollectionId } from '../../../data/collections.ts';
import { EntitySearch } from './components/EntitySearch.tsx';
import { Inspector } from './components/Inspector.tsx';
import { ShareDialog } from './components/ShareDialog.tsx';
import { ThemeControl } from './components/ThemeControl.tsx';
import { WorkspaceHelp } from './components/WorkspaceHelp.tsx';
import { EvidenceComparison } from './components/EvidenceComparison.tsx';
import { MapComparisonDialog } from './components/MapComparisonDialog.tsx';
import { ResearchBrief } from './components/ResearchBrief.tsx';
import { EntityShapeMark, Icon, TYPE_LABELS } from './components/ui.tsx';
import { getEntityClaims, loadDataset, searchEntities } from './lib/dataset.ts';
import type { EntityType, Snapshot } from './lib/types.ts';
import { buildExplorerGraph } from './lib/explorer-graph.ts';
import type { GraphScope } from './lib/explorer-graph.ts';
import { useReducedMotion } from './lib/useReducedMotion.ts';
import { buildShareUrl, parseShareState, readSharedCollection } from './lib/share-state.ts';
import type { ExplorerShareState } from './lib/share-state.ts';
import { findComparisonPartner } from './lib/compare-evidence.ts';
import { useResearchBrief } from './lib/useResearchBrief.ts';
import { BRIEF_STORAGE_KEY } from './lib/research-brief.ts';
import type { ExperimentAnalysis } from './lib/experiment-analysis.ts';
import type { PathwayOrigin } from './components/ExperimentWorkspace.tsx';
import { buildMapComparison } from './lib/map-comparison.ts';
import type { MapComparison, MapComparisonCohort } from './lib/map-comparison.ts';

const Galaxy = lazy(() => import('./components/Galaxy.tsx'));
const ExperimentWorkspace = lazy(() => import('./components/ExperimentWorkspace.tsx'));
const COLLECTION_IDS = Object.keys(DISEASE_COLLECTIONS) as CollectionId[];
const FILTERS: { value: EntityType | 'all'; label: string }[] = [
  { value: 'all', label: 'All types' }, { value: 'gene', label: 'Genes' },
  { value: 'protein', label: 'Proteins' }, { value: 'pathway', label: 'Pathways' },
  { value: 'disease', label: 'Diseases' }, { value: 'paper', label: 'Papers' },
];

class SceneBoundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function App() {
  let snapshots: Record<CollectionId, Snapshot>;
  let mapComparison: MapComparison;
  try {
    snapshots = Object.fromEntries(COLLECTION_IDS.map((id) => [id, loadDataset(DISEASE_COLLECTIONS[id].data)])) as typeof snapshots;
    mapComparison = buildMapComparison(snapshots);
  }
  catch (error) {
    return (
      <main className="load-error">
        <Icon name="galaxy" size={36} /><h1>Unable to load the dataset</h1>
        <p>The data did not pass its integrity checks.</p>
        <details><summary>Validation details</summary><pre>{String(error)}</pre></details>
      </main>
    );
  }
  return <Explorer snapshots={snapshots} mapComparison={mapComparison} />;
}

function defaultView(collectionId: CollectionId, view: ExplorerShareState['view'] = 'graph'): ExplorerShareState {
  return { entityId: DISEASE_COLLECTIONS[collectionId].initialEntityId, claimId: null, query: '', filter: 'all', view };
}

function readLocation(snapshots: Record<CollectionId, Snapshot>) {
  const url = new URL(window.location.href);
  const id = readSharedCollection(url);
  return { id, state: parseShareState(url, snapshots[id], id) ?? defaultView(id) };
}

function Explorer({ snapshots, mapComparison }: { snapshots: Record<CollectionId, Snapshot>; mapComparison: MapComparison }) {
  const [{ id: initialCollection, state: initialState }] = useState(() => readLocation(snapshots));
  const [collectionId, setCollectionId] = useState(initialCollection);
  const snapshot = snapshots[collectionId];
  const [query, setQuery] = useState(initialState.query);
  const [filter, setFilter] = useState<EntityType | 'all'>(initialState.filter);
  const [selectedId, setSelectedId] = useState(initialState.entityId);
  const [selectedClaimId, setSelectedClaimId] = useState<string | null>(initialState.claimId);
  const [view, setView] = useState<'graph' | 'list'>(initialState.view);
  const [graphMode, setGraphMode] = useState<GraphScope['mode']>('focus');
  const [expanded, setExpanded] = useState(false);
  const [trail, setTrail] = useState<GraphScope[]>([]);
  const [resetKey, setResetKey] = useState(0);
  const [zoomStep, setZoomStep] = useState(0);
  const [webglFailed, setWebglFailed] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [comparisonIds, setComparisonIds] = useState<[string, string] | null>(null);
  const [mapComparisonOpen, setMapComparisonOpen] = useState(false);
  const [briefOpen, setBriefOpen] = useState(false);
  const [workspace, setWorkspace] = useState<'explore' | 'analysis'>('explore');
  const [analysisVisited, setAnalysisVisited] = useState(false);
  const [exampleRequest, setExampleRequest] = useState(0);
  const [canStartExample, setCanStartExample] = useState(true);
  const [experiment, setExperiment] = useState<ExperimentAnalysis | null>(null);
  const [pathwayOrigin, setPathwayOrigin] = useState<(PathwayOrigin & { fromFinding?: boolean }) | null>(null);
  const pendingPathwayReturn = useRef<PathwayOrigin | null>(null);
  const research = {
    alzheimers: useResearchBrief(snapshots.alzheimers),
    'lewy-bodies': useResearchBrief(snapshots['lewy-bodies'], `${BRIEF_STORAGE_KEY}:lewy-bodies`),
  }[collectionId];
  const graphCapture = useRef<(() => HTMLCanvasElement) | null>(null);
  const receiveCapture = useCallback((capture: (() => HTMLCanvasElement) | null) => { graphCapture.current = capture; }, []);
  const captureGraph = useCallback(() => graphCapture.current?.(), []);
  const aboutRef = useRef<HTMLDialogElement>(null);
  const graphRef = useRef<HTMLElement>(null);
  const inspectorRef = useRef<HTMLElement>(null);
  const briefTrigger = useRef<HTMLButtonElement>(null);
  const focusConnection = useRef(false);
  const reducedMotion = useReducedMotion();
  const matches = useMemo(() => searchEntities(snapshot, query, filter), [snapshot, query, filter]);
  const selected = snapshot.entities.find(({ id }) => id === selectedId) ?? snapshot.entities[0];
  const related = getEntityClaims(snapshot, selected.id);
  const activeClaim = related.find(({ id }) => id === selectedClaimId) ?? related[0];
  const comparisonPartner = useMemo(() => activeClaim ? findComparisonPartner(snapshot, activeClaim.id) : undefined, [snapshot, activeClaim]);
  const shareUrl = useMemo(() => {
    try {
      return buildShareUrl(new URL(window.location.href), {
        entityId: selected.id, claimId: activeClaim?.id ?? null, query, filter, view,
      }, snapshot, collectionId);
    } catch { return ''; }
  }, [snapshot, collectionId, selected.id, activeClaim?.id, query, filter, view]);
  const paperCount = snapshot.entities.filter(({ type }) => type === 'paper').length;
  const filtered = !!query.trim() || filter !== 'all';
  const experimentRows = useMemo(() => new Map(experiment?.rows.map((row) => [row.gene, row]) ?? []), [experiment]);
  const observation = selected.type === 'gene' ? experimentRows.get(selected.label) : undefined;

  useLayoutEffect(() => {
    if (!focusConnection.current) return;
    inspectorRef.current?.querySelector<HTMLElement>('.selected-title')?.focus({ preventScroll: true });
    focusConnection.current = false;
  }, [selectedId, selectedClaimId]);

  useLayoutEffect(() => {
    const origin = pendingPathwayReturn.current;
    if (workspace !== 'analysis' || !origin) return;
    pendingPathwayReturn.current = null;
    const returningToTrigger = origin.trigger.getClientRects().length > 0;
    const target = returningToTrigger ? origin.trigger : origin.heading;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: returningToTrigger ? 'center' : 'start', inline: 'nearest' });
  }, [workspace]);

  function togglePin(claimId: string) {
    const success = research.change(research.brief.pinned_claim_ids.includes(claimId)
      ? { type: 'unpin', claimId } : { type: 'pin', claimIds: [claimId] });
    if (!success) setBriefOpen(true);
  }
  function includeComparison(pair: [string, string]) {
    research.includeComparison(pair);
    setComparisonIds(null);
    setBriefOpen(true);
  }
  function closeBrief() {
    setBriefOpen(false);
    requestAnimationFrame(() => briefTrigger.current?.focus({ preventScroll: true }));
  }
  function viewBriefFinding(id: string) {
    const claim = snapshot.claims.find((claim) => claim.id === id);
    if (!claim) return;
    setBriefOpen(false);
    followConnection(claim.subject_id, claim.id);
    // A dialog can also return to the currently selected record.
    requestAnimationFrame(openEvidence);
  }
  function openAnalysis() {
    pendingPathwayReturn.current = pathwayOrigin;
    setPathwayOrigin(null);
    setAnalysisVisited(true);
    setWorkspace('analysis');
  }
  function openExample() {
    setExampleRequest((request) => request + 1);
    openAnalysis();
  }
  function recordAnalysis(result: ExperimentAnalysis | null) {
    setExperiment(result);
    setPathwayOrigin(null);
    pendingPathwayReturn.current = null;
  }
  function inspectExperimentGene(gene: string, origin: PathwayOrigin) {
    const entity = snapshot.entities.find((entity) => entity.type === 'gene' && entity.label === gene);
    if (!entity) return;
    setPathwayOrigin(origin);
    setWorkspace('explore');
    clearFilters();
    selectEntity(entity.id);
    requestAnimationFrame(openEvidence);
  }
  function inspectExperimentFinding(claimId: string, origin: PathwayOrigin) {
    const claim = snapshot.claims.find(({ id }) => id === claimId);
    if (!claim) return;
    setPathwayOrigin({ ...origin, fromFinding: true });
    setWorkspace('explore');
    clearFilters();
    focusEntity(claim.subject_id);
    setSelectedClaimId(claim.id);
    requestAnimationFrame(openEvidence);
  }

  function openComparison() {
    if (activeClaim && comparisonPartner) setComparisonIds([activeClaim.id, comparisonPartner.id]);
  }
  function changeComparison(side: 0 | 1, id: string) {
    setComparisonIds((current) => {
      if (!current || current[1 - side] === id || !snapshot.claims.some((claim) => claim.id === id)) return current;
      return side === 0 ? [id, current[1]] : [current[0], id];
    });
  }

  function chooseCollection(id: string) {
    if (!isCollectionId(id) || id === collectionId) return;
    const url = buildShareUrl(new URL(window.location.href), defaultView(id, view), snapshots[id], id);
    window.location.hash = new URL(url).hash;
  }

  const enterView = useCallback((id: CollectionId, next: ExplorerShareState) => {
    setCollectionId(id);
    setWorkspace('explore');
    setShareOpen(false);
    setComparisonIds(null);
    setMapComparisonOpen(false);
    setBriefOpen(false);
    if (aboutRef.current?.open) aboutRef.current.close();
    setGraphMode('focus');
    setExpanded(false);
    setTrail([]);
    setQuery(next.query);
    setFilter(next.filter);
    setSelectedId(next.entityId);
    setSelectedClaimId(next.claimId);
    setView(webglFailed ? 'list' : next.view);
  }, [webglFailed]);

  function viewMapFinding(cohort: MapComparisonCohort) {
    const next: ExplorerShareState = { ...defaultView(cohort.collection, view), entityId: mapComparison.geneId, claimId: cohort.claimId };
    const url = new URL(buildShareUrl(new URL(window.location.href), next, snapshots[cohort.collection], cohort.collection));
    // Explorer selection can change without rewriting the fragment. Save the
    // actual starting selection so browser Back restores it after this jump.
    if (shareUrl) window.history.replaceState(window.history.state, '', new URL(shareUrl).hash);
    if (url.hash !== window.location.hash) window.history.pushState(null, '', url.hash);
    enterView(cohort.collection, next);
    requestAnimationFrame(() => {
      const statement = inspectorRef.current?.querySelector<HTMLElement>('.finding-statement') ?? null;
      if (pathwayOrigin?.fromFinding || !statement) openEvidence();
      else moveTo(statement);
    });
  }

  useEffect(() => {
    const restore = () => {
      if (['#explorer', '#experiment-workspace'].includes(window.location.hash)) return;
      const { id, state: next } = readLocation(snapshots);
      enterView(id, next);
    };
    window.addEventListener('hashchange', restore);
    return () => window.removeEventListener('hashchange', restore);
  }, [snapshots, enterView]);

  const graph = useMemo(() => buildExplorerGraph(snapshot, {
    selectedId, selectedClaimId: activeClaim?.id ?? null, mode: graphMode, expanded, query, filter,
  }), [snapshot, selectedId, activeClaim?.id, graphMode, expanded, query, filter]);

  function rememberView() {
    setTrail((current) => [...current.slice(-23), {
      selectedId, selectedClaimId, mode: graphMode, expanded, query, filter,
    }]);
  }
  function previousView() {
    const previous = trail.at(-1);
    if (!previous) return;
    setTrail((current) => current.slice(0, -1));
    setSelectedId(previous.selectedId);
    setSelectedClaimId(previous.selectedClaimId);
    setGraphMode(previous.mode);
    setExpanded(previous.expanded);
    setQuery(previous.query);
    setFilter(previous.filter);
  }
  function focusEntity(id: string) {
    selectEntity(id);
    clearFilters();
    setGraphMode('focus');
  }
  function showOverview() {
    rememberView();
    clearFilters();
    setExpanded(false);
    setGraphMode('overview');
  }

  function selectEntity(id: string) {
    if (id !== selectedId || graphMode !== 'focus' || filtered) rememberView();
    setGraphMode('focus');
    setExpanded(false);
    setSelectedId(id);
    setSelectedClaimId(null);
  }
  function selectClaim(id: string) {
    const claim = snapshot.claims.find((item) => item.id === id);
    if (!claim) return;
    if (!getEntityClaims(snapshot, selectedId).some((item) => item.id === id)) focusEntity(claim.subject_id);
    setSelectedClaimId(id);
  }
  function followConnection(entityId: string, claimId: string) {
    if (entityId !== selectedId) rememberView();
    setGraphMode('focus');
    setExpanded(false);
    focusConnection.current = true;
    setQuery('');
    setFilter('all');
    setSelectedId(entityId);
    setSelectedClaimId(claimId);
  }
  function clearFilters() { setQuery(''); setFilter('all'); }
  function unavailable() { setWebglFailed(true); setView('list'); }
  function moveTo(target: HTMLElement | null, focus: HTMLElement | null = target) {
    focus?.focus({ preventScroll: true });
    target?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  }
  function openEvidence() {
    if (inspectorRef.current) inspectorRef.current.scrollTop = 0;
    moveTo(inspectorRef.current, inspectorRef.current?.querySelector<HTMLElement>('.selected-title'));
  }
  function backToGraph() { moveTo(graphRef.current); }

  const workspaceId = workspace === 'explore' ? 'explorer' : 'experiment-workspace';
  return (
    <div className="app-shell">
      <a className="skip-link" href={`#${workspaceId}`} onClick={(event) => {
        const target = document.getElementById(workspaceId);
        if (!target) return;
        event.preventDefault();
        target.focus({ preventScroll: true });
        target.scrollIntoView();
      }}>Skip to workspace</a>
      <header className="app-header">
        <a className="brand" href="/" aria-label="Discovery Galaxy home"><Icon name="galaxy" size={29} /><span>Discovery Galaxy</span></a>
        <div className="header-actions">
          <ThemeControl />
          <button className="data-status" aria-label="About the data" onClick={() => aboutRef.current?.showModal()}>
            <span className="draft-dot" /><span className="status-full">Source-checked draft</span><span className="status-compact">Draft</span><Icon name="info" size={16} />
          </button>
          <a className="project-link" href="https://github.com/Enerep/discover-galaxy" target="_blank" rel="noreferrer">GitHub <Icon name="external" size={14} /></a>
        </div>
      </header>

      <nav className="workspace-navigation" aria-label="Workspace">
        <div className="workspace-tabs">
          <div className="workspace-tab" data-active={workspace === 'explore'}>
            <button aria-pressed={workspace === 'explore'} onClick={() => setWorkspace('explore')}><Icon name="galaxy" size={17} />Explore</button>
            <WorkspaceHelp workspace="explore" />
          </div>
          <div className="workspace-tab" data-active={workspace === 'analysis'}>
            <button aria-pressed={workspace === 'analysis'} onClick={openAnalysis}><Icon name="analysis" size={17} />Analyze results</button>
            <WorkspaceHelp workspace="analysis" />
          </div>
        </div>
        {workspace === 'explore' && canStartExample && <button className="primary-button workspace-example" type="button"
          onClick={openExample}>Try RNA-seq example<Icon name="arrow" size={16} /></button>}
      </nav>
      {analysisVisited && <div className="analysis-view" hidden={workspace !== 'analysis'}>
        <Suspense fallback={<p className="workspace-loading" role="status">Loading analysis…</p>}>
          <ExperimentWorkspace snapshot={snapshot} exampleRequest={exampleRequest} onExampleAvailability={setCanStartExample}
            onInspectGene={inspectExperimentGene} onInspectFinding={inspectExperimentFinding} onResults={recordAnalysis} />
        </Suspense>
      </div>}
      <div className="workspace" hidden={workspace !== 'explore'}>
        <main className="explorer" id="explorer" tabIndex={-1}>
          <div className="page-heading">
            <div className="disease-map">
              <h1 className="sr-only">{snapshot.scope.disease.replaceAll("'", '’')}</h1>
              <select aria-label="Disease map" value={collectionId} onChange={(event) => chooseCollection(event.target.value)}>
                {COLLECTION_IDS.map((id) => <option key={id} value={id}>{snapshots[id].scope.disease.replaceAll("'", '’')}</option>)}
              </select>
              <Icon name="down" size={17} />
            </div>
            <div className="workspace-actions">
              <button ref={briefTrigger} className="secondary-button brief-trigger" aria-label="Research brief" onClick={() => setBriefOpen(true)}><Icon name="brief" size={17} />Research brief
                {research.brief.pinned_claim_ids.length > 0 && <span className="brief-count" aria-hidden="true">{research.brief.pinned_claim_ids.length}</span>}
              </button>
              <button className="secondary-button share-trigger" onClick={() => setShareOpen(true)}><Icon name="share" size={17} />Share</button>
            </div>
          </div>
          {experiment && <section className="experiment-context" aria-label="Active experiment">
            <div><strong>{experiment.comparison}</strong><span>{experiment.table.isSynthetic ? 'Synthetic example · invented measurements' : experiment.table.filename}</span></div>
            {!pathwayOrigin && <button className="text-button" onClick={openAnalysis}>Analysis results<Icon name="arrow" size={14} /></button>}
          </section>}
          <div className="explorer-tools">
            <EntitySearch query={query} matches={matches} onQuery={setQuery} onSelect={focusEntity} />
            <div className="type-filter">
              <select aria-label="Filter by entity type" value={filter} onChange={(event) => setFilter(event.target.value as EntityType | 'all')}>
                {FILTERS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
              <Icon name="down" size={16} />
            </div>
            <div className="view-switch" role="group" aria-label="View mode">
              <button aria-label="Graph view" aria-pressed={view === 'graph'} disabled={webglFailed} onClick={() => setView('graph')}><Icon name="galaxy" size={16} />Graph</button>
              <button aria-label="List view" aria-pressed={view === 'list'} onClick={() => setView('list')}><Icon name="list" size={16} />List</button>
            </div>
          </div>

          <section className="graph-card" ref={graphRef} tabIndex={-1} aria-label="Knowledge explorer">
            <div className={filtered ? 'view-toolbar' : 'sr-only'}>
              <p className="result-status" role="status">
                {filtered ? `${matches.length} ${matches.length === 1 ? 'match' : 'matches'}` : `${snapshot.entities.length} entities · ${paperCount} papers`}
                {query.trim() && filter === 'all' && view === 'graph' && graph.entities.length > matches.length
                  && <span> · {graph.entities.length - matches.length} related</span>}
              </p>
              {filtered && <button className="clear-filters" onClick={clearFilters}>Clear filters</button>}
            </div>

            {view === 'graph' && matches.length > 0 && <nav className="graph-navigation" aria-label="Graph navigation">
              <button className="text-button" aria-label="Previous graph view" disabled={!trail.length} onClick={previousView}><Icon name="back" size={16} />Back</button>
              <strong>{graph.focused ? `${selected.label} connections` : filtered ? 'Search results' : 'Overview'}</strong>
              <div>
                {graph.focused && graph.canExpand && <button className="text-button" aria-expanded={expanded} onClick={() => { rememberView(); setExpanded((value) => !value); }}>{expanded ? 'Collapse' : 'Expand connections'}</button>}
                {graphMode === 'overview' || filtered
                  ? <button className="text-button" onClick={() => focusEntity(selectedId)}>Focus selection</button>
                  : <button className="text-button" onClick={showOverview}>Overview</button>}
              </div>
              <span className="sr-only" role="status">{graph.entities.length} entities in this graph view</span>
            </nav>}

            <div className={`viewport ${view === 'list' ? 'list-mode' : ''}`}>
              {!matches.length ? (
                <div className="empty-state" role="status">
                  <Icon name="search" size={28} /><h2>No matches</h2>
                  <button className="primary-button" onClick={clearFilters}>Show all entities</button>
                </div>
              ) : view === 'graph' ? (
                <>
                  <SceneBoundary onFail={unavailable}>
                    <Suspense fallback={<div className="scene-loading" role="status"><span className="loading-ring" />Loading graph…</div>}>
                      <Galaxy entities={graph.entities} layoutEntities={snapshot.entities} layoutClaims={snapshot.claims} claims={graph.claims} focusId={graph.focused ? selectedId : null} directIds={graph.directIds}
                        selectedId={selectedId} selectedClaimId={activeClaim?.id ?? null} onSelect={focusEntity}
                        onSelectClaim={selectClaim} reducedMotion={reducedMotion} resetKey={resetKey} zoomStep={zoomStep}
                        onUnavailable={unavailable} citationLinks={graph.citationLinks} onCaptureReady={receiveCapture} />
                    </Suspense>
                  </SceneBoundary>
                </>
              ) : (
                <div className="list-content">
                  {webglFailed && <p className="fallback-notice" role="status">3D unavailable · List view</p>}
                  <ul className="entity-list">
                    {matches.map((entity) => (
                      <li key={entity.id}>
                        <button className="entity-row" data-entity-id={entity.id} aria-pressed={selectedId === entity.id} onClick={() => selectEntity(entity.id)}>
                          <span className={`entity-symbol ${entity.type}`} role="img" aria-label={TYPE_LABELS[entity.type]}><Icon name={entity.type} size={20} /></span>
                          <span className="entity-row-text"><strong>{entity.label}</strong></span>
                          <span className="row-type" aria-hidden="true">{TYPE_LABELS[entity.type]}</span><Icon name="arrow" size={15} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {view === 'graph' && matches.length > 0 && <footer className="graph-legend" aria-label="Graph legend">
              <div className="entity-legend">
                {(['gene', 'protein', 'pathway', 'disease', 'paper'] as const).map((type) => <span key={type}><EntityShapeMark type={type} />{TYPE_LABELS[type]}</span>)}
              </div>
              <div className="edge-legend"><span><i />Relationship</span>{graph.citationLinks.length > 0 && <span><i className="citation-line" />Citation</span>}</div>
              <div className="camera-controls" aria-label="Graph controls">
                <button className="icon-button" aria-label="Zoom in" title="Zoom in" onClick={() => setZoomStep((step) => step + 1)}><Icon name="plus" /></button>
                <button className="icon-button" aria-label="Zoom out" title="Zoom out" onClick={() => setZoomStep((step) => step - 1)}><Icon name="minus" /></button>
                <button className="icon-button" aria-label="Reset view" title="Reset view" onClick={() => setResetKey((key) => key + 1)}><Icon name="reset" size={17} /></button>
              </div>
            </footer>}
          </section>

          <div className="gene-shortcuts" role="group" aria-label="Choose a gene">
            {snapshot.entities.filter(({ type }) => type === 'gene').map((entity) => (
              <button key={entity.id} aria-pressed={selectedId === entity.id} onClick={() => { clearFilters(); selectEntity(entity.id); }}>{entity.label}</button>
            ))}
          </div>
          <div className="mobile-selection">
            <span><strong>{selected.label}</strong></span>
            <button className="primary-button" onClick={openEvidence}>View evidence<Icon name="arrow" size={14} /></button>
          </div>
        </main>

        <Inspector key={collectionId} snapshot={snapshot} selected={selected} selectedClaimId={selectedClaimId} onSelectClaim={selectClaim}
          visible={view === 'graph' ? graph.ids.has(selectedId) : matches.some(({ id }) => id === selectedId)}
          onShowSelected={clearFilters} onBack={backToGraph} panelRef={inspectorRef} onCompare={comparisonPartner ? openComparison : undefined} onFollow={followConnection}
          onCompareAcrossMaps={selected.id === mapComparison.geneId && mapComparison.cohorts.some(({ collection }) => collection === collectionId)
            ? () => setMapComparisonOpen(true) : undefined}
          pinnedClaimIds={research.brief.pinned_claim_ids} onPin={togglePin} liveSourcesEnabled={DISEASE_COLLECTIONS[collectionId].liveSources}
          pathwayOrigin={pathwayOrigin?.name} onBackToPathway={openAnalysis} showFindingFirst={pathwayOrigin?.fromFinding === true}
          experimentObservation={experiment && observation ? { comparison: experiment.comparison, context: experiment.context, isSynthetic: experiment.table.isSynthetic, row: observation, thresholds: experiment.thresholds,
            selected: experiment.selected.some(({ gene }) => gene === observation.gene) } : null} />
      </div>

      <dialog className="data-dialog" ref={aboutRef} aria-labelledby="data-title">
        <button className="icon-button dialog-close" aria-label="Close data information" onClick={() => aboutRef.current?.close()}><Icon name="close" /></button>
        <h2 id="data-title">About this dataset</h2>
        <p>{snapshot.scope.inclusion_criteria}</p>
        <ul>{snapshot.scope.limitations.map((item) => <li key={item}>{item}</li>)}</ul>
        <dl className="context-list"><div><dt>Dataset</dt><dd>{snapshot.dataset_version}</dd></div><div><dt>Source lookup</dt><dd>{snapshot.created_at.slice(0, 10)}</dd></div></dl>
      </dialog>
      <ShareDialog open={shareOpen} onClose={() => setShareOpen(false)} snapshot={snapshot}
        selected={selected} claim={activeClaim} captureGraph={captureGraph} shareUrl={shareUrl} />
      <EvidenceComparison snapshot={snapshot} claimIds={comparisonIds} onChange={changeComparison} onClose={() => setComparisonIds(null)} onIncludeInBrief={includeComparison} />
      <MapComparisonDialog comparison={mapComparison} open={mapComparisonOpen} onClose={() => setMapComparisonOpen(false)} onViewFinding={viewMapFinding} />
      <ResearchBrief snapshot={snapshot} brief={research.brief} open={briefOpen} onClose={closeBrief}
        status={research.status} error={research.error} selectedClaimId={activeClaim?.id ?? null} onChange={research.change} onSave={research.saveThisVersion}
        onViewFinding={viewBriefFinding} onCompare={(pair) => { setBriefOpen(false); setComparisonIds(pair); }} />
    </div>
  );
}
