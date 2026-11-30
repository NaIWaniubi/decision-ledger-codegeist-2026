/** Read-only webtrigger that exposes the decision graph as JSON. */
import { loadGraph } from './storage';
import { toMermaid } from './graph';

export async function run(request: unknown): Promise<unknown> {
  const req = request as { queryStringParameters?: { format?: string } };
  try {
    const format = req.queryStringParameters?.format;
    const graph = await loadGraph();
    if (format === 'mermaid') {
      return {
        statusCode: 200,
        headers: { 'Content-Type': ['text/plain'] },
        body: toMermaid(graph),
      };
    }
    return {
      statusCode: 200,
      headers: { 'Content-Type': ['application/json'] },
      body: JSON.stringify(graph),
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': ['application/json'] },
      body: JSON.stringify({ error: 'Decision graph query failed', detail: String(error) }),
    };
  }
}
