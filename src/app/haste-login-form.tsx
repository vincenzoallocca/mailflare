"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { TurnstileField } from "@/components/auth/turnstile";
import { submitLogin, submitMfaCode } from "./(auth)/login/utils";

/**
 * The sign-in form of the HASTE landing. Same two steps as `LoginClient` (password, then the
 * authenticator code when the account has one), drawn in the HASTE language: no panel, full-width
 * fields with a heavy bottom rule, one red surface (the submit button), errors in ink, never red.
 */
export function HasteLoginForm() {
	const { t } = useLanguage();
	const router = useRouter();
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const [turnstileReset, setTurnstileReset] = useState(0);
	const [challengeToken, setChallengeToken] = useState<string | null>(null);
	const [code, setCode] = useState("");

	function finish(redirect?: string) {
		router.replace(redirect ?? "/inbox");
		router.refresh();
	}

	async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setLoading(true);
		setError(null);
		try {
			const { ok, data } = await submitLogin(new FormData(event.currentTarget));
			if (!ok) {
				setError(data.error ?? t("auth.loginFailed"));
				setTurnstileReset((value) => value + 1);
				return;
			}
			if (data.mfaRequired && data.challengeToken) {
				setChallengeToken(data.challengeToken);
				return;
			}
			finish(data.redirect);
		} catch (caught) {
			setError(
				caught instanceof DOMException && caught.name === "TimeoutError"
					? t("auth.loginTimeout")
					: t("auth.loginUnreachable"),
			);
			setTurnstileReset((value) => value + 1);
		} finally {
			setLoading(false);
		}
	}

	async function onSubmitCode(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!challengeToken) return;
		setLoading(true);
		setError(null);
		try {
			const { ok, data } = await submitMfaCode(challengeToken, code);
			if (!ok) {
				setError(data.error ?? t("auth.codeMismatch"));
				// An expired challenge sends the user back to the password step.
				if (data.error?.includes("expired")) {
					setChallengeToken(null);
					setCode("");
				}
				return;
			}
			finish(data.redirect);
		} catch {
			setError(t("auth.loginUnreachable"));
		} finally {
			setLoading(false);
		}
	}

	const errorBlock = error && (
		<p id="login-error" role="alert" className="hl-error">
			<span className="hl-error__label">{t("landing.error")}</span>
			{error}
		</p>
	);

	if (challengeToken) {
		return (
			<form onSubmit={onSubmitCode} className="hl-form" aria-labelledby="hl-form-title">
				<p className="hl-kicker hl-kicker--muted">{t("landing.mfaKicker")}</p>
				<h2 id="hl-form-title" className="hl-form__title">{t("auth.mfaTitle")}</h2>
				<p className="hl-form__note">{t("auth.mfaDescription")}</p>
				<div className="hl-field">
					<label htmlFor="code" className="hl-field__label">{t("auth.code")}</label>
					<input
						id="code"
						name="code"
						className="hl-field__input hl-field__input--code"
						value={code}
						onChange={(event) => setCode(event.target.value)}
						inputMode="numeric"
						autoComplete="one-time-code"
						autoFocus
						placeholder="123 456"
						aria-invalid={error ? true : undefined}
						aria-describedby={error ? "login-error" : undefined}
						required
					/>
				</div>
				{errorBlock}
				<button type="submit" className="hl-submit" disabled={loading}>
					<span>{loading ? t("auth.verifying") : t("auth.verify")}</span>
					<span aria-hidden="true">→</span>
				</button>
				<button
					type="button"
					className="hl-link hl-link--quiet"
					onClick={() => {
						setChallengeToken(null);
						setCode("");
						setError(null);
					}}
				>
					← {t("auth.backToSignIn")}
				</button>
			</form>
		);
	}

	return (
		<form method="post" onSubmit={onSubmit} className="hl-form" aria-labelledby="hl-form-title">
			<p className="hl-kicker hl-kicker--muted">{t("landing.formKicker")}</p>
			<h2 id="hl-form-title" className="hl-form__title">{t("landing.formTitle")}</h2>
			<div className="hl-field">
				<label htmlFor="email" className="hl-field__label">{t("auth.email")}</label>
				<input
					id="email"
					name="email"
					type="email"
					className="hl-field__input"
					autoComplete="email"
					placeholder={t("landing.emailPlaceholder")}
					aria-invalid={error ? true : undefined}
					aria-describedby={error ? "login-error" : undefined}
					required
				/>
			</div>
			<div className="hl-field">
				<div className="hl-field__row">
					<label htmlFor="password" className="hl-field__label">{t("auth.password")}</label>
					<Link href="/forgot-password" className="hl-link hl-link--small">
						{t("auth.forgotPassword")}
					</Link>
				</div>
				<input
					id="password"
					name="password"
					type="password"
					className="hl-field__input"
					autoComplete="current-password"
					aria-invalid={error ? true : undefined}
					aria-describedby={error ? "login-error" : undefined}
					required
				/>
			</div>
			{errorBlock}
			<TurnstileField resetSignal={turnstileReset} />
			<button type="submit" className="hl-submit" disabled={loading}>
				<span>{loading ? t("auth.signingIn") : t("auth.signIn")}</span>
				<span aria-hidden="true">→</span>
			</button>
		</form>
	);
}
