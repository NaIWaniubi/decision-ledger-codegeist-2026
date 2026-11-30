/** Rovo actions: the agent's only route to the decision graph. */
import { loadGraph } from './storage';
import { searchDecisions as searchDecisionGraph, contradictionsForIssue } from './graph';

interface ActionPayload {
  query?: string;
  issueKey?: string;
  decisionId?: string;
}

export async function searchDecisions(payload: ActionPayload): Promise<unknown> {
  const graph = await loadGraph();
  const results = searchDecisionGraph(graph, payload.query ?? '');
  return {
    count: results.length,
    decisions: results.map((d) => ({
      id: d.id,
      title: d.title,
      url: d.url,
      claims: d.claims,
    })),
  };
}

export async function findContradictions(payload: ActionPayload): Promise<unknown> {
  const graph = await loadGraph();
  const contradictions = payload.issueKey
    ? contradictionsForIssue(graph, payload.issueKey)
    : graph.contradictions;
  return { count: contradictions.length, contradictions };
}

export async function explainDecision(payload: ActionPayload): Promise<unknown> {
  const graph = await loadGraph();
  const decision = graph.decisions.find(
    (d) => d.id === payload.decisionId || d.pageId === payload.decisionId,
  );
  if (!decision) return { found: false, decisionId: payload.decisionId };
  const related = graph.issues.filter((issue) =>
    decision.claims.some((claim) =>
      issue.technologies.some(
        (tech) => tech.toLowerCase() === claim.value.toLowerCase(),
      ),
    ),
  );
  return { found: true, decision, relatedIssues: related };
}
