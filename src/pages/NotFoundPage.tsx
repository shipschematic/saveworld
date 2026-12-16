import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div>
      <h1 className="text-4xl font-extrabold tracking-tight text-slate-950">
        Page not found
      </h1>
      <p className="mt-4 max-w-prose text-lg text-slate-700">
        The page you requested does not exist or is not available yet.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex min-h-11 items-center rounded-md bg-teal-800 px-5 py-2 font-semibold text-white hover:bg-teal-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
      >
        Return to home
      </Link>
    </div>
  );
}
