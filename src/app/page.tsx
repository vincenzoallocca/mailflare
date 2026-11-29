import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AuthGuard } from "@/components/auth/auth-guard";
import { hasAdminAccount } from "@/lib/auth/setup";
import { getUserFromSession, SESSION_COOKIE } from "@/lib/auth/session";
import { getEnv } from "@/lib/cloudflare";
import { getHomeBranding } from "./home-server-utils";
import { HasteLanding } from "./haste-landing";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
	const branding = await getHomeBranding();
	return {
		title: branding.appName,
		icons: { icon: branding.hasCustomIcon ? "/api/branding/icon" : "/haste-mark.svg" },
	};
}

/**
 * mail.haste.it: the public welcome page with the sign-in form on it. Signed-in users go
 * straight to the inbox; nobody reaches the dashboard without signing in here first.
 */
export default async function HomePage() {
	const env = getEnv();
	if (!(await hasAdminAccount(env))) redirect("/setup");
	const user = await getUserFromSession(env, (await cookies()).get(SESSION_COOKIE)?.value);
	if (user && !user.disabled) redirect("/inbox");

	// The guard also catches a session held only as a bearer token in this browser.
	return (
		<AuthGuard mode="public">
			<HasteLanding />
		</AuthGuard>
	);
}
