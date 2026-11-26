import type { SideProject, SiteContent } from "./content";

/**
 * Preview-only overlay for the "apps for friends" projects rewrite.
 * Preview and production share Vercel Blob, so this must never run in
 * production and must never be written back to Blob.
 */
export function isFriendsProjectsPreview() {
  if (process.env.VERCEL_ENV === "production") return false;
  return (
    process.env.PREVIEW_PROJECTS_FRIENDS === "1" ||
    process.env.VERCEL_GIT_COMMIT_REF === "preview/projects-friends"
  );
}

const featured: SideProject[] = [
  {
    title: "Sabrina à Paris",
    forPerson: "Sabrina",
    line: "A travel app for Sabrina’s solo trip to Paris.",
    problem:
      "Sabrina was heading to Paris on her own for Thanksgiving, and a long itinerary is awkward to use from a phone once you’re out in the city.",
    did: "I made her a mobile-first travel web app: a Today view for what’s now and next, day-by-day cards, a map, transport notes, photos, packing, and a place to add her own stops. It lives on her phone.",
    result:
      "She can keep the plan, maps, and packing in one place while she travels, without digging through a document or a group chat.",
    tags: ["Private", "For Sabrina"],
    media: {
      src: "/fun/proj-paris-ui.webp",
      alt: "A stylized mock of the travel app’s Today view, with no real itinerary details",
    },
  },
  {
    title: "Collections",
    forPerson: "me",
    line: "A Pokémon collection app for my cards and GO list.",
    problem:
      "I keep my Pokémon card and GO collections in a big spreadsheet, which is a pain to update when I’m actually opening packs or checking the list.",
    did: "I’m building a collections app that can import that checklist, let me tick things off, and show completion — designed for a laptop first, and still usable on my phone.",
    result: "Still in progress — this one isn’t live yet.",
    tags: ["In progress"],
  },
  {
    title: "Dayline",
    forPerson: "me",
    line: "My to-dos, calendars, classes, and job search on one screen.",
    problem:
      "My to-dos, calendars, classes, and job search lived in different tools, and I wanted them on one screen I could also use from my phone.",
    did: "I built Dayline, a personal dashboard that brings my Notion to-dos together with calendars from Google, Canvas, Outlook, and Partiful, plus classes, clubs, and my job search.",
    result:
      "It’s the planner I actually use. I also made a public template so friends can stand up their own copy, without any of my data in it.",
    tags: ["Private"],
    links: [
      {
        label: "Friend template on GitHub",
        href: "https://github.com/laicharmaine/dayline-template",
      },
    ],
  },
  {
    title: "Tabby",
    forPerson: "my MBA cohort",
    line: "A no-account bill splitter for MBA happy hours.",
    problem:
      "Splitting a happy-hour tab usually means a messy group chat, or making everyone create an account in another app.",
    did: "I made Tabby: the host adds the receipt (or scans it), shares one link, and everyone claims what they had. Tax and tip are split fairly, and people can pay over Venmo or Zelle — no accounts.",
    result:
      "My MBA cohort can settle a tab from a link. I can mark who’s paid, and My tabs keeps those bills on my device so I can find them again.",
    tags: ["Live"],
    links: [{ label: "Try Tabby", href: "https://tabby-wmtt.onrender.com" }],
    media: {
      src: "/fun/proj-tabby.webp",
      alt: "Tabby’s start screen: You covered the tab. Let everyone claim their own.",
      href: "https://tabby-wmtt.onrender.com",
    },
  },
];

export function applyFriendsProjectsPreview(content: SiteContent): SiteContent {
  if (!isFriendsProjectsPreview()) return content;

  // Keep any existing side projects that aren't being reframed (e.g. M:XR)
  // so their copy isn't deleted. Featured cards come first.
  const featuredTitles = new Set(featured.map((p) => p.title));
  const otherWork = content.sideProjects.filter((p) => !featuredTitles.has(p.title));

  return {
    ...content,
    projectsPage: {
      ...content.projectsPage,
      intro:
        "I build apps for my friends (and me). Each one starts with somebody I know and a clear pain point.",
      sideHeading: "Apps for friends, and me",
    },
    sideProjects: [...featured, ...otherWork],
  };
}
