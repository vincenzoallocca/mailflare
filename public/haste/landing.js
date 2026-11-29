// Sign-in for the static HASTE landing (public/index.html).
//
// Same two calls as the app's LoginClient: POST /api/auth/login, then /api/auth/mfa/verify when the
// account has a second factor. The session comes back as an HttpOnly cookie plus a bearer token,
// which is kept under the key the app reads (src/lib/auth/client.ts, SESSION_STORAGE_KEY).
// No framework, so the page stays a plain asset that never runs the Worker.
(() => {
	"use strict";

	const SESSION_STORAGE_KEY = "mailflare-session-token";
	const TIMEOUT_MS = 20_000;

	const loginForm = document.getElementById("hl-login");
	const mfaForm = document.getElementById("hl-mfa");
	let challengeToken = null;

	// "Oggi" in the folio, as haste.it prints it: 29.11.2026, Rome time.
	const today = document.getElementById("hl-today");
	if (today) {
		const parts = Object.fromEntries(
			new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", year: "numeric" })
				.formatToParts(new Date())
				.map((part) => [part.type, part.value]),
		);
		today.textContent = `${parts.day}.${parts.month}.${parts.year}`;
		today.dateTime = `${parts.year}-${parts.month}-${parts.day}`;
	}

	function storedToken() {
		try {
			return localStorage.getItem(SESSION_STORAGE_KEY);
		} catch {
			return null;
		}
	}

	// Someone already signed in goes straight to the inbox, as the server-rendered page did, unless
	// they came to add another account ("Aggiungi un altro account" opens /login?add=1).
	const addingAccount = new URLSearchParams(window.location.search).get("add") === "1";
	const token = storedToken();
	if (!addingAccount) fetch("/api/auth/me", { cache: "no-store", credentials: "same-origin", headers: token ? { Authorization: `Bearer ${token}` } : {} })
		.then((response) => {
			if (response.ok) window.location.replace("/inbox");
		})
		.catch(() => {});

	/** Italian text for what the API answers; the API itself speaks English. */
	function messageFor(status, error) {
		if (status === 401 && /expired/i.test(error ?? "")) return "Il tentativo di accesso è scaduto. Ricomincia.";
		if (status === 401 && /code/i.test(error ?? "")) return "Il codice non corrisponde.";
		if (status === 401) return "Email o password non corretti.";
		if (status === 403) return "Questo account è disattivato.";
		if (status === 429) return "Troppi tentativi. Riprova tra un minuto.";
		if (status === 400) return "Controlla email e password e riprova.";
		if (status >= 500) return "Il servizio non ha risposto. Riprova tra qualche secondo.";
		return typeof error === "string" && error ? error : "Accesso non riuscito.";
	}

	function setError(form, text) {
		const box = form.querySelector(".hl-error");
		box.querySelector(".hl-error__text").textContent = text ?? "";
		box.hidden = !text;
		for (const input of form.querySelectorAll("input")) {
			if (text) input.setAttribute("aria-invalid", "true");
			else input.removeAttribute("aria-invalid");
		}
	}

	function setBusy(form, busy, label) {
		const button = form.querySelector(".hl-submit");
		button.disabled = busy;
		const text = button.querySelector(".hl-submit__label");
		if (!text.dataset.idle) text.dataset.idle = text.textContent;
		text.textContent = busy ? label : text.dataset.idle;
	}

	async function post(url, body) {
		const response = await fetch(url, {
			method: "POST",
			credentials: "same-origin",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(body),
			signal: AbortSignal.timeout(TIMEOUT_MS),
		});
		// A Cloudflare error page (for example 1102) is HTML, not JSON.
		const data = await response.json().catch(() => ({}));
		if (response.ok && typeof data.token === "string") {
			try {
				localStorage.setItem(SESSION_STORAGE_KEY, data.token);
			} catch {
				// Private mode: the HttpOnly cookie still carries the session.
			}
		}
		return { response, data };
	}

	function failure(form, caught) {
		setError(
			form,
			caught instanceof DOMException && caught.name === "TimeoutError"
				? "Accesso scaduto. Riprova."
				: "Impossibile raggiungere il servizio di accesso. Riprova.",
		);
	}

	function finish(data) {
		const target = typeof data.redirect === "string" && data.redirect.startsWith("/") && !data.redirect.startsWith("//") ? data.redirect : "/inbox";
		window.location.assign(target);
	}

	loginForm.addEventListener("submit", async (event) => {
		event.preventDefault();
		if (!loginForm.reportValidity()) return;
		setError(loginForm, null);
		setBusy(loginForm, true, "Accesso in corso…");
		try {
			const fields = new FormData(loginForm);
			const { response, data } = await post("/api/auth/login", {
				email: String(fields.get("email") ?? "").trim(),
				password: String(fields.get("password") ?? ""),
				turnstileToken: null,
			});
			if (!response.ok) {
				setError(loginForm, messageFor(response.status, data.error));
				return;
			}
			if (data.mfaRequired && data.challengeToken) {
				challengeToken = data.challengeToken;
				loginForm.hidden = true;
				mfaForm.hidden = false;
				mfaForm.querySelector("#code").focus();
				return;
			}
			finish(data);
		} catch (caught) {
			failure(loginForm, caught);
		} finally {
			setBusy(loginForm, false);
		}
	});

	mfaForm.addEventListener("submit", async (event) => {
		event.preventDefault();
		if (!challengeToken || !mfaForm.reportValidity()) return;
		setError(mfaForm, null);
		setBusy(mfaForm, true, "Verifica in corso…");
		try {
			const { response, data } = await post("/api/auth/mfa/verify", {
				challengeToken,
				code: String(new FormData(mfaForm).get("code") ?? "").trim(),
			});
			if (!response.ok) {
				// An expired challenge sends the user back to the password step.
				if (/expired/i.test(data.error ?? "")) backToPassword(messageFor(response.status, data.error));
				else setError(mfaForm, messageFor(response.status, data.error));
				return;
			}
			finish(data);
		} catch (caught) {
			failure(mfaForm, caught);
		} finally {
			setBusy(mfaForm, false);
		}
	});

	function backToPassword(message) {
		challengeToken = null;
		mfaForm.reset();
		setError(mfaForm, null);
		mfaForm.hidden = true;
		loginForm.hidden = false;
		setError(loginForm, message ?? null);
		loginForm.querySelector("#password").focus();
	}

	mfaForm.querySelector("[data-back]").addEventListener("click", () => backToPassword());
})();
