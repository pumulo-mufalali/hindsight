// Hindsight issue panel (UI Kit). All wording comes from core/format.js.
// Layout follows docs/PRODUCT.md "What the user sees".

import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box, Stack, Inline, Heading, Text, Strong, Link, Button, LoadingButton, Checkbox, Lozenge,
  Spinner, SectionMessage, TextArea, User, xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import {
  headline, riskSentence, storyLine, RISK_LABEL, quietMessage, insufficientMessage,
  baselineLine, referenceLine, checkedAgo, committedAgo, scorecardLine,
} from '../core/format.js';
import { CONFIG } from '../core/config.js';

// Incident risks read as danger; the estimate risk is a warning.
const LOZENGE = { INCIDENT_RATE: 'danger', RECURRING_FAILURE: 'danger', DURATION: 'warning' };

const cardStyle = xcss({ borderRadius: 'border.radius' });

function Subtle({ children }) {
  return <Text size="small" color="color.text.subtle">{children}</Text>;
}

function RiskCard({ risk, commitment, onCommit }) {
  const story = storyLine(risk.story);
  const { fixPrUrl, postmortemUrl } = risk.story ?? {};
  return (
    <Box padding="space.200" backgroundColor="elevation.surface.sunken" xcss={cardStyle}>
      <Stack space="space.150">
        <Inline>
          <Lozenge appearance={LOZENGE[risk.type]}>{RISK_LABEL[risk.type]}</Lozenge>
        </Inline>
        <Text><Strong>{riskSentence(risk)}</Strong></Text>
        {story && (
          <Stack space="space.050">
            <Text>{story}</Text>
            {(fixPrUrl || postmortemUrl) && (
              <Inline space="space.200">
                {fixPrUrl && <Link href={fixPrUrl} openNewTab>Fix PR</Link>}
                {postmortemUrl && <Link href={postmortemUrl} openNewTab>Postmortem</Link>}
              </Inline>
            )}
          </Stack>
        )}
        <PlanSection risk={risk} commitment={commitment} onCommit={onCommit} />
      </Stack>
    </Box>
  );
}

// SPEC §7: suggested plan → (optional edit) → committed, showing who and when.
function PlanSection({ risk, commitment, onCommit }) {
  const [draft, setDraft] = useState(null); // null = not editing
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const commit = async (committed, plan) => {
    setSaving(true);
    setFailed(false);
    try {
      await onCommit(risk, committed, plan);
      setDraft(null);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };
  const saveError = failed && <Text size="small" color="color.text.danger">Couldn't save. Try again.</Text>;

  if (draft !== null) {
    return (
      <Stack space="space.100">
        <Subtle>Edit the plan so it fits your team, then commit to it.</Subtle>
        <TextArea
          value={draft}
          maxLength={CONFIG.planMaxLength}
          minimumRows={2}
          onChange={(e) => setDraft(e.target.value)}
        />
        <Inline space="space.100">
          <LoadingButton appearance="primary" spacing="compact" isLoading={saving} onClick={() => commit(true, draft)}>
            Commit to this plan
          </LoadingButton>
          <Button appearance="subtle" spacing="compact" isDisabled={saving} onClick={() => setDraft(null)}>
            Cancel
          </Button>
        </Inline>
        {saveError}
      </Stack>
    );
  }

  return (
    <Stack space="space.050">
      <Subtle>If-then plan</Subtle>
      <Checkbox
        label={commitment?.plan ?? risk.plan}
        isChecked={Boolean(commitment)}
        isDisabled={saving}
        onChange={() => commit(!commitment, commitment?.plan ?? risk.plan)}
      />
      {commitment ? (
        <Inline space="space.075" alignBlock="center">
          {commitment.accountId && <User accountId={commitment.accountId} />}
          <Subtle>{committedAgo(commitment, new Date().toISOString())}</Subtle>
        </Inline>
      ) : (
        <Inline>
          <Button appearance="default" spacing="compact" iconBefore="edit" onClick={() => setDraft(risk.plan)}>Edit plan</Button>
        </Inline>
      )}
      {saveError}
    </Stack>
  );
}

function WhyThese({ assessment }) {
  const [open, setOpen] = useState(false);
  if (!assessment.referenceClass.length) return null;
  return (
    <Stack space="space.100">
      <Inline>
        <Button appearance="subtle" spacing="compact" onClick={() => setOpen(!open)}>
          {open ? 'Hide similar work' : `Why these ${assessment.classSize}?`}
        </Button>
      </Inline>
      {open && (
        <Stack space="space.075">
          <Subtle>{`The closest ${assessment.referenceClass.length} of the ${assessment.classSize} similar past items:`}</Subtle>
          {assessment.referenceClass.map((r) => (
            <Text key={r.key}><Strong>{r.key}</Strong>{` ${referenceLine(r)}`}</Text>
          ))}
        </Stack>
      )}
    </Stack>
  );
}

function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = (force = false) => {
    setError(null);
    setRefreshing(force);
    return invoke('getAssessment', { force })
      .then(setData)
      .catch((e) => setError(String(e?.message ?? e)))
      .finally(() => setRefreshing(false));
  };
  useEffect(() => { load(false); }, []);

  const commit = async (risk, committed, plan) => {
    const commitments = await invoke('setCommitment', {
      riskType: risk.type, plan, suggestedPlan: risk.plan, committed,
    });
    setData((d) => ({ ...d, commitments }));
  };

  if (error) {
    return (
      <SectionMessage appearance="error" title="Hindsight couldn't read this project's history">
        <Stack space="space.100">
          <Text>Try again in a moment. If it keeps failing, check that the app is installed for this project.</Text>
          <Subtle>{error}</Subtle>
          <Inline><Button onClick={() => load(true)}>Try again</Button></Inline>
        </Stack>
      </SectionMessage>
    );
  }
  if (!data) {
    return (
      <Inline space="space.100" alignBlock="center">
        <Spinner size="small" label="Loading" />
        <Subtle>Reading your team's history…</Subtle>
      </Inline>
    );
  }

  const { assessment, commitments } = data;
  const scorecard = data.scorecard && scorecardLine(data.scorecard);
  return (
    <Stack space="space.200">
      <Inline spread="space-between" alignBlock="center">
        <Heading size="small">{headline(assessment)}</Heading>
        <LoadingButton appearance="default" spacing="compact" isLoading={refreshing} onClick={() => load(true)}>
          Refresh
        </LoadingButton>
      </Inline>

      {assessment.status === 'QUIET' && (
        <SectionMessage appearance="success" title="Nothing stands out">
          <Text>{quietMessage()}</Text>
        </SectionMessage>
      )}

      {assessment.status === 'INSUFFICIENT_HISTORY' && (
        <SectionMessage appearance="information">
          <Text>{insufficientMessage(assessment)}</Text>
        </SectionMessage>
      )}

      {assessment.risks.map((risk) => (
        <RiskCard key={risk.type} risk={risk} commitment={commitments[risk.type]} onCommit={commit} />
      ))}

      <WhyThese assessment={assessment} />

      <Stack space="space.025">
        {scorecard && <Subtle><Strong>{scorecard}</Strong></Subtle>}
        <Subtle>{baselineLine(assessment)}</Subtle>
        <Subtle>{checkedAgo(assessment.generatedAt, new Date().toISOString())}</Subtle>
      </Stack>
    </Stack>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
