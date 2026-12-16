import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Link,
  NavLink,
  useLocation,
  useNavigate,
  useNavigationType,
} from "react-router-dom";
import { DETAIL_NOT_FOUND_TITLES, DETAIL_TITLE_NAMES } from "./detail-titles";

type NavItem = { to: string; label: string; end: boolean };

const navGroups: ReadonlyArray<{ label: string; links: readonly NavItem[] }> = [
  {
    label: "Explore",
    links: [
      { to: "/", label: "Home", end: true },
      { to: "/explore", label: "Explore", end: false },
      { to: "/crises", label: "Crises", end: false },
      { to: "/needs", label: "Needs", end: false },
      { to: "/organizations", label: "Organizations", end: false },
      { to: "/opportunities", label: "Opportunities", end: false },
    ],
  },
  {
    label: "Understand",
    links: [
      { to: "/stories", label: "Stories", end: false },
      { to: "/impact", label: "Impact", end: false },
    ],
  },
  {
    label: "About",
    links: [{ to: "/about", label: "About", end: false }],
  },
];

const donateLink: NavItem = { to: "/donate", label: "Donate", end: false };

const footerGroups: ReadonlyArray<{
  label: string;
  links: ReadonlyArray<{ to: string; label: string }>;
}> = [
  {
    label: "Explore",
    links: [
      { to: "/explore", label: "Explore" },
      { to: "/crises", label: "Crises" },
      { to: "/needs", label: "Needs" },
      { to: "/organizations", label: "Organizations" },
      { to: "/opportunities", label: "Opportunities" },
      { to: "/donate", label: "Donate" },
    ],
  },
  {
    label: "Understand",
    links: [
      { to: "/stories", label: "Stories" },
      { to: "/impact", label: "Impact" },
    ],
  },
  {
    label: "Trust",
    links: [
      { to: "/about", label: "About" },
      { to: "/methodology", label: "Methodology" },
      { to: "/sources", label: "Sources" },
    ],
  },
];

const titles: Record<string, string> = {
  "/": "SAVE THE WORLD",
  "/explore": "Explore | SAVE THE WORLD",
  "/crises": "Crises | SAVE THE WORLD",
  "/organizations": "Organizations | SAVE THE WORLD",
  "/needs": "Needs | SAVE THE WORLD",
  "/opportunities": "Opportunities | SAVE THE WORLD",
  "/donate": "Donate | SAVE THE WORLD",
  "/impact": "Humanity in Action | SAVE THE WORLD",
  "/stories": "Stories | SAVE THE WORLD",
  "/about": "About | SAVE THE WORLD",
  "/methodology": "Methodology | SAVE THE WORLD",
  "/sources": "Sources | SAVE THE WORLD",
  "/search": "Search | SAVE THE WORLD",
};

// Ticket 38: detail titles are resolved centrally here. A found
// entity is titled with its real name from DETAIL_TITLE_NAMES
// (acronyms intact, e.g. UNHCR, WFP); a slug with no matching record
// is titled as not found, never as if it were found. The map is
// drift-guarded against the dataset by detail-titles.test.ts.
function titleForPathname(pathname: string): string {
  const exact = titles[pathname];
  if (exact !== undefined) return exact;
  const normalized = pathname.replace(/\/+$/, "");
  for (const prefix of Object.keys(DETAIL_NOT_FOUND_TITLES)) {
    if (normalized.startsWith(prefix)) {
      const rawSlug = normalized.slice(prefix.length);
      let slug = rawSlug;
      try {
        slug = decodeURIComponent(rawSlug);
      } catch {
        slug = rawSlug;
      }
      const name =
        slug.length > 0 ? DETAIL_TITLE_NAMES[prefix]?.[slug] : undefined;
      const label = name ?? DETAIL_NOT_FOUND_TITLES[prefix];
      return `${label} | SAVE THE WORLD`;
    }
  }
  return "Page not found | SAVE THE WORLD";
}

const linkBase =
  "inline-flex items-center rounded-full font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

function navLinkClass({ isActive }: { isActive: boolean }): string {
  return `${linkBase} min-h-9 px-2.5 py-1.5 text-meta ${
    isActive
      ? "nav-current text-ink"
      : "text-body hover:bg-surface-sunken hover:text-ink"
  }`;
}

function mobileLinkClass({ isActive }: { isActive: boolean }): string {
  return `${linkBase} min-h-11 w-full justify-between px-3 py-2 text-sm ${
    isActive
      ? "nav-current bg-surface-sunken text-ink"
      : "text-body hover:bg-surface-sunken hover:text-ink"
  }`;
}

function donatePillClass({ isActive }: { isActive: boolean }): string {
  return `${linkBase} min-h-9 justify-center border px-4 py-1.5 text-meta ${
    isActive
      ? "nav-current no-underline border-ink bg-ink text-surface hover:bg-ink-soft"
      : "border-line-strong text-ink hover:border-ink hover:bg-surface-sunken"
  }`;
}

function mobileDonatePillClass({ isActive }: { isActive: boolean }): string {
  return `${linkBase} min-h-11 w-full justify-center border px-4 py-2 text-sm ${
    isActive
      ? "nav-current no-underline border-ink bg-ink text-surface hover:bg-ink-soft"
      : "border-line-strong text-ink hover:border-ink hover:bg-surface-sunken"
  }`;
}

const footerLinkClass =
  "inline-flex min-h-10 items-center text-sm text-body underline-offset-4 transition-colors hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      className="size-4"
    >
      <circle cx="8.5" cy="8.5" r="5.25" />
      <path d="m12.5 12.5 4 4" strokeLinecap="round" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      className="size-4"
    >
      <path d="M4 10h11M11 5.5 15.5 10 11 14.5" strokeLinecap="round" />
    </svg>
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const headerRef = useRef<HTMLElement>(null);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  // Ticket 38: reading position per history entry, keyed by location
  // key. Saved when leaving an entry; restored on Back/Forward (POP).
  const previousLocationRef = useRef<{ key: string; pathname: string } | null>(
    null
  );
  const scrollPositionsRef = useRef(new Map<string, number>());

  // Record the live reading position under the current entry as the
  // user scrolls. Reading it only at navigation time is too late: the
  // incoming route's Suspense fallback commits first, shrinks the
  // page, and the browser clamps scrollY before effects run.
  useEffect(() => {
    let frame: number | null = null;
    function onScroll() {
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        const current = previousLocationRef.current;
        if (current !== null) {
          scrollPositionsRef.current.set(current.key, window.scrollY);
        }
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, []);

  // Ticket 38: Escape closes the mobile menu and returns focus to its
  // toggle; an outside pointer interaction closes it without stealing
  // focus from wherever the interaction landed.
  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuToggleRef.current?.focus();
    }
    function onPointerDown(event: PointerEvent) {
      const target = event.target;
      if (target instanceof Node && headerRef.current?.contains(target)) {
        return;
      }
      setMenuOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    document.title = titleForPathname(location.pathname);
    const previous = previousLocationRef.current;
    if (previous === null) {
      // Direct load / refresh: leave scroll and focus where the
      // browser put them.
      previousLocationRef.current = {
        key: location.key,
        pathname: location.pathname,
      };
      return;
    }
    if (previous.key === location.key) return;
    if (previous.pathname !== location.pathname) {
      setMenuOpen(false);
    }
    if (!scrollPositionsRef.current.has(previous.key)) {
      scrollPositionsRef.current.set(previous.key, window.scrollY);
    }
    previousLocationRef.current = {
      key: location.key,
      pathname: location.pathname,
    };

    if (navigationType === "POP") {
      // Back/Forward: restore the reading position of this entry and
      // leave focus where the browser restored it. Re-apply on the
      // next frame in case a lazy route was still rendering its
      // fallback (too short to scroll to) at effect time.
      const restoreTop = scrollPositionsRef.current.get(location.key);
      if (restoreTop !== undefined) {
        window.scrollTo({ top: restoreTop });
        requestAnimationFrame(() => {
          window.scrollTo({ top: restoreTop });
        });
      }
      return;
    }

    if (location.pathname === previous.pathname) {
      // Same-page state navigation (search/filter URL sync): keep the
      // reading position and focus exactly where they are.
      return;
    }

    // New navigation: land deliberately at the top, focused on main.
    document.getElementById("main-content")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [location.pathname, location.key, navigationType]);

  // Ticket 30: the header box mirrors the URL query on /search, so a
  // direct load, refresh, Back and Forward all restore it. Typing an
  // unsubmitted query is never overwritten — this only runs when the
  // pathname or search string itself changes.
  useEffect(() => {
    if (location.pathname !== "/search") return;
    setQuery(new URLSearchParams(location.search).get("q") ?? "");
  }, [location.pathname, location.search]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    navigate(value ? `/search?q=${encodeURIComponent(value)}` : "/search");
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface font-sans text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-surface focus:outline-2 focus:outline-offset-2 focus:outline-focus"
      >
        Skip to main content
      </a>

      <header
        ref={headerRef}
        className="sticky top-0 z-40 border-b border-line bg-surface/85 backdrop-blur-md"
      >
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 md:h-[72px] md:flex-nowrap md:gap-4 md:py-0">
            <Link
              to="/"
              className="order-1 inline-flex min-h-11 items-center rounded-full font-display text-meta font-semibold tracking-[0.16em] text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus sm:text-sm"
            >
              SAVE THE WORLD
            </Link>

            <form
              role="search"
              aria-label="Search SAVE THE WORLD"
              onSubmit={handleSearch}
              className="order-3 w-full md:order-2 md:ml-auto md:w-auto"
            >
              <label htmlFor="site-search" className="sr-only">
                Search
              </label>
              <div className="relative w-full md:w-56 lg:w-64">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
                  <SearchIcon />
                </span>
                <input
                  id="site-search"
                  name="q"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search records"
                  className="h-10 w-full rounded-full border border-line bg-surface-sunken pr-11 pl-9 text-sm text-ink placeholder:text-muted focus-visible:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus md:h-9"
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="absolute top-1/2 right-1 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <ArrowIcon />
                </button>
              </div>
            </form>

            <button
              ref={menuToggleRef}
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setMenuOpen((open) => !open)}
              className="order-2 ml-auto inline-flex min-h-11 items-center rounded-full border border-line-strong px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-ink hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus md:order-3 xl:hidden"
            >
              {menuOpen ? "Close menu" : "Menu"}
            </button>
          </div>

          <div className="hidden border-t border-line xl:block">
            <nav aria-label="Primary" className="block">
              <ul className="flex w-full items-center gap-6 py-2">
                {navGroups.map((group, groupIndex) => (
                  <li
                    key={group.label}
                    className={
                      groupIndex === 0
                        ? "flex items-center gap-3"
                        : "flex items-center gap-3 border-l border-line pl-6"
                    }
                  >
                    <p className="eyebrow">{group.label}</p>
                    <ul className="flex items-center gap-0.5">
                      {group.links.map((link) => (
                        <li key={link.to}>
                          <NavLink
                            to={link.to}
                            end={link.end}
                            className={navLinkClass}
                          >
                            {link.label}
                          </NavLink>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
                <li className="ml-auto">
                  <NavLink
                    to={donateLink.to}
                    end={donateLink.end}
                    className={donatePillClass}
                  >
                    Donate
                  </NavLink>
                </li>
              </ul>
            </nav>
          </div>

          {menuOpen ? (
            <nav
              id="mobile-navigation"
              aria-label="Primary mobile"
              className="max-h-[calc(100dvh-8rem)] overflow-y-auto border-t border-line pb-4 xl:hidden"
            >
              {navGroups.map((group) => (
                <div key={group.label} className="pt-4">
                  <p className="eyebrow px-3">{group.label}</p>
                  <ul className="mt-1">
                    {group.links.map((link) => (
                      <li key={link.to}>
                        <NavLink
                          to={link.to}
                          end={link.end}
                          className={mobileLinkClass}
                        >
                          {link.label}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div className="mt-4 border-t border-line px-3 pt-4">
                <NavLink
                  to={donateLink.to}
                  end={donateLink.end}
                  className={mobileDonatePillClass}
                >
                  Donate
                </NavLink>
              </div>
            </nav>
          ) : null}
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-10 outline-none focus:outline-none sm:px-6 lg:px-8 lg:py-14"
      >
        {children}
      </main>

      <footer
        aria-label="Site footer"
        className="border-t border-line bg-surface-sunken"
      >
        <div className="mx-auto grid w-full max-w-[1200px] gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr_1fr] lg:px-8">
          <div>
            <p className="font-display text-sm font-semibold tracking-[0.16em] text-ink">
              SAVE THE WORLD
            </p>
            <p className="mt-3 max-w-[32ch] text-sm leading-relaxed text-body">
              Humanitarian intelligence and action, through official
              organizational channels.
            </p>
            <p className="eyebrow mt-6">
              Discover · Understand · Match · Act · Measure
            </p>
          </div>
          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-3"
          >
            {footerGroups.map((group) => (
              <div key={group.label}>
                <h2 className="eyebrow">{group.label}</h2>
                <ul className="mt-2">
                  {group.links.map((link) => (
                    <li key={`${link.to}-${link.label}`}>
                      <Link to={link.to} className={footerLinkClass}>
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="border-t border-line">
          <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-muted sm:px-6 lg:px-8">
            <p>© 2026 SAVE THE WORLD · Sample dataset</p>
            <p>
              No donations collected. Public discovery needs no account and no
              WebGL.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
