import { Link, useLocation } from "react-router-dom";

export default function NotFoundPage() {
  const { pathname } = useLocation();
  return (
    <div>
      <h1 className="text-4xl font-extrabold tracking-tight text-slate-950">
        Page not found
      </h1>
      <p className="mt-4 max-w-prose text-lg text-slate-700">
        No page matches “{pathname}”. It may not exist, may not be published
        yet, or the link may be incorrect.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center rounded-md bg-teal-800 px-5 py-2 font-semibold text-white hover:bg-teal-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
        >
          Return to home
        </Link>
        <Link
          to="/crises"
          className="inline-flex min-h-11 items-center rounded-md border border-teal-800 px-5 py-2 font-semibold text-teal-900 hover:bg-teal-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
        >
          Browse crises
        </Link>
      </div>
    </div>
  );
}
