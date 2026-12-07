// Hindsight issue panel (UI Kit). All wording comes from core/format.js.
// Layout follows docs/PRODUCT.md "What the user sees".

import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box, Stack, Inline, Text, Strong, Link, Button, Checkbox, Lozenge, Spinner, SectionMessage,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import { headline, riskSentence, storyLine } from '../core/format.js';

const LABEL = {
  INCIDENT_RATE: 'Incident rate',
  RECURRING_FAILURE: 'Recurring cause',
  DURATION: 'Estimate vs history',
};

function RiskCard({ index, risk, commitment, onToggle }) {
  const story = storyLine(risk.story);
  return (
    <Box padding="space.150" backgroundColor="color.background.neutral.subtle">
      <Stack space="space.100">
        <Inline space="space.100" alignBlock="center">
          <Lozenge appearance="removed">{`${index + 1}. ${LABEL[risk.type]}`}</Lozenge>
        </Inline>
        <Text><Strong>{riskSentence(risk)}</Strong></Text>
        {story && <Text>{story}</Text>}
        {(risk.story?.fixPrUrl || risk.story?.postmortemUrl) && (
          <Inline space="space.200">
            {risk.story.fixPrUrl && <Link href={risk.story.fixPrUrl} openNewTab>Fix PR</Link>}
            {risk.story.postmortemUrl && <Link href={risk.story.postmortemUrl} openNewTab>Postmortem</Link>}
          </Inline>
        )}
        <Checkbox
          label={commitment?.plan ?? risk.plan}
          isChecked={Boolean(commitment)}
          onChange={() => onToggle(risk, !commitment)}
        />
      </Stack>
    </Box>
  );
}

function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [showWhy, setShowWhy] = useState(false);

  const load = (force = false) => {
    setError(null);
    invoke('getAssessment', { force }).then(setData).catch((e) => setError(String(e?.message ?? e)));
  };
  useEffect(() => load(false), []);

  const toggle = async (risk, committed) => {
    const commitments = await invoke('setCommitment', { riskType: risk.type, plan: risk.plan, committed });
    setData((d) => ({ ...d, commitments }));
  };

  if (error) return <SectionMessage appearance="error" title="Hindsight couldn't load history"><Text>{error}</Text></SectionMessage>;
  if (!data) return <Spinner label="Reading your team's history" />;

  const { assessment, commitments } = data;
  return (
    <Stack space="space.200">
      <Inline spread="space-between" alignBlock="center">
        <Text><Strong>{headline(assessment)}</Strong></Text>
        <Button appearance="subtle" onClick={() => load(true)}>Refresh</Button>
      </Inline>

      {assessment.status === 'QUIET' && (
        <SectionMessage appearance="success"><Text>Similar past work went smoothly. Nothing to flag.</Text></SectionMessage>
      )}

      {assessment.risks.map((risk, i) => (
        <RiskCard key={risk.type} index={i} risk={risk} commitment={commitments[risk.type]} onToggle={toggle} />
      ))}

      {assessment.referenceClass.length > 0 && (
        <Stack space="space.050">
          <Button appearance="link" onClick={() => setShowWhy(!showWhy)}>
            {showWhy ? 'Hide' : `Why these ${assessment.classSize}?`}
          </Button>
          {showWhy && assessment.referenceClass.map((r) => (
            <Text key={r.key}>{`${r.key} · ${r.summary} · similarity ${r.score}`}</Text>
          ))}
        </Stack>
      )}
      <Text>{`Team baseline: ${Math.round(assessment.baseline.incidentRate * 100)}% of ${assessment.baseline.historySize} past items caused an incident.`}</Text>
    </Stack>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
