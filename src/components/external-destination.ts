/**
 * Specific-destination check for external action routes (ticket 24).
 *
 * A recorded destination that is only the organization's generic
 * homepage is never presented as a specific donation or application
 * destination, however it is labelled. A specific destination points
 * beyond the homepage — a different host, or a non-root path on the
 * same host. Comparison ignores trailing slashes, case, default ports,
 * query strings and fragments: `https://www.wfp.org/` and
 * `https://www.wfp.org` are the same homepage; `https://www.wfp.org/donate`
 * is specific.
 */
export function normalizeDestinationUrl(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const path = parsed.pathname.replace(/\/+$/, "");
  return `${parsed.protocol}//${parsed.host}${path}`;
}

/**
 * True when `destinationUrl` is recorded but only reaches the
 * organization's generic homepage (`homepageUrl`).
 */
export function isHomepageEqualDestination(
  destinationUrl: string | null | undefined,
  homepageUrl: string | null | undefined
): boolean {
  if (!destinationUrl || !homepageUrl) return false;
  const destination = normalizeDestinationUrl(destinationUrl);
  const homepage = normalizeDestinationUrl(homepageUrl);
  return destination !== null && destination === homepage;
}

/**
 * True when a destination is recorded, parses as a URL, and is not only
 * the homepage. Unparseable destinations fail closed (never specific).
 */
export function hasSpecificDestination(
  destinationUrl: string | null | undefined,
  homepageUrl: string | null | undefined
): boolean {
  return (
    typeof destinationUrl === "string" &&
    destinationUrl.trim() !== "" &&
    normalizeDestinationUrl(destinationUrl) !== null &&
    !isHomepageEqualDestination(destinationUrl, homepageUrl)
  );
}
