import { Link } from "react-router-dom";
import type { Crisis, Organization } from "../../domain";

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
    <dl className="mt-3 space-y-2 text-base text-slate-800">
      <div>
        <dt className="font-semibold">Related crisis</dt>
        <dd>
          {crisis ? (
            crisis.publicationStatus === "published" ? (
              <Link
                to={`/crises/${crisis.slug}`}
                className="font-semibold text-teal-900 underline-offset-4 hover:underline"
              >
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
      <div>
        <dt className="font-semibold">Related organizations</dt>
        <dd>
          {organizations.length === 0 ? (
            "None recorded"
          ) : (
            <ul className="flex flex-wrap gap-x-3 gap-y-1">
              {organizations.map((organization) => (
                <li key={organization.id}>
                  {organization.publicationStatus === "published" ? (
                    <Link
                      to={`/organizations/${organization.slug}`}
                      className="font-semibold text-teal-900 underline-offset-4 hover:underline"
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
