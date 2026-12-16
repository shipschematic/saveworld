import type { Story } from "../../domain";

/**
 * Media rendering gate (ticket 10, spec §4.12 dignity/media rights).
 *
 * Media is shown only when BOTH rights and consent are confirmed, with
 * its credit and both confirmations labelled. Shown media carries the
 * record's own descriptive alt text (ticket 36) — falling back to a
 * per-record credit-and-story description for records without one —
 * plus recorded dimensions where present, and lazy loading.
 * Anything else is withheld
 * entirely — no image, no link, no URL in the output — and only a note
 * (with the recorded credit) explains why. Stories without media render
 * typographically; no stock or generated crisis imagery is ever used.
 */
export default function MediaReferences({
  mediaReferences,
  storyTitle,
}: {
  mediaReferences: Story["mediaReferences"];
  storyTitle: string;
}) {
  if (mediaReferences.length === 0) {
    return (
      <p className="mt-4 text-sm text-body">
        No media is published with this story.
      </p>
    );
  }
  return (
    <ul className="mt-5 space-y-6">
      {mediaReferences.map((media, index) => {
        if (media.rightsConfirmed && media.consentConfirmed) {
          return (
            <li key={`${media.url}-${index}`}>
              <figure>
                <img
                  src={media.url}
                  alt={
                    media.altText?.trim()
                      ? media.altText
                      : `${media.credit} — media for ${storyTitle}`
                  }
                  width={media.width}
                  height={media.height}
                  loading="lazy"
                  className="max-w-full rounded-card border border-line bg-surface-sunken"
                />
                <figcaption className="mt-2 border-t border-line pt-2 text-xs leading-relaxed text-muted">
                  Credit: {media.credit} · Rights confirmed · Consent confirmed
                </figcaption>
              </figure>
            </li>
          );
        }
        return (
          <li
            key={`${media.url}-${index}`}
            className="rounded-card border border-attention-border bg-surface-sunken px-4 py-3"
          >
            <p className="text-sm font-medium text-ink-soft">
              Media withheld — rights and consent are not both confirmed.
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Credit recorded: {media.credit}. The media itself is not shown
              until rights and consent are confirmed.
            </p>
          </li>
        );
      })}
    </ul>
  );
}
