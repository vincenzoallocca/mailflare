import { getServerTranslator } from "@/lib/i18n/server";
import { HasteLoginForm } from "./haste-login-form";
import "./haste-landing.css";

/** Today in Rome, as haste.it prints it in its folios ("29.11.2026") and as ISO for <time>. */
function folioDate(date: Date) {
	const parts = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", year: "numeric" }).formatToParts(date);
	const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((entry) => entry.type === type)?.value ?? "";
	return { label: `${part("day")}.${part("month")}.${part("year")}`, iso: `${part("year")}-${part("month")}-${part("day")}` };
}

/**
 * The public page of mail.haste.it: what anyone sees before signing in, with the sign-in form on it,
 * so there is one page and one login between a visitor and the inbox. Drawn in haste.it's
 * "Direction B" language (see haste-landing.css).
 */
export async function HasteLanding() {
	const t = await getServerTranslator();
	const today = folioDate(new Date());

	return (
		<div className="hl">
			<header className="hl-bar">
				<a href="https://haste.it" className="hl-bar__brand" aria-label={t("landing.backLabel")}>
					<img src="/haste-mark-tight.svg" alt="" width={44} height={30} className="hl-bar__mark" />
				</a>
				<p className="hl-bar__host">mail.haste.it</p>
				<a href="https://haste.it" className="hl-bar__back">
					<span aria-hidden="true">←</span> haste.it
				</a>
			</header>

			<main className="hl-main">
				<section className="hl-claim" aria-labelledby="hl-title">
					<p className="hl-kicker">{t("landing.kicker")}</p>
					<h1 id="hl-title" className="hl-title">{t("landing.title")}</h1>
				</section>

				<section className="hl-intro">
					<p className="hl-lead">{t("landing.lead")}</p>
					<dl className="hl-meta">
						<div className="hl-meta__item">
							<dt>{t("landing.metaAccess")}</dt>
							<dd>{t("landing.metaAccessValue")}</dd>
						</div>
						<div className="hl-meta__item">
							<dt>{t("landing.metaDomain")}</dt>
							<dd>@haste.it</dd>
						</div>
						<div className="hl-meta__item">
							<dt>{t("landing.metaToday")}</dt>
							<dd><time dateTime={today.iso}>{today.label}</time></dd>
						</div>
					</dl>
				</section>

				<section className="hl-login">
					<HasteLoginForm />
				</section>
			</main>

			<footer className="hl-foot">
				<p className="hl-foot__stamp">fretta di farci sentire</p>
				<p className="hl-foot__note">{t("landing.footNote")}</p>
			</footer>
		</div>
	);
}
