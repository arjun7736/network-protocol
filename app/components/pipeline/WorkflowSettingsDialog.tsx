import { useEffect, useRef, useState, type FormEvent } from "react";
import Icon from "../Icon";
import { profiles, stages, workflowDetails, type Profile, type ServiceConfig, type WorkflowSettings, type WorkflowStage } from "./simulation";

type Draft = { config: ServiceConfig; settings: WorkflowSettings };

const profileIds = Object.keys(profiles) as Profile[];
const operatingSystems = ["Ubuntu", "Debian", "Alpine"] as const;

function NumberField({ label, value, min = 1, max, onChange, placeholder }: {
  label: string;
  value?: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
  placeholder?: string;
}) {
  return (
    <label>{label}
      <input type="number" min={min} max={max} step={1} required={placeholder === undefined} placeholder={placeholder}
        value={value !== undefined && Number.isFinite(value) ? value : ""}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)} />
    </label>
  );
}

export default function WorkflowSettingsDialog({ initialStep, steps, initialDraft, onSave, onClose }: {
  initialStep: WorkflowStage;
  steps: readonly WorkflowStage[];
  initialDraft: Draft;
  onSave: (draft: Draft) => void;
  onClose: () => void;
}) {
  const [step, setStep] = useState(initialStep);
  const [draft, setDraft] = useState(initialDraft);
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const { config, settings } = draft;
  const { hosts, source, install, test, runtime, proxy } = settings;
  const profile = profiles[config.profile];

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const opener = document.activeElement;
    element.showModal();
    element.querySelector<HTMLElement>(".pipeline-fields :is(input, select, textarea)")?.focus();
    return () => {
      element.close();
      if (opener instanceof HTMLElement && opener !== document.body && opener.isConnected && !opener.matches(":disabled")) {
        opener.focus();
      } else {
        document.getElementById(`workflow-edit-${initialStep}`)?.focus();
      }
    };
  }, [initialStep]);

  function updateConfig(patch: Partial<ServiceConfig>) {
    setDraft((previous) => ({ ...previous, config: { ...previous.config, ...patch } }));
  }

  function update<Key extends keyof WorkflowSettings>(key: Key, patch: Partial<WorkflowSettings[Key]>) {
    setDraft((previous) => ({
      ...previous,
      settings: { ...previous.settings, [key]: { ...previous.settings[key], ...patch } },
    }));
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave(draft);
  }

  function renderFields() {
    switch (step) {
      case "deploy":
        return <>
          <label>Deployment scale
            <select value={config.profile} onChange={(event) => updateConfig({ profile: event.target.value as Profile })}>
              {profileIds.map((id) => <option key={id} value={id}>{profiles[id].label}</option>)}
            </select>
          </label>
          <label>Operating system
            <select value={hosts.os} onChange={(event) => update("hosts", { os: event.target.value as typeof hosts.os })}>
              {operatingSystems.map((os) => <option key={os}>{os}</option>)}
            </select>
          </label>
          <NumberField label="vCPUs per host" value={hosts.vcpus} max={64} onChange={(vcpus) => update("hosts", { vcpus })} />
          <NumberField label="RAM per host (GiB)" value={hosts.memoryGiB} max={256} onChange={(memoryGiB) => update("hosts", { memoryGiB })} />
          <NumberField label="Disk per host (GiB)" value={hosts.diskGiB} max={2000} onChange={(diskGiB) => update("hosts", { diskGiB })} />
          {config.profile !== "single" && <>
            <NumberField label="Minimum replicas per zone" value={hosts.minReplicas} max={100} placeholder={String(profile.minReplicasPerZone)} onChange={(value) => update("hosts", { minReplicas: Number.isNaN(value) ? undefined : value })} />
            <NumberField label="Maximum replicas per zone" value={hosts.maxReplicas} max={100} placeholder={String(profile.maxReplicasPerZone)} onChange={(value) => update("hosts", { maxReplicas: Number.isNaN(value) ? undefined : value })} />
            <p className="pipeline-field-wide workflow-setting-note">Leave replica limits blank to use the deployment scale’s defaults.</p>
          </>}
        </>;
      case "clone":
        return <>
          <label className="pipeline-field-wide">Git repository URL<input type="url" required value={source.repository} maxLength={250} spellCheck={false} onChange={(event) => update("source", { repository: event.target.value })} /></label>
          <label className="pipeline-field-wide">Branch<input required value={source.branch} maxLength={80} spellCheck={false} onChange={(event) => update("source", { branch: event.target.value })} /></label>
        </>;
      case "install":
        return <>
          <label className="pipeline-field-wide">Install command
            <select value={install.command} onChange={(event) => update("install", { command: event.target.value === "npm install" ? "npm install" : "npm ci" })}>
              <option>npm ci</option><option>npm install</option>
            </select>
          </label>
          <label className="pipeline-field-wide workflow-check"><input type="checkbox" checked={install.hasLockfile} onChange={(event) => update("install", { hasLockfile: event.target.checked })} /> Repository includes a lockfile</label>
        </>;
      case "build":
        return <>
          <label>Service name<input required value={config.name} maxLength={40} spellCheck={false} onChange={(event) => updateConfig({ name: event.target.value })} /></label>
          <label>Response format<select value={config.format} onChange={(event) => updateConfig({ format: event.target.value === "text" ? "text" : "json" })}><option value="json">JSON</option><option value="text">Plain text</option></select></label>
          <label className="pipeline-field-wide">Service route<input required value={config.route} maxLength={90} spellCheck={false} onChange={(event) => updateConfig({ route: event.target.value })} /></label>
          <label className="pipeline-field-wide">Response body<textarea required rows={5} value={config.body} maxLength={1600} spellCheck={false} onChange={(event) => updateConfig({ body: event.target.value })} /></label>
        </>;
      case "test":
        return <>
          <label>Test request path<input value={test.path} placeholder={config.route} maxLength={90} spellCheck={false} onChange={(event) => update("test", { path: event.target.value })} /></label>
          <label>Expected HTTP status<select value={test.status} onChange={(event) => update("test", { status: event.target.value === "404" ? 404 : 200 })}><option value={200}>200 OK</option><option value={404}>404 Not Found</option></select></label>
          <p className="pipeline-field-wide workflow-setting-note">Leave the path blank to test the service route.</p>
        </>;
      case "start":
        return <>
          <label>App port<input required inputMode="numeric" maxLength={5} value={runtime.port} onChange={(event) => update("runtime", { port: event.target.value })} /></label>
          <NumberField label="Workers per replica" value={runtime.workers} max={64} onChange={(workers) => update("runtime", { workers })} />
          <NumberField label="Required RAM (GiB)" value={runtime.memoryGiB} max={256} onChange={(memoryGiB) => update("runtime", { memoryGiB })} />
          <NumberField label="Required disk (GiB)" value={runtime.diskGiB} max={2000} onChange={(diskGiB) => update("runtime", { diskGiB })} />
        </>;
      case "proxy":
        return <>
          <label>Listener port<input required inputMode="numeric" maxLength={5} value={proxy.listenPort} onChange={(event) => update("proxy", { listenPort: event.target.value })} /></label>
          <label>Upstream port<input required inputMode="numeric" maxLength={5} value={proxy.upstreamPort} onChange={(event) => update("proxy", { upstreamPort: event.target.value })} /></label>
          <code className="workflow-proxy-preview pipeline-field-wide">proxy_pass http://127.0.0.1:{proxy.upstreamPort || "PORT"};</code>
          <p className="pipeline-field-wide workflow-setting-note">The app is configured to listen on port {runtime.port || "–"}.</p>
        </>;
      case "verify":
        return <>
          <label>Health check path<input required value={config.healthPath} maxLength={90} spellCheck={false} onChange={(event) => updateConfig({ healthPath: event.target.value })} /></label>
          <label>Health check port<input required inputMode="numeric" maxLength={5} value={config.healthPort} onChange={(event) => updateConfig({ healthPort: event.target.value })} /></label>
          <p className="pipeline-field-wide workflow-setting-note">The release goes live when the health check returns HTTP 200.</p>
        </>;
    }
  }

  return (
    <dialog ref={dialog} className="workflow-dialog" aria-labelledby="workflow-dialog-title" onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <form ref={form} onSubmit={save}>
        <header className="workflow-dialog-header">
          <span className="pipeline-symbol"><Icon name={stages[step].icon} size={20} /></span>
          <div><h2 id="workflow-dialog-title">{workflowDetails[step].name} settings</h2><p>{workflowDetails[step].command}</p></div>
          <button type="button" className="secondary" aria-label="Close settings" onClick={onClose}><Icon name="close" size={18} /></button>
        </header>
        <div className="workflow-dialog-content">
          {steps.length > 1 && (
            <div className="workflow-dialog-steps" role="group" aria-label="Select a workflow step to edit">
              {steps.map((item) => (
                <button key={item} type="button" className="secondary" aria-pressed={step === item} onClick={() => {
                  if (form.current?.reportValidity()) setStep(item);
                }}>{workflowDetails[item].name}</button>
              ))}
            </div>
          )}
          <div className="pipeline-fields workflow-dialog-fields" key={step}>{renderFields()}</div>
        </div>
        <footer className="workflow-dialog-actions">
          <button type="button" className="secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary"><Icon name="check" size={16} /> Save settings</button>
        </footer>
      </form>
    </dialog>
  );
}
