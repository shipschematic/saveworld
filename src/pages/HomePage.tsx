import { Link } from "react-router-dom";

const steps = ["Discover", "Understand", "Match", "Act", "Measure"] as const;

const exploreLinks = [
  {
    to: "/explore",
    title: "Explore",
    text: "Open the operational crisis explorer.",
  },
  {
    to: "/crises",
    title: "Crises",
    text: "Browse the crisis directory.",
  },
  {
    to: "/needs",
    title: "Needs",
    text: "See needs and opportunity gaps.",
  },
  {
    to: "/organizations",
    title: "Organizations",
    text: "Find trustworthy organizations.",
  },
  {
    to: "/opportunities",
    title: "Opportunities",
    text: "Discover ways to contribute time and skills.",
  },
  {
    to: "/donate",
    title: "Donate",
    text: "Find official donation destinations run by organizations.",
  },
  {
    to: "/stories",
    title: "Stories",
    text: "Read stories with sources and attribution.",
  },
  {
    to: "/impact",
    title: "Impact",
    text: "See how assistance and outcomes are measured.",
  },
] as const;

export default function HomePage() {
  return (
    <div>
      <h1 className="max-w-3xl text-5xl font-extrabold tracking-tight text-slate-950">
        SAVE THE WORLD
      </h1>
      <p className="mt-4 text-2xl text-teal-900">
        The world needs help. You can make a difference.
      </p>
      <p className="mt-6 max-w-prose text-lg text-slate-700">
        SAVE THE WORLD is a global humanitarian intelligence and action
        platform. It helps people discover humanitarian emergencies, understand
        needs, find trustworthy organizations, and contribute money, time,
        skills, or resources through official organizational channels.
      </p>

      <ol
        aria-label="How SAVE THE WORLD works"
        className="mt-8 flex flex-wrap gap-2"
      >
        {steps.map((step) => (
          <li
            key={step}
            className="rounded-full bg-teal-950 px-4 py-2 text-base font-semibold text-white"
          >
            {step}
          </li>
        ))}
      </ol>

      <section aria-labelledby="start-exploring" className="mt-12">
        <h2 id="start-exploring" className="text-3xl font-bold text-slate-950">
          Start exploring
        </h2>
        <p className="mt-3 max-w-prose text-base text-slate-700">
          No account is needed to discover humanitarian information, and the
          shell remains usable without WebGL or advanced graphics.
        </p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {exploreLinks.map((link) => (
            <li
              key={link.to}
              className="rounded-lg border border-slate-200 p-5"
            >
              <Link
                to={link.to}
                className="rounded-md text-xl font-bold text-teal-900 underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
              >
                {link.title}
              </Link>
              <p className="mt-2 text-base text-slate-700">{link.text}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
