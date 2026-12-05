import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { loadDataset } from './dataset.ts';
import { parseExperiment } from './experiment.ts';
import { buildExperimentQuestions, formatProbability, runExperimentAnalysis, validatePathwayReference } from './experiment-analysis.ts';
import { createExampleExperiment, EXAMPLE_COMPARISON } from './experiment-example.ts';
import { describeExperimentContext, MAX_CONTEXT_LENGTH, normalizeExperimentContext } from './experiment-context.ts';
import type { ExperimentContext } from './experiment-context.ts';
import { analyzeThresholdSensitivity, groupOverlappingPathways } from './experiment-robustness.ts';
import { buildPathwayEvidence, coverageLabel } from './pathway-evidence.ts';
import { validateGeneIdentityReference } from './gene-identifiers.ts';
import { buildApoeExplanationComparison } from './experiment-explanations.ts';
import { buildPathwayResultsCsv } from './pathway-results-csv.ts';

const snapshot = loadDataset(JSON.parse(await readFile(new URL('../../../../data/alzheimers/dataset.json', import.meta.url), 'utf8')));
const referenceBytes = await readFile(new URL('../../../../data/reference/reactome-pathways.json', import.meta.url));
const reference = validatePathwayReference(JSON.parse(referenceBytes.toString('utf8')));
// This is an explicitly synthetic workflow fixture, never a public experimental finding.
const table = () => parseExperiment('gene,log2FoldChange,padj\nAPOE,2,.01\nTREM2,-1.5,.02\nABCA1,.1,.7\nSYNTHETICUNMAPPED,.1,.8\nSYNTHETICINCOMPLETE,NA,NA\n', 'synthetic-workflow.csv');
const options = () => ({ comparison: 'Synthetic numerator / denominator', allTestedGenes: true, thresholds: { adjustedPMax: 0.05, minAbsLog2FoldChange: 1 } });

test('pathway CSV exports the complete ranked family and applied example provenance', () => {
  const analysis = runExperimentAnalysis(createExampleExperiment(), { ...options(), comparison: EXAMPLE_COMPARISON }, reference);
  const before = JSON.stringify(analysis.pathways);
  const [header, ...rows] = buildPathwayResultsCsv(analysis).trimEnd().split('\r\n');
  const first = analysis.pathways[0];
  assert.equal(rows.length, 748);
  assert.ok(header.startsWith('rank,pathway_id,pathway_name,pathway_fdr,pathway_p_value,selected_hits,eligible_members,'));
  assert.ok(rows[0].startsWith(`1,"R-HSA-174824","Plasma lipoprotein assembly, remodeling, and clearance",${first.adjustedPValue},${first.pValue},10,13,`));
  assert.ok(rows[0].endsWith(`,120,12,119,748,0.05,1,"synthetic_example","${EXAMPLE_COMPARISON}","${reference.reference_id}","${reference.source.commit}","${reference.source.sha256}"`));
  assert.ok(rows.at(-1)!.includes(',1,1,0,'), 'Zero-hit pathways belong to the tested family.');
  assert.equal(buildPathwayResultsCsv({ ...analysis, pathways: [] }), `${header}\r\n`);
  assert.equal(JSON.stringify(analysis.pathways), before);
});

test('pathway CSV preserves underflowed probabilities and escapes spreadsheet-style labels', () => {
  const genes = Array.from({ length: 2_000 }, (_, index) => `SYNTHETIC${index}`);
  const rows = genes.map((gene, index) => `${gene},2,${index < 1_000 ? 0.01 : 0.9}`);
  const input = parseExperiment(['gene,log2FoldChange,padj', ...rows].join('\n'), 'synthetic-csv-fixture.csv');
  const fixture = {
    ...reference,
    reference_id: 'reactome-human-synthetic-csv-fixture',
    pathways: [{ id: 'R-HSA-9900001', name: 'Synthetic "quoted", pathway Δ', url: 'https://reactome.org/content/detail/R-HSA-9900001', genes: genes.slice(0, 1_000) }],
  };
  const analysis = runExperimentAnalysis(input, { ...options(), comparison: '+QA "dose", Δ / control' }, fixture);
  const first = analysis.pathways[0];
  assert.equal(first.adjustedPValue, 0);
  assert.ok(Number.isFinite(first.logAdjustedPValue));
  const csv = buildPathwayResultsCsv(analysis);
  const [rawP, fdr] = [formatProbability(0, first.logPValue), formatProbability(0, first.logAdjustedPValue)];
  assert.match(fdr, /^\d+\.\d+e-\d+$/u);
  assert.ok(csv.includes(`"Synthetic ""quoted"", pathway Δ","${fdr}","${rawP}",1000,1000,${first.logAdjustedPValue},${first.logPValue}`));
  assert.ok(csv.includes('"uploaded_results","\'+QA ""dose"", Δ / control"'));
});

test('human RNA evidence never crosses orthology to borrow mouse perturbation papers or measurements', () => {
  const input = parseExperiment('gene,log2FoldChange,padj\nAPOE,2,.01\nABCA1,-2,.01\n', 'synthetic-human-species-boundary.csv');
  const analysis = runExperimentAnalysis(input, options(), reference);
  const before = JSON.stringify(analysis);
  const mousePaperIds = ['source-wahrle-2004', 'source-hirsch-reinshagen-2005'];
  assert.equal(snapshot.claims.filter(({ predicate }) => predicate === 'ortholog_of').length, 2);
  for (const pathway of analysis.pathways) {
    const report = buildPathwayEvidence(snapshot, analysis, pathway.id);
    assert.ok(report.genes.every(({ entityId }) => entityId === 'gene-apoe' || entityId === 'gene-abca1'));
    assert.ok(report.papers.every(({ source }) => !mousePaperIds.includes(source.id)));
    assert.ok(report.genes.every(({ paperIds }) => paperIds.every((id) => !mousePaperIds.includes(id))));
  }
  assert.equal(JSON.stringify(analysis), before);
});

test('pathway evidence uses selected members, counts one paper for shared findings, and preserves source-specific assays', () => {
  const input = parseExperiment('gene,log2FoldChange,padj\nMARCO,2,.01\nSCARA5,-3,.02\nAPOB,1.2,.03\nHBA1,2,.01\nAPOE,.1,.8\nTYROBP,2,.01\n', 'synthetic-evidence.csv');
  const result = runExperimentAnalysis(input, options(), reference);
  const before = JSON.stringify({ snapshot, result });
  const report = buildPathwayEvidence(snapshot, result, 'R-HSA-2173782');
  assert.deepEqual(report.genes.map(({ gene }) => gene), ['APOB', 'HBA1', 'MARCO', 'SCARA5']);
  assert.equal(report.genes.filter(({ paperIds }) => paperIds.length).length, 3);
  assert.equal(coverageLabel(report.genes.find(({ gene }) => gene === 'HBA1')!), 'Outside library');
  assert.equal(report.papers.length, 1);
  assert.equal(report.papers[0].source.id, 'source-cheng-2021');
  assert.equal(report.papers[0].source.reuse.permission_status, 'pending_review');
  assert.equal(report.papers[0].findings.length, 2);
  const marco = report.papers[0].findings.find(({ claim }) => claim.id === 'claim-cheng-marco-modified-apob-binding')!;
  assert.deepEqual(marco.genes, ['APOB', 'MARCO']);
  assert.equal(marco.evidence.length, 1);
  assert.ok(marco.claim.statement.includes('modified'));
  assert.ok(marco.evidence[0].locator.includes('Figure 7'));
  assert.ok(marco.claim.limitations.length);
  assert.equal(report.contextNotes.length, 0);
  assert.ok(!report.papers.some(({ source }) => source.id === 'source-atagi-2015'), 'Do not traverse to an unselected interaction neighbour.');
  assert.equal(JSON.stringify({ snapshot, result }), before);
});

test('database-only genes do not borrow papers through shared pathways or protein interactions', () => {
  const result = runExperimentAnalysis(parseExperiment('gene,log2FoldChange,padj\nNR1H2,2,.01\nAPOE,.1,.8\n', 'synthetic-database-only.csv'), options(), reference);
  const pathway = result.pathways.find(({ overlapGenes }) => overlapGenes.includes('NR1H2'))!;
  const report = buildPathwayEvidence(snapshot, result, pathway.id);
  assert.equal(report.genes.length, 1);
  assert.equal(coverageLabel(report.genes[0]), 'Database records only');
  assert.ok(report.genes[0].databaseClaimIds.includes('claim-nr1h2-encodes'));
  assert.equal(report.papers.length, 0);
  assert.equal(report.contextNotes.length, 0);
});

test('literature matching requires exact gene identity and an explicitly supported encoding relationship', () => {
  const result = runExperimentAnalysis(parseExperiment('gene,log2FoldChange,padj\nMARCO,2,.01\n', 'synthetic-identity.csv'), options(), reference);
  const changed = structuredClone(snapshot);
  const marco = changed.entities.find(({ id }) => id === 'gene-marco')!;
  marco.label = 'OTHER_SYMBOL'; marco.aliases.push('MARCO');
  let report = buildPathwayEvidence(changed, result, 'R-HSA-2173782');
  assert.equal(report.genes[0].entityId, null);
  assert.equal(report.papers.length, 0, 'An alias or protein label must not silently establish gene identity.');
  marco.label = 'MARCO';
  changed.evidence.find(({ claim_id }) => claim_id === 'claim-marco-encodes')!.relation = 'unclear';
  report = buildPathwayEvidence(changed, result, 'R-HSA-2173782');
  assert.equal(coverageLabel(report.genes[0]), 'Database records only');
  assert.equal(report.papers.length, 0, 'Do not bridge an unsupported encoding assertion.');
  changed.claims = changed.claims.filter(({ id }) => id !== 'claim-marco-encodes');
  report = buildPathwayEvidence(changed, result, 'R-HSA-2173782');
  assert.equal(coverageLabel(report.genes[0]), 'No linked findings');
});

test('curated comparison notes require both displayed findings and their cited evidence', () => {
  const result = runExperimentAnalysis(table(), options(), reference);
  const pathway = result.pathways.find(({ overlapGenes }) => overlapGenes.includes('APOE'))!;
  const report = buildPathwayEvidence(snapshot, result, pathway.id);
  assert.deepEqual(report.contextNotes.map(({ id }) => id), ['conflict-r47h-binding-context', 'context-apoe-cell-type-rna']);
  assert.equal(report.papers.filter(({ source }) => source.id === 'source-atagi-2015').length, 1);
  const bailey = report.papers.find(({ source }) => source.id === 'source-bailey-2015')!;
  assert.equal(bailey.source.publication_status.status, 'corrected');
  assert.ok(bailey.source.publication_status.notice_url);
  const changed = structuredClone(snapshot);
  changed.evidence = changed.evidence.filter(({ claim_id }) => claim_id !== 'claim-lessard-trem2-r47h-apoe3-binding');
  assert.deepEqual(buildPathwayEvidence(changed, result, pathway.id).contextNotes.map(({ id }) => id), ['context-apoe-cell-type-rna']);
  changed.evidence = changed.evidence.filter(({ claim_id }) => claim_id !== 'claim-apoe-rna-smith-2022');
  assert.equal(buildPathwayEvidence(changed, result, pathway.id).contextNotes.length, 0);
});

test('repeated evidence retains its relation without multiplying a paper or its finding', () => {
  const result = runExperimentAnalysis(parseExperiment('gene,log2FoldChange,padj\nMARCO,2,.01\nAPOB,2,.01\n', 'synthetic-repeat.csv'), options(), reference);
  const changed = structuredClone(snapshot);
  const item = structuredClone(changed.evidence.find(({ claim_id }) => claim_id === 'claim-cheng-marco-modified-apob-binding')!);
  item.id = 'synthetic-second-evidence'; item.relation = 'mixed';
  changed.evidence.push(item);
  changed.claims.find(({ id }) => id === item.claim_id)!.evidence_ids.push(item.id);
  const report = buildPathwayEvidence(changed, result, 'R-HSA-2173782');
  assert.equal(report.papers.length, 1);
  const finding = report.papers[0].findings.find(({ claim }) => claim.id === item.claim_id)!;
  assert.equal(finding.evidence.length, 2);
  assert.deepEqual(finding.evidence.map(({ relation }) => relation), ['supports', 'mixed']);
  assert.deepEqual(finding.genes, ['APOB', 'MARCO']);
});

test('applied cutoffs and an empty selection clear pathway literature instead of reusing stale coverage', () => {
  const input = parseExperiment('gene,log2FoldChange,padj\nMARCO,2,.01\nSCARA5,-3,.02\n', 'synthetic-cutoffs.csv');
  const base = runExperimentAnalysis(input, options(), reference);
  assert.equal(buildPathwayEvidence(snapshot, base, 'R-HSA-2173782').genes.length, 2);
  const strict = runExperimentAnalysis(input, { ...options(), thresholds: { adjustedPMax: 0.001, minAbsLog2FoldChange: 1 } }, reference);
  assert.equal(strict.backgroundGenes.length, 2);
  for (const id of ['R-HSA-2173782', 'NOT_A_PATHWAY']) {
    assert.deepEqual(buildPathwayEvidence(snapshot, strict, id), { genes: [], papers: [], contextNotes: [] });
  }
});

test('optional experiment context is bounded and copied without guessing design or accepting malformed values', () => {
  assert.deepEqual(normalizeExperimentContext(), { model: '', condition: '', design: 'unspecified', sampleType: 'unspecified' });
  assert.equal(describeExperimentContext(normalizeExperimentContext()), '');
  const input = { model: '  iPSC microglia  ', condition: '  Example treatment  ', design: 'perturbation' as const };
  const normalized = normalizeExperimentContext(input);
  assert.equal(normalized.model, 'iPSC microglia');
  input.model = 'changed';
  assert.equal(normalized.model, 'iPSC microglia');
  assert.equal(normalizeExperimentContext({ model: 'x'.repeat(MAX_CONTEXT_LENGTH) }).model.length, MAX_CONTEXT_LENGTH);
  for (const invalid of [null, [], { model: 1 }, { condition: '\u0000' }, { model: 'two\nlines' }, { model: 'x'.repeat(MAX_CONTEXT_LENGTH + 1) }, { design: 'clinical' }, { design: null }, { design: 'toString' }, { sampleType: 'brain' }, { sampleType: null }, { sampleType: 'toString' }]) {
    assert.throws(() => normalizeExperimentContext(invalid as unknown as Partial<ExperimentContext>));
  }
});

test('changing only experiment context preserves measurements, the full tested family, sensitivity and overlap groups', () => {
  const input = table();
  const before = JSON.stringify(snapshot);
  const plain = runExperimentAnalysis(input, options(), reference);
  const context: ExperimentContext = { model: 'Postmortem cortex', condition: 'AD vs control', design: 'observational', sampleType: 'bulk_brain_tissue' };
  const contextual = runExperimentAnalysis(input, { ...options(), context }, reference);
  assert.deepEqual(contextual.rows, plain.rows);
  assert.deepEqual(contextual.backgroundGenes, plain.backgroundGenes);
  assert.deepEqual(contextual.selected, plain.selected);
  assert.deepEqual(contextual.pathways, plain.pathways);
  const robustness = (analysis: typeof plain) => ({ rows: analysis.rows, backgroundGenes: analysis.backgroundGenes,
    pathways: analysis.reference.pathways, thresholds: analysis.thresholds, baseline: analysis.pathways });
  assert.deepEqual(analyzeThresholdSensitivity(robustness(contextual)), analyzeThresholdSensitivity(robustness(plain)));
  assert.deepEqual(groupOverlappingPathways(robustness(contextual)), groupOverlappingPathways(robustness(plain)));
  context.model = 'Edited later';
  assert.equal(contextual.context.model, 'Postmortem cortex');
  assert.equal(JSON.stringify(snapshot), before);
});

test('explicit study design scopes follow-up tests while preserving source identity and RNA-to-protein limitations', () => {
  const input = table();
  const baseline = runExperimentAnalysis(input, { ...options(), comparison: 'AD vs control' }, reference);
  const pathway = baseline.pathways.find(({ overlapGenes }) => overlapGenes.includes('APOE'))!;
  const generic = buildExperimentQuestions(snapshot, baseline, pathway.id);
  assert.equal(baseline.context.design, 'unspecified');
  assert.ok(generic[0].assumptions.some((value) => value.includes('Study design is unspecified')));
  assert.ok(!generic[0].premise.includes('Researcher-supplied context'));
  for (const design of ['perturbation', 'observational'] as const) {
    const context = { model: 'Human microglia', condition: 'Example comparison', design };
    const result = runExperimentAnalysis(input, { ...options(), context }, reference);
    const questions = buildExperimentQuestions(snapshot, result, pathway.id);
    assert.ok(questions.every(({ question, premise }) => question.includes(context.model) && question.includes(context.condition) && premise.includes('Researcher-supplied context')));
    assert.deepEqual(questions.map(({ sources }) => sources), generic.map(({ sources }) => sources));
    assert.deepEqual(questions.map(({ claimIds }) => claimIds), generic.map(({ claimIds }) => claimIds));
    assert.ok(questions[1].assumptions.some((value) => value.includes('do not establish that this experiment involves R47H')));
    if (design === 'observational') {
      assert.ok(questions[0].question.includes('persist within comparable samples'));
      assert.ok(questions[0].suggestedTest.includes('potential confounders before adjustment'));
      assert.ok(questions[0].suggestedTest.includes('separate controlled perturbation'));
    } else {
      assert.ok(questions[0].suggestedTest.includes('their combination and matched controls'));
    }
  }
});

test('context does not invent missing model details, select new sources or override synthetic provenance', () => {
  const example = createExampleExperiment();
  const result = runExperimentAnalysis(example, { ...options(), context: { condition: '<b>R47H AD</b>' } }, reference);
  const pathway = result.pathways.find(({ overlapGenes }) => overlapGenes.includes('APOE'))!;
  const questions = buildExperimentQuestions(snapshot, result, pathway.id);
  assert.equal(result.table.isSynthetic, true);
  assert.equal(result.context.model, '');
  assert.equal(result.context.design, 'unspecified');
  assert.ok(questions[0].assumptions.some((value) => value.includes('Specify the tissue or cell model')));
  assert.ok(questions[1].assumptions.some((value) => value.includes('do not establish that this experiment involves R47H')));
  assert.ok(!questions[0].question.includes('microglia'));
  assert.ok(questions[0].question.includes('<b>R47H AD</b>'));
});

test('the demonstration preserves synthetic provenance through cutoff changes without marking uploads or changing evidence', () => {
  const before = JSON.stringify(snapshot);
  const example = createExampleExperiment();
  const result = runExperimentAnalysis(example, { ...options(), comparison: EXAMPLE_COMPARISON }, reference);
  assert.equal(result.table.isSynthetic, true);
  assert.equal(result.backgroundGenes.length, 120);
  assert.equal(result.selected.length, 12);
  assert.ok(result.selected.some(({ log2FoldChange }) => log2FoldChange! > 0));
  assert.ok(result.selected.some(({ log2FoldChange }) => log2FoldChange! < 0));
  assert.ok(result.pathways.some(({ adjustedPValue }) => adjustedPValue <= 0.05));
  const reapplied = runExperimentAnalysis(example, { ...options(), comparison: 'An edited example label',
    thresholds: { adjustedPMax: 0.025, minAbsLog2FoldChange: 1.5 } }, reference);
  assert.equal(reapplied.table.isSynthetic, true);
  assert.equal(reapplied.backgroundGenes.length, 120);
  assert.ok(reapplied.selected.length < result.selected.length);
  assert.equal(parseExperiment('gene,log2FoldChange,padj,data_kind\nAPOE,2,.01,synthetic', example.filename).isSynthetic, undefined);
  assert.equal(JSON.stringify(snapshot), before);
});

test('the analysis reference has pinned provenance and keeps original descriptive members outside the curated graph', () => {
  assert.equal(reference.pathways.length, 2751);
  assert.equal(createHash('sha256').update(referenceBytes).digest('hex'), 'f19f3f37b142e1f0d0a6ef84118f1ae586334b04545897627c6d9236c7a739c6');
  assert.equal(reference.source.sha256, 'f5d9af14b2f8d373201372b2e63e3c7b2c5b535d30af1459fddfdba22015cd7d');
  assert.equal(reference.upstream_release, null);
  assert.equal(reference.source.license, 'CC0-1.0');
  assert.ok(reference.pathways.some(({ genes }) => genes.includes('CSF2 gene')));
  assert.equal(snapshot.entities.length, 48);
  assert.throws(() => validatePathwayReference({ ...reference, source: { ...reference.source, sha256: 'unverified' } }));
  assert.throws(() => validatePathwayReference({ ...reference, pathways: [reference.pathways[0], reference.pathways[0]] }));
});

test('analysis declares an eligible tested universe, keeps unannotated eligible genes and reports retained incomplete rows', () => {
  const input = table();
  const before = JSON.stringify(input);
  const graphBefore = JSON.stringify(snapshot);
  const result = runExperimentAnalysis(input, options(), reference);
  assert.equal(result.table.rows.length, 5);
  assert.equal(result.table.missingStatisticsCount, 1);
  assert.equal(result.backgroundGenes.length, 4);
  assert.ok(result.backgroundGenes.includes('SYNTHETICUNMAPPED'));
  assert.ok(!result.backgroundGenes.includes('SYNTHETICINCOMPLETE'));
  assert.deepEqual(result.selected.map(({ gene }) => gene), ['APOE', 'TREM2']);
  assert.equal(result.mappedGenesCount, 3);
  assert.ok(result.pathways.length > 2);
  assert.ok(result.pathways.every(({ backgroundSize, selectedSize }) => backgroundSize === 4 && selectedSize === 2));
  assert.ok(result.pathways.some(({ overlapSize, pValue, adjustedPValue }) => overlapSize === 0 && pValue === 1 && adjustedPValue === 1));
  assert.equal(JSON.stringify(input), before);
  assert.equal(JSON.stringify(snapshot), graphBefore);
  assert.throws(() => runExperimentAnalysis(input, { ...options(), allTestedGenes: false }, reference), /full tested/);
  assert.throws(() => runExperimentAnalysis(input, { ...options(), comparison: ' ' }, reference), /comparison/);
  assert.throws(() => runExperimentAnalysis(input, { ...options(), thresholds: { adjustedPMax: 2, minAbsLog2FoldChange: 1 } }, reference), /adjusted p-value/);
  assert.throws(() => runExperimentAnalysis(parseExperiment('gene,log2FoldChange,padj\nAPOE,NA,NA\n', 'synthetic-incomplete.csv'), options(), reference), /No genes have both/);
});

test('NCBI analysis retains unresolved genes in N and selection, corrects zero-hit pathways and carries original IDs into explanations', async () => {
  const template = JSON.parse(await readFile(new URL('../../../../data/reference/hgnc-ensembl.json', import.meta.url), 'utf8'));
  const identities = validateGeneIdentityReference({ ...template, reference_id: 'hgnc-ncbi-gene-6bb2951c5620', columns: ['hgnc_id', 'symbol', 'ncbi_gene_id'], genes: [
    ['HGNC:613', 'APOE', '348'], ['HGNC:29', 'ABCA1', '19'], ['HGNC:20', 'SYNTHETICINCOMPLETE', '20'],
    ['HGNC:1', 'SYNTHETICFIRST', '999'], ['HGNC:2', 'SYNTHETICSECOND', '999'],
  ] });
  const input = parseExperiment('gene,log2FC,padj\n348,2.2201675785994,4.3996355993083e-17\n999,-2,.01\n998,1.2,.02\n19,0,.8\n997,0,.8\n996,0,.8\n995,0,.8\n994,0,.8\n993,0,.8\n992,0,.8\n20,NA,NA', 'synthetic-ncbi-background.csv');
  const before = JSON.stringify(input);
  const pathwayReference = validatePathwayReference({ ...reference, pathways: [
    { id: 'R-HSA-1', name: 'Synthetic APOE pathway', url: 'https://reactome.org/content/detail/R-HSA-1', genes: ['APOE'] },
    { id: 'R-HSA-2', name: 'Synthetic zero-hit pathway', url: 'https://reactome.org/content/detail/R-HSA-2', genes: ['ABCA1'] },
    { id: 'R-HSA-3', name: 'Synthetic ineligible pathway', url: 'https://reactome.org/content/detail/R-HSA-3', genes: ['SYNTHETICINCOMPLETE'] },
  ] });
  assert.throws(() => runExperimentAnalysis(input, { ...options(), ncbiGeneIdsConfirmed: true }, pathwayReference, identities), /Review unresolved/);
  const result = runExperimentAnalysis(input, { ...options(), allowUnresolvedIds: true, ncbiGeneIdsConfirmed: true,
    context: { design: 'observational', sampleType: 'bulk_brain_tissue' } }, pathwayReference, identities);
  assert.equal(result.rows.length, 11);
  assert.equal(result.table.missingStatisticsCount, 1);
  assert.equal(result.backgroundGenes.length, 10);
  assert.equal(result.mappedGenesCount, 2);
  assert.deepEqual(result.unannotatedGenes, ['999', '998', '997', '996', '995', '994', '993', '992']);
  assert.deepEqual(result.selected.map(({ gene }) => gene), ['APOE', '999', '998']);
  assert.deepEqual(result.rows.map(({ sourceId }) => sourceId), input.rows.map(({ gene }) => gene));
  assert.deepEqual(result.rows.map(({ log2FoldChange, padj }) => ({ log2FoldChange, padj })), input.rows.map(({ log2FoldChange, padj }) => ({ log2FoldChange, padj })));
  assert.ok(result.backgroundGenes.includes('997'));
  assert.ok(!result.backgroundGenes.includes('SYNTHETICFIRST'));
  assert.ok(!result.backgroundGenes.includes('SYNTHETICSECOND'));
  assert.ok(!result.backgroundGenes.includes('SYNTHETICINCOMPLETE'));
  assert.equal(result.pathways.length, 2);
  const hit = result.pathways.find(({ id }) => id === 'R-HSA-1')!;
  assert.deepEqual([hit.backgroundSize, hit.selectedSize, hit.pathwayMeasuredSize, hit.overlapSize], [10, 3, 1, 1]);
  assert.ok(Math.abs(hit.pValue - 0.3) < 1e-12);
  assert.ok(Math.abs(hit.adjustedPValue - 0.6) < 1e-12);
  const zero = result.pathways.find(({ id }) => id === 'R-HSA-2')!;
  assert.deepEqual([zero.overlapSize, zero.pValue, zero.adjustedPValue], [0, 1, 1]);
  const explanation = buildApoeExplanationComparison(result, hit.id)!;
  assert.deepEqual(explanation.observation, { gene: 'APOE', sourceId: '348', log2FoldChange: 2.2201675785994, padj: 4.3996355993083e-17 });
  assert.equal(explanation.isSynthetic, false);
  assert.equal(JSON.stringify(input), before);
});

test('unresolved NCBI IDs cannot annotate literal Reactome viral labels while retaining the full N and n', async () => {
  const identities = validateGeneIdentityReference(JSON.parse(await readFile(new URL('../../../../data/reference/hgnc-ncbi-gene.json', import.meta.url), 'utf8')));
  const input = parseExperiment('entrez_id,log2FC,padj\n348,2,.01\n6,-2,.02\n8,0,.8\n999999999999,NA,NA', 'synthetic-ncbi-label-collision.csv');
  const before = JSON.stringify(input);
  const result = runExperimentAnalysis(input, { ...options(), ncbiGeneIdsConfirmed: true, allowUnresolvedIds: true }, reference, identities);
  assert.deepEqual(result.backgroundGenes, ['APOE', '6', '8']);
  assert.deepEqual(result.selected.map(({ gene }) => gene), ['APOE', '6']);
  assert.deepEqual(result.unannotatedGenes, ['6', '8']);
  assert.equal(result.mappedGenesCount, 1);
  assert.equal(result.rows.length, 4);
  assert.equal(result.rows[0].sourceId, '348');
  assert.deepEqual(result.rows.slice(1), input.rows.slice(1).map((row) => ({ ...row, sourceId: row.gene })));
  assert.deepEqual(result.pathways.map(({ id }) => id).sort(), reference.pathways.filter(({ genes }) => genes.includes('APOE')).map(({ id }) => id).sort());
  for (const pathway of result.pathways) {
    assert.deepEqual([pathway.backgroundSize, pathway.selectedSize, pathway.pathwayMeasuredSize, pathway.overlapSize], [3, 2, 1, 1]);
    assert.deepEqual(pathway.overlapGenes, ['APOE']);
    assert.ok(Math.abs(pathway.pValue - 2 / 3) < 1e-12);
  }
  assert.ok(!result.pathways.some(({ id }) => id === 'R-HSA-9727281'));
  assert.equal(JSON.stringify(input), before);
});

test('unmapped or empty selected sets produce honest results without changing background or inventing an opportunity', () => {
  const input = parseExperiment('gene,log2FoldChange,padj\nSYNTHETICUNMAPPED,2,.01\n', 'synthetic-unmapped.csv');
  const result = runExperimentAnalysis(input, options(), reference);
  assert.equal(result.mappedGenesCount, 0);
  assert.deepEqual(result.pathways, []);
  assert.deepEqual(buildExperimentQuestions(snapshot, result, 'R-HSA-123'), []);
  const noneSelected = runExperimentAnalysis(table(), { ...options(), thresholds: { adjustedPMax: 0, minAbsLog2FoldChange: 1 } }, reference);
  assert.equal(noneSelected.selected.length, 0);
  assert.ok(noneSelected.pathways.every(({ adjustedPValue }) => adjustedPValue === 1));
  assert.deepEqual(buildExperimentQuestions(snapshot, noneSelected, noneSelected.pathways[0].id), []);
});

test('follow-up questions cite input and membership, preserve assay limitations and never promote RNA results into curated claims', () => {
  const before = JSON.stringify(snapshot);
  const result = runExperimentAnalysis(table(), options(), reference);
  const pathway = result.pathways.find(({ overlapGenes }) => overlapGenes.includes('APOE'))!;
  const questions = buildExperimentQuestions(snapshot, result, pathway.id);
  assert.equal(questions.length, 2);
  assert.ok(questions[0].sources.some(({ url }) => url === pathway.url));
  assert.ok(questions[0].premise.includes(result.comparison));
  assert.ok(questions[0].assumptions.some((value) => value.includes('do not establish pathway activation')));
  const binding = questions.find(({ id }) => id === 'transcripts-to-apoe-trem2-binding')!;
  assert.deepEqual(binding.claimIds, snapshot.conflicts[0].claim_ids);
  assert.ok(binding.sources.some(({ url }) => url === 'https://pubmed.ncbi.nlm.nih.gov/26374899/'));
  assert.ok(binding.sources.some(({ url }) => url === 'https://link.springer.com/article/10.15252/emmm.201809027'));
  assert.ok(binding.assumptions.some((value) => value.includes('do not establish that this experiment involves R47H')));
  assert.ok(binding.premise.includes('no statistically significant APOE3 affinity difference'));
  assert.equal(JSON.stringify(snapshot), before);
  assert.equal(snapshot.hypotheses.length, 0);
  const noTrem2 = parseExperiment('gene,log2FoldChange,padj\nAPOE,2,.01\nTREM2,0,.7\n', 'synthetic-without-pair.csv');
  const other = runExperimentAnalysis(noTrem2, options(), reference);
  assert.equal(buildExperimentQuestions(snapshot, other, pathway.id).length, 1);
});

test('probability formatting preserves extreme calculated tails and distinguishes a reported zero from inferred precision', () => {
  assert.equal(formatProbability(0, -1000), '5.08e-435');
  assert.equal(formatProbability(0), '0 (reported)');
  assert.equal(formatProbability(0.00002), '2.00e-5');
  assert.equal(formatProbability(1), '1');
  assert.equal(formatProbability(NaN), 'Not recorded');
});
