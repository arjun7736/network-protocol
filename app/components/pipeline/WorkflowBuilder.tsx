import { useState, type Dispatch, type DragEvent, type SetStateAction } from "react";
import Icon from "../Icon";
import { runningStage, stages, workflowDetails, workflowStages, type PipelineRun, type WorkflowStage } from "./simulation";

const stepMime = "application/x-protocol-lab-workflow-step";

export default function WorkflowBuilder({ steps, disabled, run, summaries, onChange, onEdit }: {
  steps: readonly WorkflowStage[];
  disabled: boolean;
  run?: PipelineRun;
  summaries: Record<WorkflowStage, string>;
  onChange: Dispatch<SetStateAction<readonly WorkflowStage[]>>;
  onEdit: (step: WorkflowStage) => void;
}) {
  const [dropSlot, setDropSlot] = useState<number>();
  const matchingRun = run?.steps === steps ? run : undefined;
  const active = runningStage(matchingRun);

  function place(step: WorkflowStage, before?: WorkflowStage) {
    if (step === before) return;
    const added = !steps.includes(step);
    onChange((previous) => {
      const next = previous.filter((item) => item !== step);
      const index = before ? next.indexOf(before) : next.length;
      if (index < 0) return previous;
      next.splice(index, 0, step);
      return next;
    });
    if (added) onEdit(step);
  }

  function startDrag(event: DragEvent, step: WorkflowStage, effect: "copy" | "move") {
    event.dataTransfer.setData(stepMime, step);
    event.dataTransfer.effectAllowed = effect;
  }

  function allowDrop(event: DragEvent, index: number) {
    if (disabled || !event.dataTransfer.types.includes(stepMime)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = event.dataTransfer.effectAllowed === "move" ? "move" : "copy";
    setDropSlot(index);
  }

  function drop(event: DragEvent, index: number) {
    if (disabled || !event.dataTransfer.types.includes(stepMime)) return;
    event.preventDefault();
    const step = workflowStages.find((item) => item === event.dataTransfer.getData(stepMime));
    if (step) place(step, steps[index]);
    setDropSlot(undefined);
  }

  function slotAt(event: DragEvent<HTMLLIElement>, index: number) {
    const { top, height } = event.currentTarget.getBoundingClientRect();
    return index + Number(event.clientY >= top + height / 2);
  }

  return (
    <div className="workflow-builder">
      <aside className="workflow-catalog" aria-labelledby="workflow-catalog-title">
        <h3 id="workflow-catalog-title">Components</h3>
        <p>Drop or select a component to add and configure it.</p>
        <div className="workflow-catalog-items">
          {workflowStages.map((step) => {
            const added = steps.includes(step);
            const { name, command } = workflowDetails[step];
            return (
              <button
                className="workflow-component"
                type="button"
                aria-label={`Add ${name}`}
                key={step}
                disabled={disabled || added}
                draggable={!disabled && !added}
                onClick={() => place(step)}
                onDragStart={(event) => startDrag(event, step, "copy")}
                onDragEnd={() => setDropSlot(undefined)}
              >
                <span className="pipeline-symbol"><Icon name={stages[step].icon} size={17} /></span>
                <span><strong>{name}</strong><code>{command}</code></span>
                <Icon name={added ? "check" : "plus"} size={15} />
              </button>
            );
          })}
        </div>
      </aside>

      <section className="workflow-canvas" aria-labelledby="workflow-canvas-title">
        <header className="workflow-canvas-header">
          <div>
            <h3 id="workflow-canvas-title">Hosting workflow</h3>
            <p>Steps run from top to bottom.</p>
          </div>
          <div className="workflow-actions">
            <button className="secondary" type="button" disabled={disabled} onClick={() => onChange(workflowStages)}>
              Load example workflow
            </button>
            {steps.length > 0 && <>
              <button className="secondary" type="button" disabled={disabled} onClick={() => onEdit(steps[0])}>Edit all steps</button>
              <button className="secondary" type="button" disabled={disabled} onClick={() => onChange([])}>Clear steps</button>
            </>}
          </div>
        </header>
        <div
          className="workflow-board"
          onDragLeave={(event) => {
            if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDropSlot(undefined);
          }}
        >
          <ol aria-label="Workflow step order" className="workflow-sequence">
            {steps.map((step, index) => {
              const { name } = workflowDetails[step];
              const result = matchingRun?.results[index];
              let state = "waiting";
              if (active === index) state = "running";
              if (result) state = result.ok ? "passed" : "failed";
              return (
                <li
                  key={step}
                  className="workflow-step"
                  data-state={state}
                  data-drop-before={dropSlot === index}
                  aria-current={state === "running" ? "step" : undefined}
                  draggable={!disabled}
                  onDragStart={(event) => startDrag(event, step, "move")}
                  onDragEnd={() => setDropSlot(undefined)}
                  onDragOver={(event) => allowDrop(event, slotAt(event, index))}
                  onDrop={(event) => drop(event, slotAt(event, index))}
                >
                  <Icon name="grip" size={17} />
                  <span className="workflow-step-order" aria-hidden="true">{index + 1}</span>
                  <span className="pipeline-symbol"><Icon name={stages[step].icon} size={17} /></span>
                  <span className="workflow-step-name"><strong>{name}</strong><code>{summaries[step]}</code></span>
                  {state !== "waiting" && <span className="pipeline-stage-state"><i />{state}</span>}
                  <div className="workflow-step-controls">
                    <button type="button" id={`workflow-edit-${step}`} className="secondary workflow-edit" aria-label={`Edit ${name}`} title="Edit settings" disabled={disabled} onClick={() => onEdit(step)}><Icon name="settings" size={15} /><span>Edit</span></button>
                    <button type="button" className="secondary workflow-move-up" aria-label={`Move ${name} earlier`} title="Move earlier" disabled={disabled || index === 0} onClick={() => place(step, steps[index - 1])}><Icon name="chevron" size={15} /></button>
                    <button type="button" className="secondary workflow-move-down" aria-label={`Move ${name} later`} title="Move later" disabled={disabled || index === steps.length - 1} onClick={() => place(step, steps[index + 2])}><Icon name="chevron" size={15} /></button>
                    <button type="button" className="secondary" aria-label={`Remove ${name}`} title="Remove step" disabled={disabled} onClick={() => onChange((previous) => previous.filter((item) => item !== step))}><Icon name="close" size={15} /></button>
                  </div>
                </li>
              );
            })}
          </ol>
          <div
            className="workflow-drop-target"
            data-drop-before={dropSlot === steps.length}
            onDragOver={(event) => allowDrop(event, steps.length)}
            onDrop={(event) => drop(event, steps.length)}
          >
            <Icon name="plus" size={18} /> {steps.length ? "Drop to add at the end" : "Drop your first step here"}
          </div>
        </div>
      </section>
    </div>
  );
}
