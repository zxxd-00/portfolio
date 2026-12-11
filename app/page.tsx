import Link from "next/link";
import { Hero } from "@/components/Hero";
import { RouteOverview } from "@/components/RouteOverview";
import { TrailMap, type Waypoint } from "@/components/TrailMap";
import { getAllProjects, getHeadshot } from "@/lib/materials";
import { formatFt, waypointMeta } from "@/lib/projects";


export default function Home() {
  const projects = getAllProjects();
  const headshot = getHeadshot();
  const waypoints: Waypoint[] = projects.map((p, i) => {
    const m = waypointMeta(i);
    return {
      slug: p.slug,
      wpt: m.wpt,
      elevation: formatFt(m.elevation),
      title: p.title,
      org: p.org,
      dates: p.dates,
      role: p.role,
      summary: p.summary,
      coords: p.coords,
      logo: p.logo,
      // Video covers show their poster frame as the thumbnail.
      cover: p.cover ? (p.cover.kind === "video" ? p.cover.poster : p.cover.src) : undefined,
    };
  });

  return (
    <>
      <Hero />

      <section aria-labelledby="about" className="mx-auto max-w-6xl px-4 py-20 sm:px-8">
        <h2 id="about" className="font-display text-4xl text-forest sm:text-5xl">
          About the Surveyor
        </h2>
        {/* Photo on the left, blurb vertically centered on it. */}
        <div className="mt-8 grid items-center gap-10 md:grid-cols-[18rem_1fr] md:gap-14">
          <figure className="max-w-[18rem]">
            {headshot ? (
              <img
                src={headshot}
                alt="Zaid Adassi"
                className="aspect-[4/5] w-full border border-ink/25 object-cover p-1.5"
              />
            ) : (
              <div className="unsurveyed flex aspect-[4/5] w-full items-end border border-ink/25 p-4">
                <p className="meta bg-paper px-2 py-1 text-ink-soft">
                  Portrait · survey pending
                  {process.env.NODE_ENV === "development" && (
                    <span className="block text-blaze">Add a photo to materials/headshot/</span>
                  )}
                </p>
              </div>
            )}
            <figcaption className="meta mt-2 text-ink-soft">Z. Adassi</figcaption>
          </figure>
          <div className="max-w-[46ch] space-y-6 text-xl leading-relaxed sm:text-[1.4rem]">
          <p>
            Hi, I&rsquo;m Zaid, a mechanical engineering student at UC Berkeley. I&rsquo;m passionate about taking ideas
            all the way from concept to finished product: design, analysis, testing, and manufacturing. This portfolio
            features some of my favourite projects.
          </p>
          {/* Actions, set apart from the blurb: smaller, outlined, on their own rule. */}
          <div className="flex flex-wrap gap-3 border-t border-ink/15 pt-6 text-base">
            <Link
              href="/resume"
              className="inline-flex items-center gap-2.5 border-[1.5px] border-forest px-4 py-2 font-medium text-forest transition-colors hover:bg-forest hover:text-paper"
            >
              <span aria-hidden className="h-3.5 w-2 border border-ink bg-blaze" />
              Download my resume
            </Link>
          </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="trail-heading" id="trail" className="mx-auto max-w-6xl scroll-mt-20 px-4 sm:px-8">
        <div className="border-b-2 border-ink/80 pb-4">
          <h2 id="trail-heading" className="font-display text-4xl text-forest sm:text-5xl">
            Featured Waypoints
          </h2>
        </div>
        <p className="mt-6 flex items-center gap-3 text-lg">
          <span aria-hidden className="h-5 w-3 shrink-0 border-[1.5px] border-ink bg-blaze" />
          Each waypoint is a full project write-up. Click any one to see the design, testing, and results.
        </p>
        <RouteOverview stops={waypoints.map(({ slug, wpt, title, dates, org }) => ({ slug, wpt, title, dates, org }))} />
        <TrailMap waypoints={waypoints} />
      </section>
    </>
  );
}
