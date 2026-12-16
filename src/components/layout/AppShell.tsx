import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";

const primaryLinks = [
  { to: "/", label: "Home", end: true },
  { to: "/explore", label: "Explore", end: false },
  { to: "/crises", label: "Crises", end: false },
  { to: "/needs", label: "Needs", end: false },
  { to: "/organizations", label: "Organizations", end: false },
  { to: "/opportunities", label: "Opportunities", end: false },
  { to: "/donate", label: "Donate", end: false },
  { to: "/stories", label: "Stories", end: false },
  { to: "/impact", label: "Impact", end: false },
  { to: "/about", label: "About", end: false },
] as const;

const footerLinks = [
  { to: "/explore", label: "Explore" },
  { to: "/crises", label: "Crises" },
  { to: "/needs", label: "Needs" },
  { to: "/organizations", label: "Organizations" },
  { to: "/opportunities", label: "Opportunities" },
  { to: "/donate", label: "Donate" },
  { to: "/stories", label: "Stories" },
  { to: "/impact", label: "Impact" },
  { to: "/about", label: "About" },
  { to: "/methodology", label: "Methodology" },
  { to: "/sources", label: "Sources" },
] as const;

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

const detailTitlePrefixes = [
  "/crises/",
  "/organizations/",
  "/stories/",
  "/opportunities/",
] as const;

function humanizeSlug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function titleForPathname(pathname: string): string {
  const exact = titles[pathname];
  if (exact !== undefined) return exact;
  for (const prefix of detailTitlePrefixes) {
    if (pathname.startsWith(prefix) && pathname.length > prefix.length) {
      const name = humanizeSlug(pathname.slice(prefix.length));
      if (name.length > 0) return `${name} | SAVE THE WORLD`;
    }
  }
  return "Page not found | SAVE THE WORLD";
}

const navLinkClass =
  (displayClass: string) =>
  ({ isActive }: { isActive: boolean }) =>
    `${displayClass} min-h-11 items-center rounded-md px-3 py-2 text-base font-medium focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
      isActive
        ? "bg-white/15 text-white underline decoration-amber-300 decoration-2 underline-offset-4"
        : "text-teal-50 hover:bg-white/10 hover:text-white"
    }`;

const linkClass = navLinkClass("inline-flex");
const mobileLinkClass = navLinkClass("flex");

export default function AppShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  const firstRender = useRef(true);

  useEffect(() => {
    setMenuOpen(false);
    document.title = titleForPathname(location.pathname);
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    document.getElementById("main-content")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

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
    <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-amber-300 focus:px-4 focus:py-2 focus:font-semibold focus:text-slate-950 focus:outline-3 focus:outline-offset-2 focus:outline-slate-950"
      >
        Skip to main content
      </a>

      <header className="bg-teal-950 text-white">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="rounded-md text-xl font-extrabold tracking-wide focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-amber-300"
          >
            SAVE THE WORLD
          </Link>

          <nav aria-label="Primary" className="ml-auto hidden lg:block">
            <ul className="flex flex-wrap items-center gap-1">
              {primaryLinks.map((link) => (
                <li key={link.to}>
                  <NavLink to={link.to} end={link.end} className={linkClass}>
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <form
            role="search"
            aria-label="Search SAVE THE WORLD"
            onSubmit={handleSearch}
            className="order-3 flex w-full items-center gap-2 lg:order-none lg:w-auto"
          >
            <label htmlFor="site-search" className="sr-only">
              Search
            </label>
            <input
              id="site-search"
              name="q"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search"
              className="min-h-11 w-full rounded-md border border-teal-700 bg-white px-3 text-base text-slate-900 placeholder:text-slate-500 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-300 lg:w-44"
            />
            <button
              type="submit"
              className="inline-flex min-h-11 shrink-0 items-center rounded-md bg-amber-300 px-4 py-2 font-semibold text-slate-950 hover:bg-amber-200 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Search
            </button>
          </form>

          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
            className="ml-auto inline-flex min-h-11 items-center rounded-md border border-teal-700 px-4 py-2 font-semibold hover:bg-white/10 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-300 lg:hidden"
          >
            {menuOpen ? "Close menu" : "Menu"}
          </button>
        </div>

        {menuOpen ? (
          <nav
            id="mobile-navigation"
            aria-label="Primary mobile"
            className="border-t border-teal-800 lg:hidden"
          >
            <ul className="mx-auto w-full max-w-7xl px-4 py-2 sm:px-6">
              {primaryLinks.map((link) => (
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
          </nav>
        ) : null}
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 outline-none focus:outline-none sm:px-6 lg:px-8"
      >
        {children}
      </main>

      <footer
        aria-label="Site footer"
        className="border-t border-slate-200 bg-slate-50"
      >
        <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <p className="text-lg font-extrabold text-slate-950">
              SAVE THE WORLD
            </p>
            <p className="mt-2 text-base text-slate-700">
              The world needs help. You can make a difference.
            </p>
            <p className="mt-2 text-base text-slate-700">
              Discover. Understand. Match. Act. Measure.
            </p>
          </div>
          <nav aria-label="Footer">
            <h2 className="text-base font-bold text-slate-950">Explore</h2>
            <ul className="mt-3 space-y-1">
              {footerLinks.map((link) => (
                <li key={`${link.to}-${link.label}`}>
                  <Link
                    to={link.to}
                    className="inline-flex min-h-11 items-center rounded-md text-base text-teal-900 underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <h2 className="text-base font-bold text-slate-950">
              About this platform
            </h2>
            <p className="mt-3 text-base text-slate-700">
              Public discovery needs no account, and this shell works without
              WebGL or advanced graphics.
            </p>
            <p className="mt-2 text-base text-slate-700">
              SAVE THE WORLD does not collect donations. Contributions go
              directly to official organizations.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
