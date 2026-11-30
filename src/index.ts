/** Index Jira issues and Confluence ADR pages into the decision graph. */
import { asApp, route } from '@forge/api';
import { extractTechnologies, IssueEvidence } from './graph';
import { upsertDecision, upsertIssue } from './storage';

/** Convert Atlassian Document Format into plain text without losing content. */
export function adfToText(node: unknown): string {
  if (!node || typeof node !== 'object') return '';
  const n = node as Record<string, unknown>;
  if (typeof n.text === 'string') return n.text;
  if (Array.isArray(n.content)) return n.content.map(adfToText).join('\n');
  return '';
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

interface JiraIssueResponse {
  key: string;
  fields: {
    summary: string;
    description?: unknown;
    updated: string;
  };
}

export async function indexJiraIssue(event: unknown): Promise<void> {
  const issueKey =
    (event as { issue?: { key?: string } })?.issue?.key ??
    (event as { key?: string })?.key;
  if (issueKey) await indexJiraIssueByKey(issueKey);
}

export async function indexJiraIssueWebtrigger(request: unknown): Promise<unknown> {
  const req = request as { body?: { issueKey?: string } | string };
  let issueKey: string | undefined;
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    issueKey = body?.issueKey;
  } catch {
    issueKey = undefined;
  }
  if (!issueKey) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': ['application/json'] },
      body: JSON.stringify({ error: 'issueKey is required' }),
    };
  }
  await indexJiraIssueByKey(issueKey);
  return {
    statusCode: 200,
    headers: { 'Content-Type': ['application/json'] },
    body: JSON.stringify({ indexed: issueKey }),
  };
}

async function indexJiraIssueByKey(issueKey: string): Promise<void> {
  const response = await asApp().requestJira(
    route`/rest/api/3/issue/${issueKey}`,
    { headers: { Accept: 'application/json' } },
  );
  if (!response.ok) return;
  const issue = (await response.json()) as JiraIssueResponse;
  const description = adfToText(issue.fields.description);
  const evidence: IssueEvidence = {
    key: issue.key,
    summary: issue.fields.summary,
    description,
    technologies: extractTechnologies(`${issue.fields.summary}\n${description}`),
    updatedAt: issue.fields.updated,
  };
  await upsertIssue(evidence);
}

interface ConfluencePageResponse {
  id: string;
  title: string;
  version?: { when?: string };
  body?: { storage?: { value?: string } };
  _links?: { webui?: string; base?: string };
}

export async function indexConfluencePage(request: unknown): Promise<unknown> {
  const req = request as { body?: { pageId?: string } | string };
  let pageId: string | undefined;
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    pageId = body?.pageId;
  } catch {
    pageId = undefined;
  }
  if (!pageId) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': ['application/json'] },
      body: JSON.stringify({ error: 'pageId is required' }),
    };
  }

  const response = await asApp().requestConfluence(
    route`/wiki/api/v2/pages/${pageId}?body-format=storage`,
    { headers: { Accept: 'application/json' } },
  );
  if (!response.ok) {
    return {
      statusCode: response.status,
      headers: { 'Content-Type': ['application/json'] },
      body: JSON.stringify({ error: 'failed to fetch Confluence page' }),
    };
  }
  const page = (await response.json()) as ConfluencePageResponse;
  const text = stripHtml(page.body?.storage?.value ?? '');
  const base = page._links?.base ?? '';
  const graph = await upsertDecision({
    title: page.title,
    pageId: page.id,
    url: `${base}${page._links?.webui ?? ''}`,
    updatedAt: page.version?.when ?? new Date().toISOString(),
    text,
  });
  return {
    statusCode: 200,
    headers: { 'Content-Type': ['application/json'] },
    body: JSON.stringify({ indexed: page.id, decisions: graph.decisions.length }),
  };
}
