/**
 * Decision graph — pure TypeScript, no Forge APIs.
 *
 * This module is deliberately independent of `@forge/api` so the contradiction
 * engine can be unit-tested without an Atlassian tenant. The rest of the app
 * indexes text into this model; all judgement lives here.
 */

export type ClaimKind = 'require' | 'prohibit' | 'value';

export interface Claim {
  id: string;
  subject: string;
  predicate: string;
  value: string;
  kind: ClaimKind;
  source: 'confluence' | 'jira';
  sourceId: string;
  sourceUrl?: string;
  excerpt: string;
  confidence: number;
}

export interface Decision {
  id: string;
  title: string;
  pageId: string;
  url: string;
  claims: Claim[];
  updatedAt: string;
}

export interface IssueEvidence {
  key: string;
  summary: string;
  description: string;
  technologies: string[];
  updatedAt: string;
}

export interface Contradiction {
  id: string;
  kind: 'prohibit-require' | 'value-conflict';
  claimA: Claim;
  claimB: Claim;
  explanation: string;
  severity: 'high' | 'medium';
}

export interface DecisionGraph {
  decisions: Decision[];
  issues: IssueEvidence[];
  contradictions: Contradiction[];
  updatedAt: string;
}

const TOKEN = '[A-Za-z0-9@/_.+-]+';

/** Lowercase and strip punctuation so `PostgreSQL` and `postgres` compare. */
export function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9@/_.+-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function claimId(source: string, sourceId: string, index: number): string {
  return `${source}:${sourceId}:${index}`;
}

/**
 * Extract normative claims from an ADR or Jira issue.
 *
 * Three families cover the bulk of real architecture writing:
 *   - "must use X" / "do not use X"
 *   - "X timeout is 500ms"
 *   - "status is approved"
 *
 * The extractor is intentionally conservative. A missed claim is a false
 * negative; a fabricated one destroys trust in the whole graph.
 */
export function extractClaims(
  text: string,
  source: Claim['source'],
  sourceId: string,
  sourceUrl?: string,
): Claim[] {
  const claims: Claim[] = [];
  const seen = new Set<string>();

  /** Expand a regex match to the sentence that contains it. */
  const sentenceAt = (index: number): string => {
    const start = Math.max(
      text.lastIndexOf('.', index - 1),
      text.lastIndexOf('\n', index - 1),
    ) + 1;
    let end = text.indexOf('.', index);
    if (end < 0) end = text.length;
    else end += 1;
    return text.slice(start, end).trim();
  };

  const push = (
    kind: ClaimKind,
    subject: string,
    predicate: string,
    value: string,
    excerpt: string,
    confidence: number,
  ) => {
    const cleanValue = value.replace(/[.,;:]+$/, '');
    const key = `${kind}|${normalize(subject)}|${normalize(predicate)}|${normalize(cleanValue)}`;
    if (seen.has(key)) return;
    seen.add(key);
    claims.push({
      id: claimId(source, sourceId, claims.length),
      subject: subject.trim(),
      predicate: predicate.trim(),
      value: cleanValue.trim(),
      kind,
      source,
      sourceId,
      sourceUrl,
      excerpt: excerpt.trim().slice(0, 500),
      confidence,
    });
  };

  // "must use PostgreSQL", "shall adopt Redis", "should use Kafka"
  const requireRe = new RegExp(
    `\\b(?:must|shall|should)\\s+(?:use|adopt|run|store\\s+in|route\\s+through)\\s+(${TOKEN})`,
    'gi',
  );
  for (const match of text.matchAll(requireRe)) {
    push('require', 'technology', 'use', match[1], sentenceAt(match.index ?? 0), 0.92);
  }

  // "do not use MongoDB", "must not use jQuery", "avoid localStorage"
  const prohibitRe = new RegExp(
    `\\b(?:do\\s+not|don't|must\\s+not|avoid)\\s+(?:use|adopt|run|store\\s+in|route\\s+through)\\s+(${TOKEN})`,
    'gi',
  );
  for (const match of text.matchAll(prohibitRe)) {
    push('prohibit', 'technology', 'use', match[1], sentenceAt(match.index ?? 0), 0.92);
  }

  // "the request timeout is 500 ms", "cache TTL: 60s"
  const valueRe = new RegExp(
    `\\b(${TOKEN})\\s+(?:timeout|ttl|limit|retries|max(?:imum)?\\s+connections)\\s*(?:is|=|:)?\\s*(\\d+(?:\\.\\d+)?)\\s*(ms|s|seconds?|minutes?|mb|gb)?`,
    'gi',
  );
  for (const match of text.matchAll(valueRe)) {
    const unit = (match[3] ?? '').toLowerCase();
    push(
      'value',
      match[1],
      'setting',
      `${match[2]}${unit}`,
      sentenceAt(match.index ?? 0),
      0.78,
    );
  }

  // "status is approved", "state: deprecated"
  const statusRe = /\b(?:status|state)\s*(?:is|=|:)\s*([A-Za-z]+)/gi;
  for (const match of text.matchAll(statusRe)) {
    push('value', 'decision', 'status', match[1], sentenceAt(match.index ?? 0), 0.7);
  }

  return claims;
}

/** Extract technology mentions from free-form Jira text. */
export function extractTechnologies(text: string): string[] {
  const known = [
    'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Kafka', 'RabbitMQ',
    'React', 'Vue', 'Angular', 'Node.js', 'Deno', 'Bun',
    'AWS', 'GCP', 'Azure', 'Kubernetes', 'Docker',
    'REST', 'GraphQL', 'gRPC', 'WebSocket',
    'OAuth', 'JWT', 'SAML', 'OpenID',
    'jQuery', 'LocalStorage', 'IndexedDB',
  ];
  const found = new Map<string, string>();
  for (const tech of known) {
    const re = new RegExp(`\\b${tech.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (re.test(text)) found.set(normalize(tech), tech);
  }
  return [...found.values()];
}

/** Find contradictions across claims. */
export function detectContradictions(claims: Claim[]): Contradiction[] {
  const out: Contradiction[] = [];
  const prohibitions = claims.filter((c) => c.kind === 'prohibit');
  const requirements = claims.filter((c) => c.kind === 'require');
  const values = claims.filter((c) => c.kind === 'value');

  for (const p of prohibitions) {
    for (const r of requirements) {
      if (
        normalize(p.value) === normalize(r.value) &&
        normalize(p.predicate) === normalize(r.predicate)
      ) {
        out.push({
          id: `x:${p.id}:${r.id}`,
          kind: 'prohibit-require',
          claimA: p,
          claimB: r,
          explanation: `${r.sourceId} requires ${r.value}, but ${p.sourceId} forbids it.`,
          severity: 'high',
        });
      }
    }
  }

  for (let i = 0; i < values.length; i++) {
    for (let j = i + 1; j < values.length; j++) {
      const a = values[i];
      const b = values[j];
      if (
        normalize(a.subject) === normalize(b.subject) &&
        normalize(a.predicate) === normalize(b.predicate) &&
        normalize(a.value) !== normalize(b.value)
      ) {
        out.push({
          id: `x:${a.id}:${b.id}`,
          kind: 'value-conflict',
          claimA: a,
          claimB: b,
          explanation: `${a.sourceId} sets ${a.subject} ${a.predicate} to ${a.value}, while ${b.sourceId} sets it to ${b.value}.`,
          severity: 'medium',
        });
      }
    }
  }

  return out;
}

/** Full-text search over indexed decisions and claims. */
export function searchDecisions(graph: DecisionGraph, query: string): Decision[] {
  const q = normalize(query);
  if (!q) return graph.decisions;
  return graph.decisions.filter((decision) => {
    const haystack = normalize(
      [
        decision.title,
        decision.pageId,
        ...decision.claims.flatMap((c) => [c.subject, c.predicate, c.value, c.excerpt]),
      ].join(' '),
    );
    return haystack.includes(q);
  });
}

/** Contradictions relevant to one Jira issue. */
export function contradictionsForIssue(
  graph: DecisionGraph,
  issueKey: string,
): Contradiction[] {
  const issue = graph.issues.find((i) => i.key.toUpperCase() === issueKey.toUpperCase());
  if (!issue) return [];
  const techs = new Set(issue.technologies.map(normalize));
  return graph.contradictions.filter(
    (c) =>
      techs.has(normalize(c.claimA.value)) ||
      techs.has(normalize(c.claimB.value)) ||
      c.claimA.sourceId.toUpperCase() === issueKey.toUpperCase() ||
      c.claimB.sourceId.toUpperCase() === issueKey.toUpperCase(),
  );
}

/** Render the graph as Mermaid so a reviewer can see the evidence shape. */
export function toMermaid(graph: DecisionGraph): string {
  const lines = ['graph LR'];
  for (const decision of graph.decisions) {
    const safe = decision.title.replace(/"/g, "'");
    lines.push(`  D["${safe}"]`);
    for (const claim of decision.claims) {
      const id = claim.id.replace(/[^A-Za-z0-9_]/g, '_');
      lines.push(`  D --> ${id}["${claim.kind}: ${claim.value}"]`);
    }
  }
  for (const issue of graph.issues) {
    lines.push(`  I["${issue.key}: ${issue.summary.replace(/"/g, "'")}"]`);
  }
  for (const c of graph.contradictions) {
    lines.push(`  ${c.claimA.id.replace(/[^A-Za-z0-9_]/g, '_')} -.->|conflict| ${c.claimB.id.replace(/[^A-Za-z0-9_]/g, '_')}`);
  }
  return lines.join('\n');
}
