import { handleMcp } from '../src/mcp';
import { upsertDecision, upsertIssue } from '../src/storage';

async function call(method: string, params?: unknown, id: string | number = 1) {
  const response = (await handleMcp({
    body: { jsonrpc: '2.0', id, method, params },
  })) as { body: string; statusCode: number };
  return JSON.parse(response.body);
}

describe('MCP endpoint', () => {
  beforeAll(async () => {
    await upsertDecision({
      title: 'ADR-001: PostgreSQL only',
      pageId: '100',
      url: 'https://example.test/adr-1',
      updatedAt: '2026-11-26',
      text: 'Financial records must use PostgreSQL. Do not use MongoDB.',
    });
  });

  it('initializes with the MCP protocol version', async () => {
    const result = await call('initialize');
    expect(result.result.protocolVersion).toBe('2024-11-05');
    expect(result.result.serverInfo.name).toBe('decision-ledger');
  });

  it('lists three tools', async () => {
    const result = await call('tools/list');
    expect(result.result.tools.map((t: { name: string }) => t.name)).toEqual([
      'search_decisions',
      'find_contradictions',
      'explain_decision',
    ]);
  });

  it('searches decisions through tools/call', async () => {
    const result = await call('tools/call', {
      name: 'search_decisions',
      arguments: { query: 'PostgreSQL' },
    });
    const payload = JSON.parse(result.result.content[0].text);
    expect(payload.count).toBe(1);
    expect(payload.decisions[0].title).toContain('PostgreSQL');
  });

  it('parses a stringified request body', async () => {
    const response = (await handleMcp({
      body: JSON.stringify({ jsonrpc: '2.0', id: 7, method: 'initialize', params: {} }),
    })) as { body: string; statusCode: number };
    const result = JSON.parse(response.body);
    expect(result.id).toBe(7);
    expect(result.result.protocolVersion).toBe('2024-11-05');
  });

  it('turns a Jira technology choice into contradiction evidence', async () => {
    await upsertIssue({
      key: 'PLAT-33510',
      summary: 'Migrate billing ledger to MongoDB',
      description: 'This proposal selects MongoDB for financial records.',
      technologies: ['MongoDB'],
      updatedAt: '2026-11-30T19:55:43.665-0500',
    });
    const result = await call('tools/call', {
      name: 'find_contradictions',
      arguments: { issueKey: 'PLAT-33510' },
    });
    const payload = JSON.parse(result.result.content[0].text);
    expect(payload.count).toBe(1);
    expect(payload.contradictions[0].claimA.value).toBe('MongoDB');
    expect(payload.contradictions[0].claimB.value).toBe('MongoDB');
  });

  it('returns a JSON-RPC error for an unknown method', async () => {
    const result = await call('does/not/exist');
    expect(result.error.code).toBe(-32601);
  });
});
