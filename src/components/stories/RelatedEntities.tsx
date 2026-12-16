import { Link } from "react-router-dom";
import type { Crisis, Organization } from "../../domain";
import { inlineLinkClass } from "../primitives/typography";

/**
 * Related crisis / organizations links shared by the stories list and
 * story detail. Links are shown only for published records; unpublished
 * records are named without a link so nothing unreviewed is presented
 * as browsable published content.
 */
export default function RelatedEntities({
  crisis,
  organizations,
}: {
  crisis: Crisis | undefined;
  organizations: Organization[];
}) {
  return (
    <dl className="mt-5 divide-y divide-line border-y border-line">
      <div className="grid gap-1 py-3.5 sm:grid-cols-[minmax(0,13rem)_1fr] sm:gap-6">
        <dt className="eyebrow pt-0.5 text-muted">Related crisis</dt>
        <dd className="text-sm leading-relaxed text-body-strong">
          {crisis ? (
            crisis.publicationStatus === "published" ? (
              <Link to={`/crises/${crisis.slug}`} className={inlineLinkClass}>
                {crisis.name}
              </Link>
            ) : (
              <span>{crisis.name} (not published)</span>
            )
          ) : (
            "Not recorded"
          )}
        </dd>
      </div>
      <div className="grid gap-1 py-3.5 sm:grid-cols-[minmax(0,13rem)_1fr] sm:gap-6">
        <dt className="eyebrow pt-0.5 text-muted">Related organizations</dt>
        <dd className="text-sm leading-relaxed text-body-strong">
          {organizations.length === 0 ? (
            "None recorded"
          ) : (
            <ul className="flex flex-wrap gap-x-4 gap-y-1">
              {organizations.map((organization) => (
                <li key={organization.id}>
                  {organization.publicationStatus === "published" ? (
                    <Link
                      to={`/organizations/${organization.slug}`}
                      className={inlineLinkClass}
                    >
                      {organization.name}
                    </Link>
                  ) : (
                    <span>{organization.name}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </dd>
      </div>
    </dl>
  );
}
