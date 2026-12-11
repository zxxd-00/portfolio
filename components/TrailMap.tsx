"use client";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

export type Waypoint = {
  slug: string;
  wpt: string;
  elevation: string;
  title: string;
  org: string;
  dates: string;
  role: string;
  summary: string;
  coords: string;
  cover?: string;
  logo?: string;
};

type Pt = { x: number; y: number; bottom: number };

/**
 * The trail drops straight down beside each entry (in its left gutter, clear of
 * the text), then switchbacks across the open ground to the next marker.
 */
function trailPath(points: Pt[], height: number) {
  if (!points.length) return "";
  let d = `M${points[0].x} 0 L${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[i + 1];
    const leave = a.bottom + 16;
    d += ` L${a.x} ${leave}`;
    if (!b) {
      d += ` L${a.x} ${height}`;
      break;
    }
    const arrive = b.y - 28;
    const dy = (arrive - leave) * 0.6;
    d += ` C${a.x} ${leave + dy} ${b.x} ${arrive - dy} ${b.x} ${arrive} L${b.x} ${b.y}`;
  }
  return d;
}

export function TrailMap({ waypoints }: { waypoints: Waypoint[] }) {
  const root = useRef<HTMLOListElement>(null);
  const markers = useRef<(HTMLSpanElement | null)[]>([]);
  const reveal = useRef<SVGPathElement>(null);
  const [geo, setGeo] = useState({ w: 0, h: 0, d: "" });
  const [reached, setReached] = useState(-1);
  const marks = useRef<number[]>([]);

  const measure = useCallback(() => {
    const el = root.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const pts = markers.current.map((m) => {
      const r = m!.getBoundingClientRect();
      const li = m!.parentElement!.getBoundingClientRect();
      return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2, bottom: li.bottom - box.top };
    });
    marks.current = pts.map((p) => p.y);
    setGeo({ w: box.width, h: box.height, d: trailPath(pts, box.height) });
  }, []);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (root.current) ro.observe(root.current);
    return () => ro.disconnect();
  }, [measure]);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = root.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const line = window.innerHeight * 0.62;
      const y = Math.min(Math.max(line - box.top, 0), box.height);
      reveal.current?.style.setProperty("stroke-dashoffset", String(1 - y / Math.max(box.height, 1)));
      let r = -1;
      marks.current.forEach((m, i) => { if (m <= y) r = i; });
      setReached(r);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [geo]);

  return (
    <div className="relative">
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-visible"
        width={geo.w}
        height={geo.h}
        viewBox={`0 0 ${geo.w || 1} ${geo.h || 1}`}
      >
        <defs>
          <mask id="trail-mask" maskUnits="userSpaceOnUse" x={-20} y={-20} width={geo.w + 40} height={geo.h + 40}>
            <path
              ref={reveal}
              d={geo.d}
              fill="none"
              stroke="#fff"
              strokeWidth={10}
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={1}
              style={{ transition: "stroke-dashoffset 120ms linear" }}
            />
          </mask>
        </defs>
        {/* Unwalked trail: faint dotted survey line. */}
        <path d={geo.d} fill="none" stroke="var(--contour-soft)" strokeWidth={1.2} strokeDasharray="1.5 6" strokeLinecap="round" />
        {/* Walked trail: blaze dashes revealed by scroll. */}
        <path d={geo.d} fill="none" stroke="var(--blaze)" strokeWidth={2.4} strokeDasharray="9 7" mask="url(#trail-mask)" />
      </svg>

      <ol ref={root} className="relative space-y-28 pt-16 pb-24 sm:space-y-36">
        {waypoints.map((w, i) => {
          const right = i % 2 === 1;
          const isReached = i <= reached;
          return (
            <li key={w.slug} id={w.slug} className={`relative scroll-mt-24 pl-10 md:w-[52%] md:pl-12 ${right ? "md:ml-[44%]" : "md:ml-[4%]"}`}>
              <span
                ref={(el) => { markers.current[i] = el; }}
                aria-hidden
                className={`absolute top-6 left-0 h-6 w-3.5 border-[1.5px] transition-colors duration-500 ${
                  isReached ? "border-ink bg-blaze" : "border-blaze bg-paper"
                }`}
              />
              {/* The whole entry is one link, framed like a card so it reads as clickable. */}
              <Link
                href={`/projects/${w.slug}`}
                className="group block border border-ink/20 bg-paper/80 p-5 transition-[border-color,background-color,box-shadow] hover:border-ink hover:bg-paper hover:shadow-[6px_6px_0_var(--color-forest)] focus-visible:border-ink sm:p-6"
              >
                <span className="flex items-start justify-between gap-4">
                  <span className="meta whitespace-nowrap text-ink-soft">
                    WPT {w.wpt} · EL. {w.elevation} FT
                    <span className="block">{w.dates}</span>
                  </span>
                  {w.logo && <img src={w.logo} alt={w.org} loading="lazy" className="h-7 w-auto max-w-[5rem] shrink-0 object-contain sm:h-10 sm:max-w-[7rem]" />}
                </span>
                <h3 className="font-display mt-3 text-[clamp(2.1rem,4.6vw,3.3rem)] text-forest group-hover:text-ink">{w.title}</h3>
                <span className="mt-1 block text-ink-soft">
                  {w.org} · {w.role}
                </span>
                <span className="mt-4 block max-w-[58ch]">{w.summary}</span>
                {w.cover && (
                  // Fixed frame, whole image shown and centered: portrait and landscape covers are never cropped.
                  <span className="mt-6 flex aspect-[16/10] w-full items-center justify-center overflow-hidden border border-ink/15 bg-paper-deep/40 p-2">
                    <img src={w.cover} alt="" loading="lazy" className="max-h-full max-w-full object-contain transition-transform duration-500 group-hover:scale-[1.03]" />
                  </span>
                )}
                <span className="mt-6 inline-flex items-center gap-3 border-[1.5px] border-forest bg-forest px-5 py-2.5 font-medium text-paper transition-colors group-hover:border-ink group-hover:bg-ink">
                  View Project
                  <span aria-hidden className="transition-transform group-hover:translate-x-1">&rarr;</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
