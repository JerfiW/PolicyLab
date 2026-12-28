import { useState } from "react";
import { sample, experiment } from "../scenario/schema";
import { evaluate } from "../scenario/analysis";
import { blank, parseProject, type Project } from "../project";
import { Modal } from "../interface";

export default function Trial({
  create,
  close,
}: {
  create: (p: Project) => void;
  close: () => void;
}) {
  const [starter] = useState(() => sample());
  const [take, set] = useState(starter.options[1].x.uptake);
  const r = {
    ...starter,
    options: starter.options
      .slice(0, 2)
      .map((o, i) => (i ? { ...o, x: { ...o.x, uptake: take } } : o)),
  };
  const result = evaluate(r, 1),
    settings = r.options[1].x;
  const maximum = Math.max(
    r.budget,
    evaluate(
      {
        ...r,
        options: [
          r.options[0],
          { ...r.options[1], x: { ...settings, uptake: 100 } },
        ],
      },
      1,
    ).cost,
  );
  const money = (v: number) =>
    v.toLocaleString("en-US", { maximumFractionDigits: 2 });
  function open() {
    const p = blank("Cash transfer workshop");
    create(
      parseProject({
        ...p,
        illustrative: true,
        experiments: [experiment.parse(r)],
      }),
    );
  }
  return (
    <Modal title="How far will the budget go?" close={close}>
      <div className="trial">
        <p>
          Illustrative cash transfer. Each participating household gets{" "}
          {settings.amount} USD a month for {settings.months} months. Move the
          slider to test a different take-up rate.
        </p>
        <label>
          Share of {money(settings.eligible)} households taking part{" "}
          <b>{take}%</b>
          <input
            type="range"
            min={0}
            max={100}
            value={take}
            aria-label="Workshop take-up"
            aria-valuetext={take + " percent"}
            onChange={(e) => set(e.target.valueAsNumber)}
          />
        </label>
        <div className="trialPlot" aria-live="polite">
          <small>First-year cost in {r.year} USD</small>
          <strong>{money(result.cost)}</strong>
          <div className="trialLine" aria-hidden="true">
            <i style={{ left: (100 * r.budget) / maximum + "%" }} />
            <div
              style={{
                transform: "scaleX(" + result.cost / maximum + ")",
              }}
            />
          </div>
          <span>White line · Budget {money(r.budget)} USD</span>
          <p>
            {money(result.participants)} households /{" "}
            {money(Math.abs(result.remaining))} USD{" "}
            {result.remaining < 0 ? "over budget" : "left"}
          </p>
        </div>
        <p>
          Includes {money(settings.fixed)} USD fixed costs and{" "}
          {settings.overhead}% administration on payments. Assumes no new
          spending at baseline. No household impacts estimated.
        </p>
        <button className="primary" onClick={open}>
          Open in a new simulation project
        </button>
      </div>
    </Modal>
  );
}
