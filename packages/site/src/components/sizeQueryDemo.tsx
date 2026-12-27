/**
 * The size queries page's live demo: the lightbox in a box you can resize in
 * both directions. Its own JavaScript only runs the controls and reads out
 * what happened. The grid inside lays out from the generated CSS alone, and
 * the readout asks the grid which arrangement it got.
 */
import { useEffect, useRef, useState } from "react";
import { createGridComponent } from "@typed-grid-areas/react";
import { lightbox } from "../lightbox.ts";

const Lightbox = createGridComponent(lightbox);

const WIDTH = { min: 240, max: 900 };
const HEIGHT = { min: 200, max: 640 };

/** Sizes worth seeing. The first and last fit a phone's screen. */
const presets = [
  { label: "Tall", width: 320, height: 560 },
  { label: "Short and wide", width: 660, height: 360 },
  { label: "Short, not wide", width: 420, height: 360 },
  { label: "Small and wide", width: 320, height: 200 },
];

export function SizeQueryDemo() {
  // No width until measured: it starts as wide as the page allows.
  const [width, setWidth] = useState<number>();
  const [height, setHeight] = useState(560);
  const [matches, setMatches] = useState(false);
  const frame = useRef<HTMLDivElement>(null);

  // Follows the box however it's resized: by a slider, a button or its corner.
  useEffect(() => {
    const element = frame.current;
    if (element === null) return;
    const grid = element.querySelector("[data-grid-id]")!;
    const observer = new ResizeObserver(([entry]) => {
      if (entry === undefined) return;
      setWidth(Math.round(entry.contentRect.width));
      setHeight(Math.round(entry.contentRect.height));
      setMatches(getComputedStyle(grid).gridTemplateAreas === '"chrome stage"');
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const measured = width ?? 0;
  const ratio = measured / height;

  return (
    <div className="not-content tga-playground tga-size-demo" data-size-demo>
      <div className="tga-playground-controls">
        <Slider label="Width" range={WIDTH} value={measured} onChange={setWidth} />
        <Slider label="Height" range={HEIGHT} value={height} onChange={setHeight} />
      </div>
      <div className="tga-playground-controls">
        {presets.map(preset => (
          <button
            key={preset.label}
            type="button"
            aria-pressed={preset.width === width && preset.height === height}
            onClick={() => {
              setWidth(preset.width);
              setHeight(preset.height);
            }}
          >
            {preset.label}
          </button>
        ))}
      </div>
      <div className="tga-size-readout" data-matches={matches}>
        <p role="status">
          {matches ? (
            <>
              <code>landscapeCompact</code> matches: side by side
            </>
          ) : (
            <>No size query matches: stacked</>
          )}
        </p>
        {width !== undefined && (
          <ul>
            <Term met={height <= 500} query="max-height: 500px" now={`${height}px`} />
            {/* Rounded down, so a ratio just short of 1.5 never reads as 1.50. */}
            <Term
              met={ratio >= 1.5}
              query="min-aspect-ratio: 3/2"
              now={(Math.floor(ratio * 100) / 100).toFixed(2)}
            />
          </ul>
        )}
      </div>
      {/* Scrolls sideways when the box is wider than the screen. */}
      <div className="tga-playground-stage">
        <div
          ref={frame}
          className="tga-playground-frame tga-size-frame"
          data-size-frame
          style={{ width: width ?? "min(660px, 100%)", height }}
        >
          <Lightbox className="tga-lightbox">
            <Lightbox.stage className="tga-lightbox-stage">Photo</Lightbox.stage>
            <Lightbox.chrome className="tga-lightbox-chrome">
              <strong>Harbour at dusk</strong>
              <span>3 of 12</span>
              <span className="tga-lightbox-actions">
                <span>←</span>
                <span>→</span>
                <span>✕</span>
              </span>
            </Lightbox.chrome>
          </Lightbox>
        </div>
      </div>
    </div>
  );
}

function Slider({
  label,
  range,
  value,
  onChange,
}: {
  label: string;
  range: { min: number; max: number };
  value: number;
  onChange(value: number): void;
}) {
  return (
    <label className="tga-playground-width">
      {label}
      <input
        type="range"
        min={range.min}
        max={range.max}
        value={value}
        onChange={event => onChange(Number(event.target.value))}
      />
      <output>{value}px</output>
    </label>
  );
}

/** One half of the query, and whether the box meets it now. */
function Term({ met, query, now }: { met: boolean; query: string; now: string }) {
  return (
    <li data-met={met}>
      {met ? "✓" : "✗"} <code>({query})</code>: now {now}
    </li>
  );
}
