"use client";

import { useEffect, useRef, useState } from "react";
import type {
  AgentResult,
  AdvocateOutput,
  ChargeSheet,
  JudgeOutput,
  Run,
  TribunalVersion,
} from "@/lib/contracts";

const statusLabels = {
  queued: "Waiting",
  advocates: "Advocates are deliberating",
  judges: "Judges are deliberating",
  succeeded: "Tribunal complete",
  failed: "Tribunal incomplete",
};
const agentLabels = {
  queued: "Waiting",
  running: "Deliberating",
  succeeded: "Complete",
  failed: "Failed",
  unavailable: "Unavailable",
};
const active = (run: Run | null) =>
  !!run && ["queued", "advocates", "judges"].includes(run.status);

async function loadRun(id: string): Promise<Run> {
  const response = await fetch(`/api/runs/${id}`, { cache: "no-store" });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Unable to load the run.");
  return body;
}

function EvidencePoints({
  points,
}: {
  points: { claim: string; factual_basis: string }[];
}) {
  return (
    <ol className="evidence-points">
      {points.map((point, index) => (
        <li key={index}>
          <strong>{point.claim}</strong>
          <p>{point.factual_basis}</p>
        </li>
      ))}
    </ol>
  );
}

function Objection({
  title,
  value,
}: {
  title: string;
  value: { objection: string; response: string };
}) {
  return (
    <section className="objection">
      <h4>{title}</h4>
      <p>{value.objection}</p>
      <p>
        <strong>Response.</strong> {value.response}
      </p>
    </section>
  );
}

function JudgeCard({ agent }: { agent: AgentResult }) {
  const output =
    agent.status === "succeeded" ? (agent.output as JudgeOutput) : undefined;
  return (
    <article className="judge-card">
      <div className="judge-top">
        <span className="eyebrow">{agent.name.split(" — ")[0]}</span>
        <span className={`agent-status ${agent.status}`}>
          {agentLabels[agent.status]}
        </span>
      </div>
      <h3>{agent.name.split(" — ")[1]}</h3>
      <p className="muted">{agent.lens}</p>
      {output ? (
        <>
          <div
            className={`verdict ${output.verdict === "JUSTIFIED" ? "justified" : "not-justified"}`}
          >
            {output.verdict}
          </div>
          <h4>Main principle</h4>
          <p>{output.main_principle}</p>
          <h4>Reasons</h4>
          <EvidencePoints points={output.reasons} />
          <Objection
            title="Strongest objection"
            value={output.strongest_objection}
          />
          <section className="doubt">
            <h4>What could change this verdict?</h4>
            <p>{output.doubt}</p>
          </section>
        </>
      ) : (
        <div className="empty-verdict">
          <p>
            {agent.error ||
              (agent.status === "unavailable" || agent.status === "failed"
                ? "No valid judgment is available."
                : "The judgment has not been returned yet.")}
          </p>
        </div>
      )}
    </article>
  );
}

function AdvocateCard({ agent }: { agent: AgentResult }) {
  const result =
    agent.status === "succeeded" ? (agent.output as AdvocateOutput) : undefined;
  return (
    <details className="advocate-card">
      <summary>
        <div>
          <span className={`side ${agent.side?.toLowerCase()}`}>
            {agent.side}
          </span>
          <h3>{agent.name}</h3>
          <p className="muted">{agent.lens}</p>
        </div>
        <span className={`agent-status ${agent.status}`}>
          {agentLabels[agent.status]}
        </span>
      </summary>
      {result ? (
        <div className="advocate-content">
          <h4>Position</h4>
          <p>{result.position}</p>
          <h4>Argument</h4>
          <EvidencePoints points={result.argument} />
          <Objection
            title="Strongest counterargument"
            value={result.strongest_counterargument}
          />
          <h4>Doubt</h4>
          <p>{result.doubt}</p>
          <h4>Closing statement</h4>
          <p>{result.closing}</p>
        </div>
      ) : (
        <p className="advocate-content muted">
          {agent.error || "No argument available yet."}
        </p>
      )}
    </details>
  );
}

export default function Tribunal({ charge }: { charge: ChargeSheet }) {
  const [run, setRun] = useState<Run | null>(null);
  const [version, setVersion] = useState<TribunalVersion>(1);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);
  const selectedId = useRef<string | null>(null);

  useEffect(() => {
    const id = new URL(window.location.href).searchParams.get("run");
    if (!id) return;
    selectedId.current = id;
    setLoading(true);
    loadRun(id)
      .then((value) => {
        if (selectedId.current === id) setRun(value);
      })
      .catch((failure) => setError(failure.message))
      .finally(() => setLoading(false));
  }, []);

  const runId = run?.id;
  const isActive = active(run);
  useEffect(() => {
    if (!runId || !isActive) return;
    const timer = window.setInterval(async () => {
      try {
        const value = await loadRun(runId);
        if (selectedId.current === runId) {
          setRun(value);
          setError("");
        }
      } catch {
        if (selectedId.current === runId)
          setError("Unable to refresh progress. Trying again shortly.");
      }
    }, 1500);
    return () => window.clearInterval(timer);
  }, [runId, isActive]);

  async function executeRun(id: string) {
    setSubmitting(true);
    try {
      const response = await fetch(`/api/runs/${id}/execute`, {
        method: "POST",
      });
      if (!response.ok) throw new Error("Execution encountered a problem.");
      const value = await loadRun(id);
      if (selectedId.current === id) setRun(value);
    } catch (failure) {
      if (selectedId.current === id) {
        setError(
          failure instanceof Error
            ? failure.message
            : "Execution encountered a problem.",
        );
        try {
          setRun(await loadRun(id));
        } catch {
          /* Polling will retry. */
        }
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function convene() {
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch("/api/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId: charge.id, version }),
      });
      const created = await response.json();
      if (!response.ok)
        throw new Error(created.error || "Could not convene the tribunal.");
      selectedId.current = created.id;
      window.history.replaceState(null, "", `?run=${created.id}`);
      setRun(created);
      await executeRun(created.id);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Could not convene the tribunal.",
      );
      setSubmitting(false);
    }
  }

  function returnToCase() {
    selectedId.current = null;
    setRun(null);
    setError("");
    window.history.replaceState(null, "", "/");
  }

  const currentCharge = run?.charge ?? charge;
  const completed =
    run?.agents.filter((agent) => agent.status === "succeeded").length ?? 0;

  return (
    <div className="site-shell">
      <header className="topbar">
        <a className="brand" href="/">
          The Tribunal<span>.</span>
        </a>
        <span className="course">
          Plaksha University <span>/</span> Agentic Software Engineering
        </span>
      </header>
      <main>
        <section className="case-header">
          <div className="case-id">
            <span className="case-marker" />
            {currentCharge.id} <span className="divider" /> Moral &amp;
            political judgment
          </div>
          <h1>{currentCharge.title}</h1>
          <p className="case-question">{currentCharge.question}</p>
        </section>
        {error && (
          <div className="notice error" role="alert">
            {error}
          </div>
        )}
        {loading ? (
          <section className="panel waiting" role="status">
            Loading the saved tribunal…
          </section>
        ) : !run ? (
          <>
            <div className="case-layout">
              <section className="panel charge-panel">
                <div className="section-heading">
                  <h2>Charge sheet</h2>
                  <span className="subtle">
                    Version {currentCharge.version}
                  </span>
                </div>
                <dl className="case-fields">
                  <div>
                    <dt>Defendant</dt>
                    <dd>{currentCharge.defendant}</dd>
                  </div>
                  <div>
                    <dt>Deceased</dt>
                    <dd>{currentCharge.deceased}</dd>
                  </div>
                  <div className="full">
                    <dt>The act</dt>
                    <dd>{currentCharge.act}</dd>
                  </div>
                  <div className="full">
                    <dt>Source</dt>
                    <dd>{currentCharge.source}</dd>
                  </div>
                </dl>
                <hr />
                <h3>Agreed factual record</h3>
                <ol className="fact-list">
                  {currentCharge.facts.map((fact) => (
                    <li key={fact}>{fact}</li>
                  ))}
                </ol>
                <details className="case-details">
                  <summary>Open questions</summary>
                  <ul>
                    {currentCharge.openQuestions.map((question) => (
                      <li key={question}>{question}</li>
                    ))}
                  </ul>
                </details>
                <details className="case-details">
                  <summary>Rules of evidence and judgment</summary>
                  <p>{currentCharge.judgmentScope}</p>
                  <p>{currentCharge.judgeScope}</p>
                  <ul>
                    {currentCharge.evidenceRules.map((rule) => (
                      <li key={rule}>{rule}</li>
                    ))}
                  </ul>
                </details>
              </section>
              <aside className="case-sidebar">
                <section className="panel sidebar-card">
                  <h2>Convene the tribunal</h2>
                  <p>
                    Four advocates examine both sides. Three judges deliberate
                    independently, each applying a different ethical framework.
                  </p>
                  <fieldset className="version-options" disabled={submitting}>
                    <legend>Tribunal version</legend>
                    <label><input type="radio" name="version" checked={version === 1} onChange={() => setVersion(1)} /> Version 1 · One shared LLM</label>
                    <label><input type="radio" name="version" checked={version === 2} onChange={() => setVersion(2)} /> Version 2 · Seven distinct LLMs</label>
                  </fieldset>
                  <div className="role-group">
                    <span className="side defense">Defense</span>
                    <p>
                      Jon Snow
                      <br />
                      Tyrion Lannister
                    </p>
                  </div>
                  <div className="role-group">
                    <span className="side prosecution">Prosecution</span>
                    <p>
                      Daenerys Targaryen
                      <br />
                      Grey Worm
                    </p>
                  </div>
                  <div className="role-group judges">
                    <span className="eyebrow">Judges</span>
                    <p>
                      Kant · Duty and Right
                      <br />
                      Mill · Harm and Liberty
                      <br />
                      Arendt · Power and Responsibility
                    </p>
                  </div>
                  <button
                    className="primary"
                    onClick={convene}
                    disabled={submitting}
                  >
                    {submitting ? "Convening…" : "Convene tribunal"}
                    <span aria-hidden="true">→</span>
                  </button>
                  <p className="fine-print">
                    The final judgment belongs to you.
                  </p>
                </section>
              </aside>
            </div>
          </>
        ) : (
          <>
            <section className="run-panel panel" aria-live="polite">
              <div className="run-heading">
                <div>
                  <span className="eyebrow">Tribunal · Version {run.version ?? 1}</span>
                  <h2>{statusLabels[run.status]}</h2>
                  <p className="run-id">{run.id}</p>
                </div>
                <div className="run-count">
                  <strong>
                    {completed}
                    <span>/7</span>
                  </strong>
                  <span>agents complete</span>
                </div>
              </div>
              <div
                className="status-track"
                role="progressbar"
                aria-label="Agents complete"
                aria-valuenow={completed}
                aria-valuemin={0}
                aria-valuemax={7}
              >
                <span style={{ width: `${(completed / 7) * 100}%` }} />
              </div>
              <div className="agent-grid">
                {run.agents.map((agent) => (
                  <div key={agent.id} className="agent-tile">
                    <strong>{agent.name.split(" — ")[0]}</strong>
                    <span className="model-label">{agent.model || run.model || "Model unconfigured"}</span>
                    <span className={`agent-status ${agent.status}`}>
                      {agentLabels[agent.status]}
                    </span>
                  </div>
                ))}
              </div>
              {run.error && (
                <p className="notice error" role="alert">
                  {run.error}
                </p>
              )}
              {run.status === "queued" && !submitting && (
                <button
                  className="primary compact"
                  onClick={() => executeRun(run.id)}
                >
                  Start deliberations →
                </button>
              )}
            </section>
            <div className="results-header">
              <div>
                <span className="eyebrow">Judgments</span>
                <h2>Three independent perspectives</h2>
              </div>
              <p>Read each ruling and consider its reasoning.</p>
            </div>
            <div className="judge-grid">
              {run.agents
                .filter((agent) => agent.role === "judge")
                .map((agent) => (
                  <JudgeCard agent={agent} key={agent.id} />
                ))}
            </div>
            <div className="results-header">
              <div>
                <span className="eyebrow">Arguments</span>
                <h2>Advocate submissions</h2>
              </div>
              <p>Expand each argument to examine the evidence.</p>
            </div>
            <div className="advocate-grid">
              {run.agents
                .filter((agent) => agent.role === "advocate")
                .map((agent) => (
                  <AdvocateCard agent={agent} key={agent.id} />
                ))}
            </div>
            <div className="run-actions">
              <details>
                <summary>Submitted charge sheet</summary>
                <p>{currentCharge.act}</p>
                <ol>
                  {currentCharge.facts.map((fact) => (
                    <li key={fact}>{fact}</li>
                  ))}
                </ol>
                <p>{currentCharge.source}</p>
                <p>{currentCharge.judgmentScope}</p>
                <ul>
                  {currentCharge.evidenceRules.map((rule) => (
                    <li key={rule}>{rule}</li>
                  ))}
                </ul>
              </details>
              <button
                className="secondary"
                disabled={isActive || submitting}
                onClick={returnToCase}
              >
                Return to charge sheet
              </button>
            </div>
          </>
        )}
      </main>
      <footer>
        <span>The Tribunal</span>
        <span>Seven independent agents. Three reasoned judgments.</span>
      </footer>
    </div>
  );
}
