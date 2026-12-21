import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Icon from "../Icon";
import WorkflowBuilder from "./WorkflowBuilder";
import WorkflowSettingsDialog from "./WorkflowSettingsDialog";
import {
  advancePipeline,
  endpoint,
  exampleConfig,
  exampleWorkflowSettings,
  guidedStages,
  profiles,
  regionHealth,
  replicaCapacity,
  replicaLimits,
  runningStage,
  runTraffic,
  stages,
  workflowDetails,
  type Deployments,
  type Outage,
  type PipelineRun,
  type Profile,
  type Release,
  type ServiceConfig,
  type TrafficResult,
  type WorkflowSettings,
  type WorkflowStage,
} from "./simulation";
import "./pipeline.css";

const profileIds = Object.keys(profiles) as Profile[];
const numberFormat = new Intl.NumberFormat("en-US");
const formatNumber = (value: number) => numberFormat.format(value);

function PipelineTimeline({ run, onRun, canRun, options, editor }: {
  run?: PipelineRun;
  onRun: () => void;
  canRun: boolean;
  options: ReactNode;
  editor?: ReactNode;
}) {
  const active = runningStage(run);
  const failure = run?.results.find((result) => !result.ok);
  const starting = run && active !== undefined ? stages[run.steps[active]].name.toLowerCase() : undefined;

  return (
    <section className="panel pipeline-panel pipeline-run" aria-labelledby="pipeline-run-title">
      <header className="pipeline-panel-header">
        <div>
          <h2 id="pipeline-run-title"><Icon name="pipeline" size={19} /> Release pipeline</h2>
          <p>{run ? `Release v${run.candidate.version} · ${run.candidate.config.name}` : "Build and verify a release before it serves traffic."}</p>
        </div>
        <button className="primary" type="button" disabled={active !== undefined || !canRun} onClick={onRun}>
          <Icon name="play" size={16} /> {active !== undefined ? "Running pipeline…" : "Run pipeline"}
        </button>
      </header>
      {options}
      {editor ?? <ol className="pipeline-stages">
        {guidedStages.map((step, index) => {
          const stage = stages[step];
          const result = run?.results[index];
          let state = failure ? "skipped" : "waiting";
          if (active === index) state = "running";
          if (result) state = result.ok ? "passed" : "failed";
          return (
            <li key={stage.name} data-state={state} aria-current={state === "running" ? "step" : undefined}>
              <div className="pipeline-stage-top">
                <span className="pipeline-symbol"><Icon name={stage.icon} size={19} /></span>
                <span className="pipeline-stage-state"><i />{state}</span>
              </div>
              <strong>{stage.name}</strong>
              <small>{stage.description}</small>
            </li>
          );
        })}
      </ol>}
      <div className="pipeline-console" role="log" aria-label="Pipeline log">
        {run?.results.length ? (
          <ol>
            {run.results.map((result, index) => {
              const step = run.steps[index];
              const name = run.workflow ? workflowDetails[step].name : stages[step].name;
              return (
                <li key={step} data-state={result.ok ? "passed" : "failed"}>
                  <Icon name={result.ok ? "check" : "close"} size={15} />
                  <strong>{name}</strong>
                  <span>{result.detail}</span>
                </li>
              );
            })}
          </ol>
        ) : (
          <p><Icon name="terminal" size={16} />{starting ? `Starting ${starting}…` : "Pipeline output will appear here."}</p>
        )}
        {run && active === undefined && !failure && !run.steps.includes("verify") && (
          <p><Icon name="activity" size={15} /> Add Verify deployment as the final step to publish a release.</p>
        )}
      </div>
    </section>
  );
}

function Environment({ deployments, draft, traffic, onRollback }: {
  deployments: Deployments;
  draft: Omit<Release, "version">;
  traffic?: TrafficResult;
  onRollback: () => void;
}) {
  const { current, previous, run } = deployments;
  const target = current ?? draft;
  const profileId = target.config.profile;
  const profile = profiles[profileId];
  const { hosts, proxy, workers } = target;
  const regions = regionHealth(profileId, traffic?.outage ?? "none");
  const zones = profile.regions.length * profile.zonesPerRegion;
  const { min, max } = replicaLimits(profileId, hosts);
  const minReplicas = zones * min;
  const maxReplicas = zones * max;

  return (
    <section className="panel pipeline-panel pipeline-environment" aria-labelledby="pipeline-environment-title">
      <header className="pipeline-panel-header">
        <div>
          <h2 id="pipeline-environment-title"><Icon name="cloud" size={21} /> Virtual hosting</h2>
          <p>{current ? profile.label : `${profile.label} · Deployment preview`}</p>
        </div>
        <span className="pipeline-release-status" data-live={Boolean(current)} role="status">
          <i />{current ? `v${current.version} live` : "No live release"}
        </span>
      </header>
      <div className="pipeline-endpoint">
        <Icon name="terminal" size={17} />
        {current ? <code>{endpoint(current)}</code> : <span>Endpoint available after verification</span>}
      </div>
      <div className="pipeline-topology">
        <div className="pipeline-ingress"><Icon name={profile.icon} size={19} /><strong>{profile.ingress}</strong></div>
        {proxy && (
          <div className="workflow-proxy-hop"><Icon name="router" size={16} /> Nginx :{proxy.listenPort || "–"} <Icon name="arrow" size={14} /> App :{proxy.upstreamPort || "–"}</div>
        )}
        <ul className="pipeline-regions" style={{ gridTemplateColumns: `repeat(${regions.length}, minmax(0, 1fr))` }}>
          {regions.map((region) => (
            <li key={region.name} data-health={region.healthy === 0 ? "offline" : region.healthy < region.zones ? "degraded" : "healthy"}>
              <strong>{region.name}</strong>
              <small>{traffic ? `${region.healthy}/${region.zones} available` : region.zones > 1 ? `${region.zones} zones` : "1 host"}</small>
              <div className="pipeline-zone-markers" aria-hidden="true">
                {Array.from({ length: region.zones }, (_, index) => <i key={index} data-online={index < region.healthy} />)}
              </div>
            </li>
          ))}
        </ul>
      </div>
      {hosts && <p className="workflow-host-spec">{hosts.os} · {hosts.vcpus} vCPU · {hosts.memoryGiB} GiB RAM · {hosts.diskGiB} GiB disk per host</p>}
      <dl className="pipeline-metrics pipeline-environment-metrics">
        <div><dt>Replica range</dt><dd>{minReplicas === maxReplicas ? minReplicas : `${minReplicas}–${maxReplicas}`}</dd></div>
        <div><dt>Requests/sec per replica</dt><dd>{replicaCapacity(hosts, workers)}</dd></div>
      </dl>
      {current && previous && (
        <button type="button" className="secondary pipeline-rollback" onClick={onRollback} disabled={runningStage(run) !== undefined}>
          <Icon name="reset" size={16} /> {previous.version < current.version ? "Roll back to" : "Restore"} v{previous.version}
        </button>
      )}
    </section>
  );
}

function TrafficReport({ traffic }: { traffic?: TrafficResult }) {
  if (!traffic) {
    return <div className="pipeline-report pipeline-report-empty"><Icon name="activity" size={23} /><p>The response and capacity metrics appear here after your test.</p></div>;
  }

  const { response } = traffic;
  const statusLabels = { 200: "200 OK", 404: "404 Not Found", 502: "502 Bad Gateway" };
  return (
    <div className="pipeline-report">
      <div className="pipeline-response-heading">
        <code>GET {traffic.path}</code>
        <span data-state={response.status === 200 ? "passed" : "failed"}>{response.status === null ? "No response" : statusLabels[response.status]}</span>
      </div>
      <p>{response.detail}</p>
      <dl className="pipeline-metrics">
        <div><dt>Successful / sec</dt><dd>{formatNumber(traffic.successful)} <small>/ {formatNumber(traffic.rps)}</small></dd></div>
        <div><dt>Ready replicas</dt><dd>{formatNumber(traffic.replicas)}</dd></div>
        <div><dt>Capacity / sec</dt><dd>{formatNumber(traffic.capacity)}</dd></div>
      </dl>
      {traffic.overCapacity > 0 && <p className="pipeline-over-capacity">{formatNumber(traffic.overCapacity)} requests per second exceeded available capacity.</p>}
      {response.body !== undefined && <pre className="pipeline-response-body">{response.body}</pre>}
    </div>
  );
}

export default function PipelinePlayground({ onOpenVisualizer }: { onOpenVisualizer: () => void }) {
  const [config, setConfig] = useState(exampleConfig);
  const [customWorkflow, setCustomWorkflow] = useState(false);
  const [workflow, setWorkflow] = useState<readonly WorkflowStage[]>([]);
  const [settings, setSettings] = useState<WorkflowSettings>(exampleWorkflowSettings);
  const [editing, setEditing] = useState<WorkflowStage>();
  const [deployments, setDeployments] = useState<Deployments>({});
  const [outage, setOutage] = useState<Outage>("none");
  const [requestPath, setRequestPath] = useState<string>();
  const [rate, setRate] = useState("80");
  const [traffic, setTraffic] = useState<TrafficResult>();
  const run = deployments.run;
  const activeStage = runningStage(run);
  const activeStep = activeStage === undefined ? undefined : run?.steps[activeStage];
  const running = activeStage !== undefined;
  const shownRun = customWorkflow === Boolean(run?.workflow) ? run : undefined;
  const draft = {
    config: customWorkflow ? { ...config, servicePort: settings.runtime.port } : config,
    proxy: customWorkflow && workflow.includes("proxy") ? settings.proxy : undefined,
    hosts: customWorkflow && workflow.includes("deploy") ? settings.hosts : undefined,
    workers: customWorkflow ? settings.runtime.workers : undefined,
  };
  const current = deployments.current;
  const path = requestPath ?? current?.config.route ?? exampleConfig.route;
  const firstRegion = current ? profiles[current.config.profile].regions[0] : "";

  useEffect(() => {
    if (!activeStep) return;
    const timer = window.setTimeout(() => setDeployments(advancePipeline), stages[activeStep].duration);
    return () => window.clearTimeout(timer);
  }, [activeStep, run]);

  function updateConfig<Key extends keyof ServiceConfig>(key: Key, value: ServiceConfig[Key]) {
    setConfig((previous) => ({ ...previous, [key]: value }));
  }

  function start() {
    if (customWorkflow && !workflow.length) return;
    setTraffic(undefined);
    setDeployments((previous) => {
      if (runningStage(previous.run) !== undefined) return previous;
      const version = (previous.run?.candidate.version ?? 0) + 1;
      const candidate = { version, ...draft };
      return {
        ...previous,
        run: {
          candidate,
          steps: customWorkflow ? workflow : guidedStages,
          workflow: customWorkflow ? settings : undefined,
          results: [],
        },
      };
    });
  }

  function rollback() {
    setTraffic(undefined);
    setRequestPath(undefined);
    setDeployments((previous) => {
      if (!previous.previous || runningStage(previous.run) !== undefined) return previous;
      return { ...previous, current: previous.previous, previous: previous.current };
    });
  }

  function testTraffic(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!current) return;
    setTraffic(runTraffic(current, path.trim(), Number(rate), outage));
  }

  return (
    <div className="pipeline-playground">
      <div className="intro pipeline-intro">
        <div>
          <h1>CI/CD <em>Playground</em></h1>
          <p>Deploy a virtual service and see how it handles requests, traffic spikes, and outages.</p>
        </div>
        <span className="pipeline-mode"><Icon name="terminal" size={16} /> Browser simulation</span>
      </div>

      <fieldset className="pipeline-scale" disabled={running}>
        <legend>Deployment scale</legend>
        <div className="pipeline-profiles">
          {profileIds.map((profileId) => {
            const profile = profiles[profileId];
            return (
              <label className="pipeline-profile panel" key={profileId}>
                <input type="radio" name="pipeline-profile" value={profileId} checked={config.profile === profileId} onChange={() => updateConfig("profile", profileId)} />
                <span className="pipeline-symbol"><Icon name={profile.icon} size={20} /></span>
                <span><strong>{profile.label}</strong><small>{profile.description}</small></span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <PipelineTimeline
        run={shownRun}
        onRun={start}
        canRun={!customWorkflow || workflow.length > 0}
        options={
          <div className="workflow-mode" role="group" aria-label="Pipeline setup">
            <button className="secondary" type="button" aria-pressed={!customWorkflow} disabled={running} onClick={() => setCustomWorkflow(false)}>Guided pipeline</button>
            <button className="secondary" type="button" aria-pressed={customWorkflow} disabled={running} onClick={() => setCustomWorkflow(true)}><Icon name="pipeline" size={16} /> Custom workflow</button>
          </div>
        }
        editor={customWorkflow ? <WorkflowBuilder
          steps={workflow}
          run={shownRun}
          disabled={running}
          onChange={setWorkflow}
          onEdit={setEditing}
          summaries={{
            deploy: `${settings.hosts.os} · ${settings.hosts.vcpus} vCPU · ${settings.hosts.memoryGiB} GiB RAM`,
            clone: settings.source.branch,
            install: settings.install.command,
            build: `${config.name} · GET ${config.route}`,
            test: `GET ${settings.test.path || config.route} → HTTP ${settings.test.status}`,
            start: `Port ${settings.runtime.port} · ${settings.runtime.workers} ${settings.runtime.workers === 1 ? "worker" : "workers"}`,
            proxy: `:${settings.proxy.listenPort} → :${settings.proxy.upstreamPort}`,
            verify: `GET ${config.healthPath} · port ${config.healthPort}`,
          }}
        /> : undefined}
      />

      {editing && <WorkflowSettingsDialog
        initialStep={editing}
        steps={workflow}
        initialDraft={{ config, settings }}
        onClose={() => setEditing(undefined)}
        onSave={(draft) => {
          setConfig(draft.config);
          setSettings(draft.settings);
          setEditing(undefined);
        }}
      />}

      <div className="pipeline-workbench">
        <section className="panel pipeline-panel" aria-labelledby="pipeline-config-title">
          <header className="pipeline-panel-header">
            <div>
              <h2 id="pipeline-config-title"><Icon name="settings" size={19} /> Service configuration</h2>
              <p>Changes apply on the next pipeline run.</p>
            </div>
          </header>
          <fieldset className="pipeline-fields" aria-label="Service configuration" disabled={running}>
            <label>Service name<input value={config.name} maxLength={40} onChange={(event) => updateConfig("name", event.target.value)} spellCheck={false} /></label>
            <label>Response format
              <select value={config.format} onChange={(event) => updateConfig("format", event.target.value === "text" ? "text" : "json")}>
                <option value="json">JSON</option><option value="text">Plain text</option>
              </select>
            </label>
            <label>Service route<input value={config.route} maxLength={90} onChange={(event) => updateConfig("route", event.target.value)} spellCheck={false} /></label>
            <label>{customWorkflow ? "App port" : "Service port"}<input value={draft.config.servicePort} maxLength={5} inputMode="numeric" onChange={(event) => {
              const port = event.target.value;
              if (customWorkflow) setSettings((previous) => ({ ...previous, runtime: { ...previous.runtime, port } }));
              else updateConfig("servicePort", port);
            }} /></label>
            <label>Health check path<input value={config.healthPath} maxLength={90} onChange={(event) => updateConfig("healthPath", event.target.value)} spellCheck={false} /></label>
            <label>Health check port<input value={config.healthPort} maxLength={5} inputMode="numeric" onChange={(event) => updateConfig("healthPort", event.target.value)} /></label>
            <label className="pipeline-field-wide">Response body<textarea rows={4} value={config.body} maxLength={1600} onChange={(event) => updateConfig("body", event.target.value)} spellCheck={false} /></label>
            <button type="button" className="secondary pipeline-field-wide pipeline-scenario" onClick={() => updateConfig("healthPort", Number(draft.proxy?.listenPort ?? draft.config.servicePort) === 8443 ? "443" : "8443")}>
              Simulate a port mismatch
            </button>
          </fieldset>
        </section>

        <Environment deployments={deployments} draft={draft} traffic={traffic} onRollback={rollback} />
      </div>

      <section className="panel pipeline-panel" aria-labelledby="pipeline-traffic-title">
        <header className="pipeline-panel-header">
          <div>
            <h2 id="pipeline-traffic-title"><Icon name="activity" size={19} /> Test deployed service</h2>
            <p>{current ? `Send simulated HTTPS requests to release v${current.version}.` : "Verify a release to unlock request and load testing."}</p>
          </div>
          <button type="button" className="secondary pipeline-trace" onClick={onOpenVisualizer}>
            View HTTPS flow <Icon name="arrow" size={16} />
          </button>
        </header>
        <div className="pipeline-traffic">
          <form onSubmit={testTraffic}>
            <fieldset className="pipeline-fields" aria-label="Traffic test settings" disabled={!current}>
              <label className="pipeline-field-wide">GET path<input value={path} onChange={(event) => setRequestPath(event.target.value)} maxLength={90} required spellCheck={false} /></label>
              <label className="pipeline-field-wide">Requests per second<input type="number" min={1} max={50000} step={1} value={rate} onChange={(event) => setRate(event.target.value)} required /></label>
              <label className="pipeline-field-wide">Simulated outage
                <select value={outage} onChange={(event) => setOutage(event.target.value as Outage)}>
                  <option value="none">None</option>
                  <option value="zone">{current?.config.profile === "single" ? "Stop the host" : `Lose one zone in ${firstRegion}`}</option>
                  <option value="region">{current?.config.profile === "single" ? "Disconnect the lab" : `Lose the ${firstRegion} region`}</option>
                </select>
              </label>
              <button type="submit" className="primary pipeline-traffic-button"><Icon name="play" size={15} /> Run traffic test</button>
            </fieldset>
          </form>
          <div role="status" className="pipeline-traffic-result"><TrafficReport traffic={traffic} /></div>
        </div>
      </section>
    </div>
  );
}
