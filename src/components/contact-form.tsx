"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";

import type {
  ContactErrorCode,
  ContactFieldErrorCode,
  ContactFormState,
} from "@/lib/contact";

const LABEL = "font-semibold";
const FIELD_ERROR = "text-[0.9375rem] text-destructive";

const FIELD_ERROR_KEYS: Record<ContactFieldErrorCode, string> = {
  name_required: "errorNameRequired",
  email_required: "errorEmailRequired",
  email_invalid: "errorEmailInvalid",
};

const ERROR_KEYS: Record<ContactErrorCode, string> = {
  validation_failed: "errorValidation",
  rate_limited: "errorRateLimited",
  invalid_form: "errorInvalidForm",
  send_failed: "errorRetry",
};

export function ContactForm() {
  const t = useTranslations("contactForm");
  const [state, setState] = useState<ContactFormState>({ ok: false });
  const [pending, setPending] = useState(false);

  function mapError(code?: string): string {
    if (!code) return t("errorGeneric");
    const key = ERROR_KEYS[code as ContactErrorCode];
    return key ? t(key) : t("errorGeneric");
  }

  function mapFieldError(code?: ContactFieldErrorCode): string | undefined {
    if (!code) return undefined;
    return t(FIELD_ERROR_KEYS[code]);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setState({ ok: false });

    const form = event.currentTarget;

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        body: new FormData(form),
      });
      const data = (await res.json()) as ContactFormState;

      if (data.ok) {
        setState({ ok: true });
        form.reset();
      } else {
        setState({
          ok: false,
          error: data.error,
          fieldErrors: data.fieldErrors,
        });
      }
    } catch {
      setState({
        ok: false,
        error: "send_failed",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="m-each flex flex-col gap-5">
      <div
        className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
        aria-hidden="true"
      >
        <label htmlFor="company">Company</label>
        <input
          id="company"
          name="company"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      {state.ok && !pending && (
        <p
          role="status"
          aria-live="polite"
          className="rounded-md bg-brand-soft px-4 py-3"
        >
          {t("success")}
        </p>
      )}

      {state.error && (
        <p
          role="alert"
          aria-live="polite"
          className="rounded-md bg-destructive/10 px-4 py-3 text-destructive"
        >
          {mapError(state.error)}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor="name" className={LABEL}>
          {t("name")}
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          autoComplete="name"
          maxLength={100}
          aria-invalid={Boolean(state.fieldErrors?.name)}
          aria-describedby={state.fieldErrors?.name ? "name-error" : undefined}
          className="field-input"
        />
        {state.fieldErrors?.name && (
          <p id="name-error" className={FIELD_ERROR}>
            {mapFieldError(state.fieldErrors.name)}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="email" className={LABEL}>
          {t("email")}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          maxLength={254}
          placeholder={t("emailPlaceholder")}
          aria-invalid={Boolean(state.fieldErrors?.email)}
          aria-describedby={
            state.fieldErrors?.email ? "email-error" : undefined
          }
          className="field-input"
        />
        {state.fieldErrors?.email && (
          <p id="email-error" className={FIELD_ERROR}>
            {mapFieldError(state.fieldErrors.email)}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="context" className={LABEL}>
          {t("context")}
        </label>
        <textarea
          id="context"
          name="context"
          rows={6}
          maxLength={5000}
          placeholder={t("contextPlaceholder")}
          className="field-input resize-y"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="btn btn-primary w-fit"
      >
        {pending ? t("sending") : t("submit")}
      </button>
    </form>
  );
}
