import {
  Claim,
  DecisionGraph,
  detectContradictions,
  extractClaims,
  extractTechnologies,
  normalize,
  searchDecisions,
  toMermaid,
} from '../src/graph';

function claim(partial: Partial<Claim> & Pick<Claim, 'id' | 'kind' | 'value'>): Claim {
  return {
    subject: 'technology',
    predicate: 'use',
    source: 'confluence',
    sourceId: 'ADR-1',
    excerpt: partial.value,
    confidence: 0.9,
    ...partial,
  };
}

describe('extractClaims', () => {
  it('extracts requirements, prohibitions and numeric settings', () => {
    const text = `
      We must use PostgreSQL for the ledger.
      Do not use MongoDB for financial records.
      The request timeout is 500 ms.
      Cache TTL: 60s.
      Status is approved.
    `;
    const claims = extractClaims(text, 'confluence', 'ADR-14', 'https://example.test/adr-14');
    expect(claims).toHaveLength(5);
    expect(claims.find((c) => c.kind === 'require')?.value).toBe('PostgreSQL');
    expect(claims.find((c) => c.kind === 'prohibit')?.value).toBe('MongoDB');
    expect(claims.find((c) => c.value === '500ms')).toBeTruthy();
    expect(claims.find((c) => c.value === '60s')).toBeTruthy();
    expect(claims.find((c) => c.value === 'approved')).toBeTruthy();
  });

  it('does not duplicate an identical claim', () => {
    const claims = extractClaims(
      'must use Redis. We must use Redis again.',
      'confluence',
      'ADR-1',
    );
    expect(claims).toHaveLength(1);
  });

  it('preserves the exact excerpt and source link', () => {
    const [c] = extractClaims(
      'All services must use Kafka.',
      'confluence',
      'ADR-2',
      'https://example.test/adr-2',
    );
    expect(c.excerpt).toBe('All services must use Kafka.');
    expect(c.sourceUrl).toBe('https://example.test/adr-2');
  });
});

describe('detectContradictions', () => {
  it('flags a prohibition that conflicts with a requirement', () => {
    const contradictions = detectContradictions([
      claim({ id: 'a', kind: 'require', value: 'MongoDB', sourceId: 'ADR-1' }),
      claim({ id: 'b', kind: 'prohibit', value: 'mongodb', sourceId: 'ADR-2' }),
    ]);
    expect(contradictions).toHaveLength(1);
    expect(contradictions[0].kind).toBe('prohibit-require');
    expect(contradictions[0].severity).toBe('high');
  });

  it('flags two different values for the same setting', () => {
    const contradictions = detectContradictions([
      claim({ id: 'a', kind: 'value', subject: 'request', predicate: 'timeout', value: '500ms' }),
      claim({ id: 'b', kind: 'value', subject: 'request', predicate: 'timeout', value: '2s' }),
    ]);
    expect(contradictions).toHaveLength(1);
    expect(contradictions[0].kind).toBe('value-conflict');
  });

  it('does not flag compatible claims', () => {
    const contradictions = detectContradictions([
      claim({ id: 'a', kind: 'require', value: 'PostgreSQL' }),
      claim({ id: 'b', kind: 'require', value: 'Redis' }),
      claim({ id: 'c', kind: 'value', subject: 'cache', predicate: 'ttl', value: '60s' }),
      claim({ id: 'd', kind: 'value', subject: 'request', predicate: 'timeout', value: '500ms' }),
    ]);
    expect(contradictions).toHaveLength(0);
  });
});

describe('search and graph rendering', () => {
  const graph: DecisionGraph = {
    decisions: [
      {
        id: 'adr:1',
        title: 'Use PostgreSQL for financial records',
        pageId: '1',
        url: 'https://example.test/1',
        updatedAt: '2026-11-26',
        claims: [claim({ id: 'a', kind: 'require', value: 'PostgreSQL' })],
      },
    ],
    issues: [
      {
        key: 'PAY-42',
        summary: 'Migrate billing to MongoDB',
        description: 'The proposal must use MongoDB.',
        technologies: ['MongoDB'],
        updatedAt: '2026-11-26',
      },
    ],
    contradictions: [],
    updatedAt: '2026-11-26',
  };

  it('searches by technology and by prose', () => {
    expect(searchDecisions(graph, 'postgres')).toHaveLength(1);
    expect(searchDecisions(graph, 'financial')).toHaveLength(1);
    expect(searchDecisions(graph, 'redis')).toHaveLength(0);
  });

  it('normalizes tokens consistently', () => {
    expect(normalize('PostgreSQL')).toBe('postgresql');
    expect(normalize('Node.js')).toBe('node.js');
    expect(normalize('  request-timeout ')).toBe('request-timeout');
  });

  it('extracts known technologies from issue text', () => {
    expect(extractTechnologies('Use MongoDB and Redis with Node.js')).toEqual(
      expect.arrayContaining(['MongoDB', 'Redis', 'Node.js']),
    );
  });

  it('renders a Mermaid graph with evidence nodes', () => {
    const mermaid = toMermaid(graph);
    expect(mermaid).toContain('graph LR');
    expect(mermaid).toContain('Use PostgreSQL for financial records');
    expect(mermaid).toContain('PAY-42');
  });
});
