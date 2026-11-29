import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/**
 * "/" is served by the static HASTE landing (public/index.html) before the Worker runs, so this
 * route is reached only by an in-app navigation. Send it to the inbox: the dashboard's guard
 * sends anyone not signed in to /login, which is the landing again.
 */
export default function HomePage() {
	redirect("/inbox");
}
