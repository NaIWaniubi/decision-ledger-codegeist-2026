import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Badge, Box, SectionMessage, Text } from '@forge/react';
import snapshot from './data.json';
import type { Contradiction } from '../graph';

interface PanelData {
  issueKey: string;
  contradictions: Contradiction[];
}

function issueKeyFromReferrer(): string {
  const match = document.referrer.match(/\/browse\/([A-Z][A-Z0-9_]*-\d+)/i);
  return match?.[1] ?? '';
}

function App() {
  const [data, setData] = useState<PanelData>({ issueKey: '', contradictions: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const graph = snapshot as unknown as {
          issues: Array<{ key: string; technologies: string[] }>;
          contradictions: Contradiction[];
        };
        const issueKey =
          issueKeyFromReferrer() || (graph.issues.length === 1 ? graph.issues[0].key : '');
        const issue = graph.issues.find((candidate) => candidate.key === issueKey);
        const technologies = new Set(
          (issue?.technologies ?? []).map((technology) => technology.toLowerCase()),
        );
        const contradictions = graph.contradictions.filter(
          (contradiction) =>
            contradiction.claimA.sourceId === issueKey ||
            contradiction.claimB.sourceId === issueKey ||
            technologies.has(contradiction.claimA.value.toLowerCase()) ||
            technologies.has(contradiction.claimB.value.toLowerCase()),
        );
        if (active) setData({ issueKey, contradictions });
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : String(cause));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <Box padding="space.200">
        <SectionMessage title="Decision Ledger">
          <Text>Loading indexed decision evidence…</Text>
        </SectionMessage>
      </Box>
    );
  }

  if (error) {
    return (
      <Box padding="space.200">
        <SectionMessage title="Decision Ledger could not load" appearance="error">
          <Text>{error}</Text>
        </SectionMessage>
      </Box>
    );
  }

  if (data.contradictions.length === 0) {
    return (
      <Box padding="space.200">
        <SectionMessage title="Decision Ledger">
          <Text>No indexed decision conflicts found for {data.issueKey}.</Text>
        </SectionMessage>
      </Box>
    );
  }

  return (
    <Box padding="space.200">
      <SectionMessage
        appearance="warning"
        title={`${data.contradictions.length} decision conflict(s)`}
      >
        <Text>
          Demo snapshot from the indexed decision graph. This issue mentions technology that an
          architectural decision requires or forbids. Review the evidence before merging.
        </Text>
      </SectionMessage>
      {data.contradictions.map((contradiction) => (
        <Box key={contradiction.id} paddingBlock="space.150">
          <Badge appearance="removed">{contradiction.severity.toUpperCase()}</Badge>
          <Text>{contradiction.explanation}</Text>
          <Text>
            <b>A:</b> “{contradiction.claimA.excerpt}” ({contradiction.claimA.sourceId})
          </Text>
          <Text>
            <b>B:</b> “{contradiction.claimB.excerpt}” ({contradiction.claimB.sourceId})
          </Text>
          {contradiction.claimA.sourceUrl ? <Text>{contradiction.claimA.sourceUrl}</Text> : null}
        </Box>
      ))}
    </Box>
  );
}

const container = document.getElementById('root');
if (!container) throw new Error('Decision Ledger panel root is missing');
createRoot(container).render(<App />);
