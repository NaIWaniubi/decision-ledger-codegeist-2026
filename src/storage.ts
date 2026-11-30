/** Forge storage wrapper for the decision graph. */
import storage from '@forge/kvs';
import { DecisionGraph, IssueEvidence, Decision, extractClaims, detectContradictions } from './graph';

const GRAPH_KEY = 'decision-graph-v1';

export async function loadGraph(): Promise<DecisionGraph> {
  const existing = await storage.get(GRAPH_KEY);
  if (existing) return existing as DecisionGraph;
  return {
    decisions: [],
    issues: [],
    contradictions: [],
    updatedAt: new Date(0).toISOString(),
  };
}

export async function saveGraph(graph: DecisionGraph): Promise<void> {
  graph.contradictions = detectContradictions(
    graph.decisions.flatMap((d) => d.claims),
  );
  graph.updatedAt = new Date().toISOString();
  await storage.set(GRAPH_KEY, graph);
}

export async function upsertDecision(
  input: Omit<Decision, 'claims' | 'id'> & { text: string },
): Promise<DecisionGraph> {
  const graph = await loadGraph();
  const claims = extractClaims(input.text, 'confluence', input.pageId, input.url);
  const decision: Decision = {
    id: `adr:${input.pageId}`,
    title: input.title,
    pageId: input.pageId,
    url: input.url,
    updatedAt: input.updatedAt,
    claims,
  };
  const index = graph.decisions.findIndex((d) => d.pageId === input.pageId);
  if (index >= 0) graph.decisions[index] = decision;
  else graph.decisions.push(decision);
  await saveGraph(graph);
  return graph;
}

export async function upsertIssue(issue: IssueEvidence): Promise<DecisionGraph> {
  const graph = await loadGraph();
  const claims = extractClaims(
    `${issue.summary}\n${issue.description}`,
    'jira',
    issue.key,
  );
  const claimedValues = new Set(claims.map((claim) => claim.value.toLowerCase()));
  for (const technology of issue.technologies) {
    if (claimedValues.has(technology.toLowerCase())) continue;
    claims.push({
      id: `jira:${issue.key}:${claims.length}`,
      subject: 'technology',
      predicate: 'use',
      value: technology,
      kind: 'require',
      source: 'jira',
      sourceId: issue.key,
      excerpt: issue.summary,
      confidence: 0.68,
    });
    claimedValues.add(technology.toLowerCase());
  }
  const index = graph.issues.findIndex((i) => i.key === issue.key);
  if (index >= 0) graph.issues[index] = issue;
  else graph.issues.push(issue);

  // Jira claims participate in contradiction detection too. Store them as a
  // synthetic decision so the graph has one uniform shape.
  const decision: Decision = {
    id: `issue:${issue.key}`,
    title: issue.summary,
    pageId: issue.key,
    url: '',
    updatedAt: issue.updatedAt,
    claims,
  };
  const dIndex = graph.decisions.findIndex((d) => d.pageId === issue.key);
  if (dIndex >= 0) graph.decisions[dIndex] = decision;
  else graph.decisions.push(decision);

  await saveGraph(graph);
  return graph;
}
