"use client";

import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { logoutClientSession } from "@/lib/auth/logout";

export function LogoutButton() {
	const { t } = useLanguage();
	const router = useRouter();
	return (
		<Button
			variant="outline"
			className="w-full"
			onClick={async () => {
				const switched = await logoutClientSession();
				// /login is the static HASTE page (public/index.html): load it, do not route to it.
				if (switched) {
					router.replace("/inbox");
					router.refresh();
				} else window.location.replace("/login");
			}}
		>
			{t("auth.logout")}
		</Button>
	);
}
