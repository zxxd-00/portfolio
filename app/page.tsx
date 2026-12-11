import Link from "next/link";
import { Hero } from "@/components/Hero";
import { getAllProjects, getHeadshot } from "@/lib/materials";
import { formatFt, waypointMeta } from "@/lib/projects";


export default function Home() {
  const projects = getAllProjects();
  const headshot = getHeadshot();
  const featured = projects.map((project, i) => ({ project, meta: waypointMeta(i) }));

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
              href="/projects"
              className="inline-flex items-center gap-2.5 border-[1.5px] border-forest px-4 py-2 font-medium text-forest transition-colors hover:bg-forest hover:text-paper"
            >
              <span aria-hidden className="h-3.5 w-2 border border-ink bg-blaze" />
              Walk the full trail
            </Link>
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

      <section aria-labelledby="featured" className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink/80 pb-4">
          <h2 id="featured" className="font-display text-4xl text-forest sm:text-5xl">
            Featured Waypoints
          </h2>
          <Link
            href="/projects"
            className="inline-flex items-center gap-3 border-[1.5px] border-forest bg-forest px-5 py-2.5 font-medium text-paper transition-colors hover:border-ink hover:bg-ink"
          >
            <span aria-hidden className="h-4 w-2.5 border border-paper bg-blaze" />
            See all projects
          </Link>
        </div>
        <ol>
          {featured.map(({ project: p, meta }) => (
            <li key={p.slug} className="border-b border-ink/15">
              <Link
                href={`/projects/${p.slug}`}
                className="group grid gap-x-8 gap-y-3 py-7 md:grid-cols-[9.5rem_1fr_14rem] md:items-start"
              >
                {/* Logo column: vertically centered between the row's dividing lines. */}
                <span className="flex items-center md:self-stretch md:justify-center">
                  {p.logo && (
                    <img src={p.logo} alt={p.org} className="h-14 w-auto max-w-[9.5rem] object-contain object-left md:object-center" loading="lazy" />
                  )}
                </span>
                <span>
                  <span className="meta flex items-center gap-3 text-ink-soft">
                    <span aria-hidden className="h-4 w-2.5 border-[1.5px] border-blaze bg-paper transition-colors group-hover:border-ink group-hover:bg-blaze" />
                    WPT {meta.wpt}
                  </span>
                  <span className="font-display mt-2 block text-3xl text-forest group-hover:text-ink sm:text-4xl">{p.title}</span>
                  <span className="mt-2 block max-w-[60ch] text-ink-soft">{p.summary}</span>
                </span>
                <span className="meta text-ink-soft md:pt-2 md:text-right">
                  {p.org}
                  <br />
                  EL. {formatFt(meta.elevation)} FT
                  <br />
                  {p.coords}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
