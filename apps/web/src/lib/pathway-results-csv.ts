import { formatProbability } from './experiment-analysis.ts';
import type { ExperimentAnalysis } from './experiment-analysis.ts';

const columns = [
  'rank', 'pathway_id', 'pathway_name', 'pathway_fdr', 'pathway_p_value', 'selected_hits', 'eligible_members',
  'ln_pathway_fdr', 'ln_pathway_p_value', 'pathway_url',
  'eligible_tested_genes', 'selected_genes', 'reference_mapped_genes', 'tested_pathways',
  'gene_fdr_cutoff', 'min_abs_log2_fold_change', 'data_kind', 'comparison',
  'reference_id', 'reference_source_commit', 'reference_source_sha256',
].join(',');

function csvCell(value: string | number): string {
  if (typeof value === 'number') return String(value);
  // Quote CSV delimiters and keep user-supplied labels as text in spreadsheets.
  const text = /^(?:[\t\r\n]|\s*[=+\-@＝＋－＠])/u.test(value) ? `'${value}` : value;
  return `"${text.replaceAll('"', '""')}"`;
}

function probability(value: number, logValue: number): string | number {
  return value === 0 ? formatProbability(value, logValue) : value;
}

/** One row per tested pathway in analysis order, including zero-overlap pathways. */
export function buildPathwayResultsCsv(analysis: ExperimentAnalysis): string {
  const { reference, thresholds, pathways } = analysis;
  const provenance = [
    analysis.backgroundGenes.length, analysis.selected.length, analysis.mappedGenesCount, pathways.length,
    thresholds.adjustedPMax, thresholds.minAbsLog2FoldChange,
    analysis.table.isSynthetic ? 'synthetic_example' : 'uploaded_results', analysis.comparison,
    reference.reference_id, reference.source.commit, reference.source.sha256,
  ].map(csvCell).join(',');

  const rows = pathways.map((pathway, index) => {
    const cells = [
      index + 1, pathway.id, pathway.name,
      probability(pathway.adjustedPValue, pathway.logAdjustedPValue), probability(pathway.pValue, pathway.logPValue),
      pathway.overlapSize, pathway.pathwayMeasuredSize, pathway.logAdjustedPValue, pathway.logPValue, pathway.url,
    ];
    return `${cells.map(csvCell).join(',')},${provenance}`;
  });
  return [columns, ...rows, ''].join('\r\n');
}
