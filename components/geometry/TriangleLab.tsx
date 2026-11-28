"use client";

import React from "react";
import type {
  SpatialCursor,
  StructuredAction,
  TriangleParams,
} from "@/types/shikshavoice";
import {
  computeTriangleProperties,
  formatNum,
} from "@/lib/mathematics/geometryEngine";

interface TriangleLabProps {
  triangle: TriangleParams;
  cursor: SpatialCursor;
  highContrast: boolean;
  onAction: (action: StructuredAction) => void;
}

export function TriangleLab({
  triangle,
  cursor,
  highContrast,
  onAction,
}: TriangleLabProps) {
  const props = computeTriangleProperties(triangle);

  // Scale triangle proportionally inside a 420x300 SVG viewport
  const padX = 64;
  const padY = 48;
  const maxW = 420 - padX * 2;
  const maxH = 300 - padY * 2;
  const scale = Math.min(maxW / Math.max(props.ab, 1), maxH / Math.max(props.bc, 1));

  const ax = padX;
  const ay = 300 - padY;
  const drawW = Math.max(24, props.ab * scale);
  const drawH = Math.max(24, props.bc * scale);
  const bx = padX + drawW;
  const by = ay;
  const cx = bx;
  const cy = ay - drawH;

  const rightAngleSize = Math.min(18, drawW * 0.25, drawH * 0.25);

  const strokeColor = highContrast ? "#000000" : "#164E3C";
  const fillColor = highContrast ? "rgba(0,0,0,0.06)" : "rgba(54,139,120,0.12)";
  const highlightColor = highContrast ? "#B91C1C" : "#D97706";

  const cursorLabel = cursor.replace("_", " ");

  return (
    <section
      aria-labelledby="geometry-lab-heading"
      className="rounded-3xl border border-forest/15 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="geometry-lab-heading"
            className="text-xl font-bold text-ink"
          >
            Geometry Lab: Right-Angled Triangle ABC
          </h2>
          <p className="text-sm text-ink/75">
            Virtual Spatial Cursor:{" "}
            <span className="font-semibold text-forest">{cursorLabel}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Vertex navigation">
          {(["A", "B", "C"] as const).map((pt) => {
            const active = cursor === `VERTEX_${pt}`;
            return (
              <button
                key={pt}
                type="button"
                onClick={() =>
                  onAction({
                    action: "MOVE_CURSOR",
                    cursor: `VERTEX_${pt}`,
                    target: `point_${pt.toLowerCase()}` as
                      | "point_a"
                      | "point_b"
                      | "point_c",
                  })
                }
                aria-pressed={active}
                className={`min-h-[44px] rounded-lg px-3.5 py-2 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-forest ${
                  active
                    ? "bg-forest text-white"
                    : "border border-forest/30 bg-sage-soft text-ink hover:bg-forest/10"
                }`}
              >
                Point {pt}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <svg
            viewBox="0 0 420 300"
            role="img"
            aria-labelledby="triangle-svg-title triangle-svg-desc"
            className="w-full rounded-xl border border-forest/15 bg-canvas"
          >
            <title id="triangle-svg-title">
              Right-angled triangle ABC with base {formatNum(props.ab)} and height{" "}
              {formatNum(props.bc)}
            </title>
            <desc id="triangle-svg-desc">
              Point A is at (0, 0). Point B is at ({formatNum(props.ab)}, 0) with a
              90 degree angle. Point C is at ({formatNum(props.ab)},{" "}
              {formatNum(props.bc)}). Hypotenuse AC is {formatNum(props.ac)} units.
              Area is {formatNum(props.area)} square units.
            </desc>

            {/* Subtle grid */}
            <defs>
              <pattern
                id="tri-grid"
                width="24"
                height="24"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 24 0 L 0 0 0 24"
                  fill="none"
                  stroke="#164E3C"
                  strokeOpacity="0.08"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="420" height="300" fill="url(#tri-grid)" />

            {/* Triangle polygon */}
            <polygon
              points={`${ax},${ay} ${bx},${by} ${cx},${cy}`}
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="3"
              strokeLinejoin="round"
            />

            {/* Right-angle indicator at B */}
            <polyline
              points={`${bx - rightAngleSize},${by} ${bx - rightAngleSize},${by - rightAngleSize} ${bx},${by - rightAngleSize}`}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2"
            />

            {/* Side labels */}
            <text
              x={(ax + bx) / 2}
              y={ay + 24}
              textAnchor="middle"
              className="fill-ink text-xs font-semibold"
            >
              AB = {formatNum(props.ab)}
            </text>
            <text
              x={bx + 12}
              y={(by + cy) / 2}
              textAnchor="start"
              className="fill-ink text-xs font-semibold"
            >
              BC = {formatNum(props.bc)}
            </text>
            <text
              x={(ax + cx) / 2 - 14}
              y={(ay + cy) / 2 - 8}
              textAnchor="end"
              className="fill-ink text-xs font-semibold"
            >
              AC = {formatNum(props.ac)}
            </text>

            {/* Vertices */}
            {[
              { id: "VERTEX_A", label: "A", x: ax, y: ay, dx: -16, dy: 6, coord: props.A },
              { id: "VERTEX_B", label: "B", x: bx, y: by, dx: 14, dy: 18, coord: props.B },
              { id: "VERTEX_C", label: "C", x: cx, y: cy, dx: 12, dy: -8, coord: props.C },
            ].map((v) => {
              const isCursor = cursor === v.id;
              return (
                <g key={v.id}>
                  {isCursor && (
                    <circle
                      cx={v.x}
                      cy={v.y}
                      r={14}
                      fill="none"
                      stroke={highlightColor}
                      strokeWidth="3"
                      strokeDasharray="4 2"
                    />
                  )}
                  <circle
                    cx={v.x}
                    cy={v.y}
                    r={isCursor ? 7 : 5}
                    fill={isCursor ? highlightColor : strokeColor}
                  />
                  <text
                    x={v.x + v.dx}
                    y={v.y + v.dy}
                    className="fill-ink text-sm font-bold"
                  >
                    {v.label} ({formatNum(v.coord[0])},{formatNum(v.coord[1])})
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Accessible mathematical properties table */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-2">
          <div className="rounded-2xl border border-black/[0.08] bg-[#FAF9F5] p-5">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-forest">
              Verified Mathematical State
            </h3>
            <dl className="grid grid-cols-2 gap-2.5 text-sm">
              <div className="rounded-xl border border-black/[0.06] bg-white p-3">
                <dt className="text-xs text-ink/65">Base (AB)</dt>
                <dd className="mt-0.5 font-bold tabular-nums text-ink">
                  {formatNum(props.ab)} u
                </dd>
              </div>
              <div className="rounded-xl border border-black/[0.06] bg-white p-3">
                <dt className="text-xs text-ink/65">Height (BC)</dt>
                <dd className="mt-0.5 font-bold tabular-nums text-ink">
                  {formatNum(props.bc)} u
                </dd>
              </div>
              <div className="rounded-xl border border-black/[0.06] bg-white p-3">
                <dt className="text-xs text-ink/65">Hypotenuse (AC)</dt>
                <dd className="mt-0.5 font-bold tabular-nums text-ink">
                  {formatNum(props.ac)} u
                </dd>
              </div>
              <div className="rounded-xl border border-black/[0.06] bg-white p-3">
                <dt className="text-xs text-ink/65">Angle at B</dt>
                <dd className="mt-0.5 font-bold tabular-nums text-ink">90°</dd>
              </div>
              <div className="rounded-xl border border-forest/20 bg-sage-soft/70 p-3">
                <dt className="text-xs font-medium text-forest">Area</dt>
                <dd className="mt-0.5 font-extrabold tabular-nums text-forest">
                  {formatNum(props.area)} sq u
                </dd>
              </div>
              <div className="rounded-xl border border-black/[0.06] bg-white p-3">
                <dt className="text-xs text-ink/65">Perimeter</dt>
                <dd className="mt-0.5 font-bold tabular-nums text-ink">
                  {formatNum(props.perimeter)} u
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                onAction({
                  action: "MODIFY_PARAMETER",
                  target: "triangle",
                  parameter: "height",
                  operation: "multiply",
                  value: 2,
                  preserve: ["base"],
                })
              }
              className="min-h-[44px] flex-1 rounded-lg border border-forest/30 bg-sage-soft px-3 py-2 text-sm font-semibold text-ink hover:bg-forest/10 focus:outline-none focus:ring-2 focus:ring-forest"
            >
              Double Height
            </button>
            <button
              type="button"
              onClick={() => onAction({ action: "START_ASSESSMENT" })}
              className="min-h-[44px] flex-1 rounded-lg bg-forest px-3 py-2 text-sm font-semibold text-white hover:bg-forest-dark focus:outline-none focus:ring-2 focus:ring-forest"
            >
              Practice Question
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
