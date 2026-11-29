import type { AnchorHTMLAttributes } from "react";

/**
 * A plain link that loads the page instead of routing to it. For /login, which is the static
 * HASTE sign-in page (public/index.html) served before the Worker, not an app route: the client
 * router could not fetch it.
 */
export function StaticPageLink(props: AnchorHTMLAttributes<HTMLAnchorElement> & { href: "/login" }) {
	// eslint-disable-next-line next/no-html-link-for-pages
	return <a {...props} />;
}
