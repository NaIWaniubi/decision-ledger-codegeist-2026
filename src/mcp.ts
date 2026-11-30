/**
 * MCP-compatible JSON-RPC endpoint exposed through a Forge webtrigger.
 *
 * Codegeist's "Best app with Atlassian MCP" bonus asks for an MCP surface. A
 * webtrigger gives us a public HTTPS endpoint without another module type, so
 * this implements the three MCP methods that matter: initialize, tools/list,
 * tools/call. The tools delegate to the same Rovo actions the agent uses,
 * which means there is one source of truth for both interfaces.
 */

import { searchDecisions, findContradictions, explainDecision } from './actions';

interface RpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: {
    name?: string;
    arguments?: Record<string, unknown>;
  };
}

const TOOLS = [
  {
    name: 'search_decisions',
    description: 'Search indexed architectural decisions by keyword or technology.',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string' } },
      required: ['query'],
    },
  },
  {
    name: 'find_contradictions',
    description: 'Find conflicts between decisions and Jira issue technologies.',
    inputSchema: {
      type: 'object',
      properties: { issueKey: { type: 'string' } },
    },
  },
  {
    name: 'explain_decision',
    description: 'Explain a decision and the Jira issues that implement or violate it.',
    inputSchema: {
      type: 'object',
      properties: { decisionId: { type: 'string' } },
      required: ['decisionId'],
    },
  },
];

function rpcResult(id: RpcRequest['id'], result: unknown) {
  return { jsonrpc: '2.0', id: id ?? null, result };
}

function rpcError(id: RpcRequest['id'], code: number, message: string) {
  return { jsonrpc: '2.0', id: id ?? null, error: { code, message } };
}

export async function handleMcp(request: unknown): Promise<unknown> {
  const req = request as { body?: RpcRequest | string };
  let rpc: RpcRequest;
  try {
    rpc = typeof req.body === 'string' ? JSON.parse(req.body) : req.body ?? {};
  } catch {
    return jsonResponse(rpcError(null, -32700, 'Parse error'));
  }
  const id = rpc.id;

  if (rpc.method === 'initialize') {
    return jsonResponse(
      rpcResult(id, {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'decision-ledger', version: '1.0.0' },
      }),
    );
  }

  if (rpc.method === 'tools/list') {
    return jsonResponse(rpcResult(id, { tools: TOOLS }));
  }

  if (rpc.method === 'tools/call') {
    const name = rpc.params?.name;
    const args = rpc.params?.arguments ?? {};
    try {
      let result: unknown;
      switch (name) {
        case 'search_decisions':
          result = await searchDecisions({ query: String(args.query ?? '') });
          break;
        case 'find_contradictions':
          result = await findContradictions({
            issueKey: args.issueKey ? String(args.issueKey) : undefined,
          });
          break;
        case 'explain_decision':
          result = await explainDecision({
            decisionId: String(args.decisionId ?? ''),
          });
          break;
        default:
          return jsonResponse(rpcError(id, -32602, `unknown tool: ${name}`));
      }
      return jsonResponse(
        rpcResult(id, {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        }),
      );
    } catch (error) {
      return jsonResponse(
        rpcError(id, -32603, error instanceof Error ? error.message : 'tool failed'),
      );
    }
  }

  return jsonResponse(rpcError(id, -32601, `method not found: ${rpc.method}`));
}

function jsonResponse(body: unknown) {
  return {
    statusCode: 200,
    headers: { 'Content-Type': ['application/json'] },
    body: JSON.stringify(body),
  };
}
