"use client";

import React from "react";
import { Volume2, VolumeX } from "lucide-react";
import type { GraphParams, StructuredAction } from "@/types/shikshavoice";
import {
  computeGraphProperties,
  evaluateYForX,
} from "@/lib/mathematics/graphEngine";
import { formatNum } from "@/lib/mathematics/geometryEngine";

interface GraphLabProps {
  graph: GraphParams;
  highContrast: boolean;
  onAction: (action: StructuredAction) => void;
  onStopSound: () => void;
}

export function GraphLab({
  graph,
  highContrast,
  onAction,
  onStopSound,
}: GraphLabProps) {
  const props = computeGraphProperties(graph);

  // Coordinate plane from -6..6 on X and -10..10 on Y mapped to 400x300 SVG
  const width = 400;
  const height = 300;
  const minX = -6;
  const maxX = 6;
  const ySpan = Math.max(10, Math.abs(props.yIntercept) + 4);
  const minY = -ySpan;
  const maxY = ySpan;

  const toSvgX = (x: number) => ((x - minX) / (maxX - minX)) * width;
  const toSvgY = (y: number) => height - ((y - minY) / (maxY - minY)) * height;

  const x1 = minX;
  const y1 = evaluateYForX(graph, x1);
  const x2 = maxX;
  const y2 = evaluateYForX(graph, x2);

  const lineColor = highContrast ? "#000000" : "#164E3C";
  const accentColor = highContrast ? "#B91C1C" : "#368B78";

  return (
    <section
      aria-labelledby="graph-lab-heading"
      className="rounded-3xl border border-forest/15 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="graph-lab-heading" className="text-xl font-bold text-ink">
            Graph Lab: Linear Relationships
          </h2>
          <p className="text-sm font-semibold text-forest">
            Equation: {props.equationText}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onAction({ action: "SONIFY_GRAPH" })}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-white hover:bg-forest-dark focus:outline-none focus:ring-2 focus:ring-forest"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            Play Graph Sound
          </button>
          <button
            type="button"
            onClick={onStopSound}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-forest/30 bg-sage-soft px-3 py-2 text-sm font-semibold text-ink hover:bg-forest/10 focus:outline-none focus:ring-2 focus:ring-forest"
          >
            <VolumeX className="h-4 w-4" aria-hidden="true" />
            Stop Sound
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-labelledby="graph-svg-title graph-svg-desc"
            className="w-full rounded-xl border border-forest/15 bg-canvas"
          >
            <title id="graph-svg-title">
              Linear graph of {props.equationText}
            </title>
            <desc id="graph-svg-desc">
              A coordinate plane showing {props.equationText}. The slope is{" "}
              {formatNum(props.slope)} ({props.direction}). The y-intercept is{" "}
              {formatNum(props.yIntercept)}.{" "}
              {props.xIntercept !== null
                ? `The x-intercept is ${formatNum(props.xIntercept)}.`
                : "There is no unique x-intercept."}
            </desc>

            {/* Grid lines */}
            {[-4, -2, 0, 2, 4].map((gx) => (
              <line
                key={`gx-${gx}`}
                x1={toSvgX(gx)}
                y1={0}
                x2={toSvgX(gx)}
                y2={height}
                stroke="#164E3C"
                strokeOpacity={gx === 0 ? 0.5 : 0.1}
                strokeWidth={gx === 0 ? 2 : 1}
              />
            ))}
            {[-8, -4, 0, 4, 8].map((gy) => (
              <line
                key={`gy-${gy}`}
                x1={0}
                y1={toSvgY(gy)}
                x2={width}
                y2={toSvgY(gy)}
                stroke="#164E3C"
                strokeOpacity={gy === 0 ? 0.5 : 0.1}
                strokeWidth={gy === 0 ? 2 : 1}
              />
            ))}

            {/* Axis labels */}
            <text
              x={width - 14}
              y={toSvgY(0) - 6}
              className="fill-ink text-xs font-bold"
            >
              x
            </text>
            <text
              x={toSvgX(0) + 8}
              y={14}
              className="fill-ink text-xs font-bold"
            >
              y
            </text>

            {/* Linear line */}
            <line
              x1={toSvgX(x1)}
              y1={toSvgY(y1)}
              x2={toSvgX(x2)}
              y2={toSvgY(y2)}
              stroke={lineColor}
              strokeWidth="3"
            />

            {/* Y-intercept marker */}
            {props.yIntercept >= minY && props.yIntercept <= maxY && (
              <g>
                <circle
                  cx={toSvgX(0)}
                  cy={toSvgY(props.yIntercept)}
                  r={6}
                  fill={accentColor}
                />
                <text
                  x={toSvgX(0) + 10}
                  y={toSvgY(props.yIntercept) - 6}
                  className="fill-ink text-xs font-semibold"
                >
                  (0, {formatNum(props.yIntercept)})
                </text>
              </g>
            )}

            {/* X-intercept marker */}
            {props.xIntercept !== null &&
              props.xIntercept >= minX &&
              props.xIntercept <= maxX && (
                <circle
                  cx={toSvgX(props.xIntercept)}
                  cy={toSvgY(0)}
                  r={5}
                  fill={lineColor}
                />
              )}
          </svg>
        </div>

        <div className="flex flex-col justify-between gap-4 lg:col-span-2">
          <div className="rounded-2xl border border-black/[0.08] bg-[#FAF9F5] p-5">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-forest">
              Verified Graph Properties
            </h3>
            <dl className="grid grid-cols-2 gap-2.5 text-sm">
              <div className="col-span-2 rounded-xl border border-forest/20 bg-sage-soft/70 p-3">
                <dt className="text-xs font-medium text-forest">Equation</dt>
                <dd className="mt-0.5 font-extrabold tabular-nums text-forest">
                  {props.equationText}
                </dd>
              </div>
              <div className="rounded-xl border border-black/[0.06] bg-white p-3">
                <dt className="text-xs text-ink/65">Slope (m)</dt>
                <dd className="mt-0.5 font-bold tabular-nums text-ink">
                  {formatNum(props.slope)}
                </dd>
              </div>
              <div className="rounded-xl border border-black/[0.06] bg-white p-3">
                <dt className="text-xs text-ink/65">Direction</dt>
                <dd className="mt-0.5 font-bold capitalize text-forest">
                  {props.direction}
                </dd>
              </div>
              <div className="rounded-xl border border-black/[0.06] bg-white p-3">
                <dt className="text-xs text-ink/65">y-intercept</dt>
                <dd className="mt-0.5 font-bold tabular-nums text-ink">
                  {formatNum(props.yIntercept)}
                </dd>
              </div>
              <div className="rounded-xl border border-black/[0.06] bg-white p-3">
                <dt className="text-xs text-ink/65">x-intercept</dt>
                <dd className="mt-0.5 font-bold tabular-nums text-ink">
                  {props.xIntercept !== null
                    ? formatNum(props.xIntercept)
                    : props.xInterceptType === "all_x"
                      ? "All x"
                      : "None"}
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
                  target: "graph",
                  parameter: "slope",
                  operation: "set",
                  value: -3,
                })
              }
              className="min-h-[44px] flex-1 rounded-lg border border-forest/30 bg-sage-soft px-3 py-2 text-sm font-semibold text-ink hover:bg-forest/10 focus:outline-none focus:ring-2 focus:ring-forest"
            >
              Try Slope -3
            </button>
            <button
              type="button"
              onClick={() => onAction({ action: "START_ASSESSMENT" })}
              className="min-h-[44px] flex-1 rounded-lg bg-forest px-3 py-2 text-sm font-semibold text-white hover:bg-forest-dark focus:outline-none focus:ring-2 focus:ring-forest"
            >
              Graph Quiz
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
