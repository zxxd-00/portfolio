"use client";
import { useId, useState } from "react";

/*
 * Bell crank load case: a bump at the wheel loads the pull rod, which turns the
 * crank against the damper; the pivot reacts both. Angles are in degrees,
 * counterclockwise from horizontal right. Arm lengths are in inches.
 */
const MASS = 100; // kg, corner load
const PULL_ARM = 1.85;
const DAMPER_ARM = 3.3;

const rad = (d: number) => (d * Math.PI) / 180;
/** Round drawing coordinates so server and browser render identical markup. */
const q = (v: number) => Math.round(v * 100) / 100;
const vec = (deg: number, len: number) => ({ x: Math.cos(rad(deg)) * len, y: Math.sin(rad(deg)) * len });

export function solve(g: number, a: number) {
  const pullRod = (MASS * 9.81 * g) / Math.sin(rad(a));
  const damper = (pullRod * PULL_ARM * Math.sin(rad(30))) / (DAMPER_ARM * Math.sin(rad(45)));
  const fp = vec(a, pullRod);
  const fd = vec(a - 23, damper);
  const r = { x: -(fp.x + fd.x), y: -(fp.y + fd.y) };
  return {
    pullRod,
    damper,
    pivot: Math.hypot(r.x, r.y),
    pullDir: a,
    damperDir: a - 23,
    pivotDir: (Math.atan2(r.y, r.x) * 180) / Math.PI,
    pullHole: vec(a - 30, PULL_ARM),
    damperHole: vec(a + 112, DAMPER_ARM),
  };
}

export const roundN = (f: number) => (Math.round(f / 10) * 10).toLocaleString("en-US");

// Drawing scale. Arrow length is proportional to force, sized so the largest
// pivot reaction in the slider range stays a readable length.
const PX = 58; // px per inch of arm
const MAX_FORCE = solve(5, 20).pivot;
const ARROW = (f: number) => 26 + (f / MAX_FORCE) * 150;
const FONT = 18;
const LINE = 21;
const CHAR = FONT * 0.6; // IBM Plex Mono advance width

type Box = { x: number; y: number; w: number; h: number };
type Label = { lines: [string, string]; box: Box; anchor: "start" | "middle" | "end" };
type Arrow = { from: { x: number; y: number }; to: { x: number; y: number }; dir: number; label: Label; tone: "forest" | "blaze" };

/** Screen coordinates: SVG y grows downward, so flip the math y. */
const screen = (p: { x: number; y: number }) => ({ x: p.x * PX, y: -p.y * PX });

function placeLabel(tip: { x: number; y: number }, dir: number, lines: [string, string]): Label {
  const w = Math.max(...lines.map((l) => l.length)) * CHAR;
  const h = LINE * 2;
  const ux = Math.cos(rad(dir));
  const uy = -Math.sin(rad(dir));
  // Sit just past the arrow tip, on the side the arrow points to.
  const gap = 10;
  const cx = tip.x + ux * gap;
  const cy = tip.y + uy * gap;
  const anchor = ux > 0.35 ? "start" : ux < -0.35 ? "end" : "middle";
  const x = anchor === "start" ? cx : anchor === "end" ? cx - w : cx - w / 2;
  const y = uy > 0.35 ? cy : uy < -0.35 ? cy - h : cy - h / 2;
  return { lines, anchor, box: { x, y, w, h } };
}

const overlaps = (a: Box, b: Box, pad = 4) =>
  a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;

/** Push later labels clear of earlier ones, away from whichever side they mostly overlap. */
function separate(labels: Label[]) {
  for (let i = 1; i < labels.length; i++) {
    for (let guard = 0; guard < 8; guard++) {
      const hit = labels.slice(0, i).find((o) => overlaps(o.box, labels[i].box));
      if (!hit) break;
      const b = labels[i].box;
      b.y = b.y + b.h / 2 >= hit.box.y + hit.box.h / 2 ? hit.box.y + hit.box.h + 6 : hit.box.y - b.h - 6;
    }
  }
}

function layout(g: number, a: number) {
  const s = solve(g, a);
  const pivot = { x: 0, y: 0 };
  const pull = screen(s.pullHole);
  const damp = screen(s.damperHole);
  const tipOf = (from: { x: number; y: number }, dir: number, f: number) => ({
    x: from.x + Math.cos(rad(dir)) * ARROW(f),
    y: from.y - Math.sin(rad(dir)) * ARROW(f),
  });
  const mk = (from: { x: number; y: number }, dir: number, f: number, name: string, tone: Arrow["tone"]): Arrow => {
    const to = tipOf(from, dir, f);
    return { from, to, dir, tone, label: placeLabel(to, dir, [name, `${roundN(f)} N`]) };
  };
  const arrows = [
    mk(pull, s.pullDir, s.pullRod, "Pull rod", "forest"),
    mk(damp, s.damperDir, s.damper, "Damper", "forest"),
    mk(pivot, s.pivotDir, s.pivot, "Pivot", "blaze"),
  ];
  separate(arrows.map((x) => x.label));
  return { s, pivot, pull, damp, arrows };
}

/** One fixed frame that holds every drawing in the slider range, so nothing is cut off and the view never rescales. */
const VIEW = (() => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (b: Box) => {
    x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y);
    x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h);
  };
  for (let a = 20; a <= 60; a++) {
    for (let g = 1; g <= 5.001; g += 0.1) {
      const l = layout(g, a);
      for (const p of [l.pivot, l.pull, l.damp]) add({ x: p.x - 16, y: p.y - 16, w: 32, h: 32 });
      for (const ar of l.arrows) {
        add({ x: ar.to.x - 8, y: ar.to.y - 8, w: 16, h: 16 });
        add(ar.label.box);
      }
    }
  }
  const pad = 12;
  return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 };
})();

function ArrowShape({ ar }: { ar: Arrow }) {
  const color = ar.tone === "blaze" ? "var(--blaze)" : "var(--forest)";
  const ux = Math.cos(rad(ar.dir));
  const uy = -Math.sin(rad(ar.dir));
  const head = 13;
  const base = { x: ar.to.x - ux * head, y: ar.to.y - uy * head };
  const nx = -uy * 6.5;
  const ny = ux * 6.5;
  const { box, lines, anchor } = ar.label;
  const tx = anchor === "start" ? box.x : anchor === "end" ? box.x + box.w : box.x + box.w / 2;
  return (
    <g>
      <line x1={q(ar.from.x)} y1={q(ar.from.y)} x2={q(base.x)} y2={q(base.y)} stroke={color} strokeWidth={3.5} />
      <polygon points={`${q(ar.to.x)},${q(ar.to.y)} ${q(base.x + nx)},${q(base.y + ny)} ${q(base.x - nx)},${q(base.y - ny)}`} fill={color} />
      <text x={q(tx)} y={q(box.y)} textAnchor={anchor} fontSize={FONT} fill="var(--ink)" className="font-mono">
        <tspan x={q(tx)} dy={FONT}>{lines[0]}</tspan>
        <tspan x={q(tx)} dy={LINE} fill={color} fontWeight={600}>{lines[1]}</tspan>
      </text>
    </g>
  );
}

function Slider({ label, value, min, max, step, unit, format, onChange }: {
  label: string; value: number; min: number; max: number; step: number; unit: string;
  format: (v: number) => string; onChange: (v: number) => void;
}) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-ink">{label}</label>
        <output htmlFor={id} className="meta text-ink-soft">{format(value)}{unit}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={`${format(value)}${unit === "°" ? " degrees" : ` ${unit.trim()}`}`}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 h-8 w-full cursor-pointer accent-blaze"
      />
      <div className="meta flex justify-between text-ink-soft" aria-hidden>
        <span>{format(min)}{unit}</span>
        <span>{format(max)}{unit}</span>
      </div>
    </div>
  );
}

export function PivotForces() {
  const [g, setG] = useState(3);
  const [a, setA] = useState(35);
  const { s, pivot, pull, damp, arrows } = layout(g, a);
  const summary = `Pull rod ${roundN(s.pullRod)} N, damper ${roundN(s.damper)} N, pivot ${roundN(s.pivot)} N`;

  return (
    <div>
      <p className="max-w-[62ch]">
        A bump at the wheel loads the pull rod, which turns the bell crank against the damper. The pivot carries both,
        so it sees the highest force. The starting values are my design case: an assumed 3 g bump at max compression.
      </p>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_16rem] lg:items-start">
        <figure className="min-w-0">
          <div className="border border-ink/20 bg-paper-deep/30 p-1.5">
            <svg
              viewBox={`${q(VIEW.x)} ${q(VIEW.y)} ${q(VIEW.w)} ${q(VIEW.h)}`}
              className="block h-auto w-full"
              role="img"
              aria-label={`Bell crank free-body diagram at ${g.toFixed(1)} g and ${a} degrees. ${summary}.`}
            >
              {/* Arms: an ink outline pass, then a paper fill pass so the two arms read as one part. */}
              {[pull, damp].map((p, i) => (
                <line key={`o${i}`} x1={pivot.x} y1={pivot.y} x2={q(p.x)} y2={q(p.y)} stroke="var(--ink)" strokeWidth={30} strokeLinecap="round" />
              ))}
              {[pull, damp].map((p, i) => (
                <line key={`f${i}`} x1={pivot.x} y1={pivot.y} x2={q(p.x)} y2={q(p.y)} stroke="var(--paper-deep)" strokeWidth={26} strokeLinecap="round" />
              ))}
              {[pull, damp].map((p, i) => (
                <circle key={`h${i}`} cx={q(p.x)} cy={q(p.y)} r={6} fill="var(--paper)" stroke="var(--ink)" strokeWidth={2} />
              ))}
              <circle cx={pivot.x} cy={pivot.y} r={8} fill="var(--paper)" stroke="var(--ink)" strokeWidth={2} />
              {arrows.map((ar) => <ArrowShape key={ar.label.lines[0]} ar={ar} />)}
            </svg>
          </div>
          <figcaption className="meta pt-2 text-ink-soft">Drag to change bump load and pull rod angle</figcaption>
        </figure>
        <div className="space-y-6">
          <Slider label="Bump load" value={g} min={1} max={5} step={0.1} unit=" g" format={(v) => v.toFixed(1)} onChange={setG} />
          <Slider label="Pull rod angle" value={a} min={20} max={60} step={1} unit="°" format={(v) => String(v)} onChange={setA} />
          <p className="sr-only" aria-live="polite">{summary}</p>
        </div>
      </div>
    </div>
  );
}
