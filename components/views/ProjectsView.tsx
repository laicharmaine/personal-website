"use client";

import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import Window from "@/components/Window";
import { AddButton, Href, ItemTools, T } from "@/components/edit/Editable";
import { useEdit } from "@/components/edit/EditProvider";
import Thumb from "@/components/views/Thumb";
import { templates, type SideProject } from "@/lib/content";
import Block, { slugId } from "@/components/edit/Block";

function isFeatured(sp: SideProject) {
  return Boolean(sp.problem || sp.did || sp.result || sp.forPerson);
}

/** Accent-safe slug so "Sabrina à Paris" becomes sabrina-a-paris in the hash. */
function tabSlug(title: string) {
  return (
    title
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "x"
  );
}

const OTHER_ID = "other-work";
const DESKTOP_NAV = "(min-width: 800px)";

function useDesktopNav() {
  const [wide, setWide] = useState(false);
  useLayoutEffect(() => {
    const mq = window.matchMedia(DESKTOP_NAV);
    const apply = () => setWide(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);
  return wide;
}

/** Tiny pixel heart, tinted with currentColor so it follows the theme accent ink. */
function PixelHeart() {
  const cells = [
    "001100110",
    "011111111",
    "111111111",
    "111111111",
    "011111110",
    "001111100",
    "000111000",
    "000010000",
  ];
  return (
    <svg
      viewBox="0 0 9 8"
      width="11"
      height="10"
      aria-hidden
      shapeRendering="crispEdges"
      className="project-tab-mark-icon"
    >
      {cells.flatMap((row, y) =>
        [...row].flatMap((bit, x) =>
          bit === "1"
            ? [
                <rect
                  key={`${x}-${y}`}
                  x={x}
                  y={y}
                  width={1}
                  height={1}
                  fill="currentColor"
                />,
              ]
            : [],
        ),
      )}
    </svg>
  );
}

type Tab = {
  id: string;
  label: string;
  subline?: string;
  thumb?: string;
  mono?: string;
};

/** /projects: apps built for friends (and me), plus other off-the-clock work. */
export default function ProjectsView() {
  const { content: c, editing } = useEdit();
  const wide = useDesktopNav();
  const featured = c.sideProjects
    .map((sp, i) => ({ sp, i }))
    .filter(({ sp }) => isFeatured(sp));
  const other = c.sideProjects
    .map((sp, i) => ({ sp, i }))
    .filter(({ sp }) => !isFeatured(sp));

  const tabs: Tab[] = [
    ...featured.map(({ sp }) => ({
      id: tabSlug(sp.title),
      label: sp.title,
      subline: sp.forPerson ? `For ${sp.forPerson}` : undefined,
      thumb: sp.media?.src,
      mono: sp.title.replace(/[^A-Za-z0-9]/g, "").slice(0, 1) || "•",
    })),
    ...(other.length > 0
      ? [
          {
            id: OTHER_ID,
            label: "Other work",
            subline: other.length === 1 ? other[0].sp.title : "The rest",
            thumb: other[0].sp.media?.src,
            mono: "M",
          },
        ]
      : []),
  ];
  const defaultId = tabs[0]?.id ?? OTHER_ID;

  const [selected, setSelected] = useState(defaultId);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const selectTab = useCallback(
    (id: string, opts?: { focus?: boolean; writeHash?: boolean }) => {
      if (!tabs.some((t) => t.id === id)) return;
      setSelected(id);
      if (opts?.writeHash !== false && typeof window !== "undefined") {
        const next = `${window.location.pathname}${window.location.search}#${id}`;
        window.history.replaceState(null, "", next);
      }
      if (opts?.focus) {
        const i = tabs.findIndex((t) => t.id === id);
        tabRefs.current[i]?.focus();
        tabRefs.current[i]?.scrollIntoView({
          block: "nearest",
          inline: "nearest",
        });
      }
    },
    // tabs is derived from content; stringify ids so the callback is stable enough
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tabs.map((t) => t.id).join("|")],
  );

  useLayoutEffect(() => {
    if (tabs.length === 0) return;
    const applyHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (hash && tabs.some((t) => t.id === hash)) setSelected(hash);
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, [tabs.map((t) => t.id).join("|")]);

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (tabs.length === 0) return;
    let next = -1;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      next = (index + 1) % tabs.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      next = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = tabs.length - 1;
    }
    if (next < 0) return;
    event.preventDefault();
    selectTab(tabs[next].id, { focus: true });
  };

  return (
    <div className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
      <PageHeader at="projectsPage" />

      <div className="projects-shell">
        {tabs.length > 0 && (
          <div className="projects-nav">
            <p className="projects-nav-label">Builds</p>
            <div
              role="tablist"
              aria-label="Projects"
              aria-orientation={wide ? "vertical" : "horizontal"}
              className="project-tabs"
            >
              {tabs.map((tab, i) => {
                const on = tab.id === selected;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[i] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`project-tab-${tab.id}`}
                    aria-selected={on}
                    aria-controls={`project-panel-${tab.id}`}
                    tabIndex={on ? 0 : -1}
                    className="project-tab"
                    onClick={() => selectTab(tab.id)}
                    onKeyDown={(e) => onTabKeyDown(e, i)}
                  >
                    <span className="project-tab-thumb" aria-hidden>
                      {tab.thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={tab.thumb} alt="" width={40} height={40} />
                      ) : (
                        <span className="project-tab-mono">{tab.mono}</span>
                      )}
                    </span>
                    <span className="project-tab-text">
                      <span className="project-tab-label">{tab.label}</span>
                      {tab.subline && (
                        <span className="project-tab-sub">{tab.subline}</span>
                      )}
                    </span>
                    <span className="project-tab-mark" aria-hidden>
                      <PixelHeart />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Stack every panel in one grid cell so the stage stays the height of the tallest card. */}
        <div className="projects-stage grid grid-cols-1 grid-rows-1">
          {featured.map(({ sp, i }) => {
            const id = tabSlug(sp.title);
            const on = id === selected;
            return (
              <div
                key={id}
                role="tabpanel"
                id={`project-panel-${id}`}
                aria-labelledby={`project-tab-${id}`}
                aria-hidden={!on}
                inert={!on ? true : undefined}
                className={`col-start-1 row-start-1 ${on ? "relative" : "invisible pointer-events-none"}`}
              >
                <div className="relative">
                  <ItemTools
                    path={["sideProjects"]}
                    index={i}
                    length={c.sideProjects.length}
                    noun="build"
                    confirmRemove
                    className="right-0 -top-7"
                  />
                  <Window
                    title={`${sp.title.toLowerCase().replace(/[^a-z0-9]+/g, "")}.app`}
                    className="win-open"
                    bodyClassName="p-4 sm:p-6 lg:p-8"
                  >
                    <Feature sp={sp} i={i} flip={false} framed rich />
                  </Window>
                </div>
              </div>
            );
          })}

          {other.length > 0 && (
            <div
              role="tabpanel"
              id={`project-panel-${OTHER_ID}`}
              aria-labelledby={`project-tab-${OTHER_ID}`}
              aria-hidden={selected !== OTHER_ID}
              inert={selected !== OTHER_ID ? true : undefined}
              className={`col-start-1 row-start-1 ${selected === OTHER_ID ? "relative" : "invisible pointer-events-none"}`}
            >
              <p className="label">Other work</p>
              <p className="mt-2 max-w-xl text-sm text-ink-soft sm:text-base">
                Builds that still belong here, in a quieter row.
              </p>
              <ol className="mt-5 grid gap-10">
                {other.map(({ sp, i }) => (
                  <li key={i} className="relative">
                    <ItemTools
                      path={["sideProjects"]}
                      index={i}
                      length={c.sideProjects.length}
                      noun="build"
                      confirmRemove
                      className="right-0 -top-7"
                    />
                    <Window
                      title={`${sp.title.toLowerCase().replace(/[^a-z0-9]+/g, "")}.app`}
                      className="win-open"
                      bodyClassName="p-4 sm:p-6 lg:p-8"
                    >
                      <Feature sp={sp} i={i} flip={false} framed rich compact />
                    </Window>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>

      {editing && (
        <AddButton
          path={["sideProjects"]}
          make={() => ({ ...templates.sideProject, links: [], tags: [] })}
          label="Add build"
          className="mt-10"
        />
      )}

      <p className="mt-16 border-t border-line pt-6 text-center text-ink-soft sm:mt-20">
        <Link href="/fun" className="ulink font-semibold text-ink">
          <T path={["projectsPage", "offTitle"]} />
        </Link>
        <span aria-hidden> · </span>
        <T path={["projectsPage", "offLine"]} />
      </p>
    </div>
  );
}

function Feature({
  sp,
  i,
  flip,
  framed,
  compact,
  rich,
}: {
  sp: SideProject;
  i: number;
  flip: boolean;
  framed?: boolean;
  compact?: boolean;
  rich?: boolean;
}) {
  const { editing } = useEdit();
  const cta = sp.links?.[0];
  const tags = sp.tags ?? [];
  const story = isFeatured(sp);
  const titleClass = compact
    ? "pixel mt-0 text-4xl sm:text-6xl"
    : "pixel mt-0 text-[2.75rem] leading-none sm:text-6xl lg:text-7xl";

  const media = (
    <div className={rich ? "project-feature-media max-md:mx-auto max-md:max-w-sm" : flip ? "md:order-2 md:col-span-7" : "md:col-span-7"}>
      {sp.media?.src || editing ? (
        <Block
          id={`side.${slugId(sp.title)}.media`}
          kind="image"
          label="Picture"
          className="block w-full"
        >
          <Thumb
            m={sp.media}
            path={["sideProjects", i, "media"]}
            title={`${sp.title.toLowerCase().replace(/[^a-z0-9]+/g, "")}.app`}
            big
            bare={framed}
          />
        </Block>
      ) : (
        <Placeholder title={sp.title} tag={tags[0]} compact />
      )}
    </div>
  );

  const meta = (tags.length > 0 || editing || (rich && sp.forPerson)) && (
    <div
      className={`flex flex-wrap items-center gap-2 ${rich ? "project-feature-meta" : ""}`}
    >
      {(tags.length > 0 || editing) && (
        <ul className="flex flex-wrap gap-2">
          {tags.map((_, k) => (
            <li
              key={k}
              className={`relative rounded-full border px-2.5 py-0.5 font-mono text-[0.7rem] ${
                k === 0
                  ? "border-ink bg-cta text-cta-ink"
                  : "border-line bg-paper/70 text-ink-soft"
              }`}
            >
              <T path={["sideProjects", i, "tags", k]} />
              <ItemTools
                path={["sideProjects", i, "tags"]}
                index={k}
                length={tags.length}
                noun="tag"
                className="-top-6 right-0"
              />
            </li>
          ))}
          <li>
            <AddButton
              path={["sideProjects", i, "tags"]}
              make={() => "New tag"}
              label="Add tag"
            />
          </li>
        </ul>
      )}
    </div>
  );

  const title = (
    <div className={rich ? "project-feature-title" : ""}>
      <Block
        id={`side.${slugId(sp.title)}.title`}
        label="Title"
        as="h2"
        className={titleClass}
      >
        <T path={["sideProjects", i, "title"]} />
      </Block>
      {sp.forPerson && (
        <p className="mt-1.5 font-mono text-sm text-ink-soft sm:mt-2">
          For <T path={["sideProjects", i, "forPerson"]} />
        </p>
      )}
    </div>
  );

  const copy = (
    <div className={rich ? "project-feature-copy" : ""}>
      <Block
        id={`side.${slugId(sp.title)}.line`}
        label="Pitch"
        as="p"
        className="max-w-prose text-base leading-relaxed sm:text-[1.05rem]"
      >
        <T path={["sideProjects", i, "line"]} multiline />
      </Block>
      {!story && (sp.points?.length || editing) && (
        <ul className="mt-4 grid max-w-prose gap-1.5 text-ink-soft">
          {sp.points?.slice(0, 2).map((_, k) => (
            <li key={k} className="relative flex gap-2.5">
              <span aria-hidden className="text-peri-deep">
                ✦
              </span>
              <span>
                <T path={["sideProjects", i, "points", k]} multiline />
              </span>
              <ItemTools
                path={["sideProjects", i, "points"]}
                index={k}
                length={sp.points!.length}
                noun="point"
                className="-top-5 right-0"
              />
            </li>
          ))}
          {(sp.points?.length ?? 0) < 2 && (
            <li>
              <AddButton
                path={["sideProjects", i, "points"]}
                make={() => "New point"}
                label="Add point"
              />
            </li>
          )}
        </ul>
      )}
      {cta ? (
        <p className="project-feature-cta relative">
          <a
            href={cta.href}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-lime"
          >
            <T path={["sideProjects", i, "links", 0, "label"]} />{" "}
            <span aria-hidden className="arrow">
              ↗
            </span>
          </a>
          <Href path={["sideProjects", i, "links", 0, "href"]} />
        </p>
      ) : (
        editing && (
          <AddButton
            path={["sideProjects", i, "links"]}
            make={() => ({ ...templates.link })}
            label="Add button link"
            className="project-feature-cta"
          />
        )
      )}
    </div>
  );

  if (rich) {
    return (
      <div className="project-feature">
        {media}
        {meta}
        {title}
        {copy}
      </div>
    );
  }

  return (
    <div className="grid items-center gap-8 md:grid-cols-12 md:gap-12">
      {media}
      <div className={`md:col-span-5 ${flip ? "md:order-1" : ""}`}>
        {meta}
        <div className="mt-3">{title}</div>
        <div className="mt-2">{copy}</div>
      </div>
    </div>
  );
}

/** For builds without a screenshot (e.g. private tools): a calm framed card. */
function Placeholder({
  title,
  tag,
  compact,
}: {
  title: string;
  tag?: string;
  compact?: boolean;
}) {
  return (
    <div className="thumb-win overflow-hidden rounded-[6px] border border-ink bg-paper shadow-[3px_3px_0_var(--peri)]">
      <div
        aria-hidden
        className="flex h-6 items-center gap-1 border-b border-ink bg-peri/60 px-2.5"
      >
        <span className="h-1.5 w-1.5 rounded-full border border-ink bg-paper" />
        <span className="h-1.5 w-1.5 rounded-full border border-ink bg-paper" />
        <span className="ml-1 font-mono text-[0.7rem] text-ink">
          {title.toLowerCase().replace(/[^a-z0-9]+/g, "")}.app
        </span>
      </div>
      <div
        className={`relative grid grid-cols-[5.5rem_1fr] gap-3 bg-desk/40 p-4 sm:grid-cols-[7rem_1fr] sm:p-6 ${compact ? "aspect-[16/10] max-md:aspect-[16/9]" : "aspect-[16/10]"}`}
      >
        <div aria-hidden className="grid content-start gap-2">
          {[70, 55, 80, 45, 60].map((w, k) => (
            <span
              key={k}
              className="h-2 rounded-full bg-peri/30"
              style={{ width: `${w}%` }}
            />
          ))}
        </div>
        <div aria-hidden className="grid grid-cols-7 content-start gap-1.5">
          {Array.from({ length: 28 }, (_, k) => (
            <span
              key={k}
              className={`aspect-square rounded-[3px] border ${k === 9 ? "border-ink bg-cta" : [3, 15, 22].includes(k) ? "border-peri bg-peri/25" : "border-line bg-paper/70"}`}
            />
          ))}
        </div>
        <div className="col-span-2 self-end">
          <p className="pixel text-4xl sm:text-5xl">{title}</p>
          {tag && (
            <p className="mt-1 font-mono text-xs text-ink-soft">
              {tag.toLowerCase().includes("progress")
                ? "Still being built — no public link yet"
                : "Private build, screenshots stay off this page"}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
