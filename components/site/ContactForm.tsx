"use client";

import { useState, type FormEvent } from "react";
import type { UiStrings } from "@/lib/ui-strings";

/** The contact form: posts to the site's own Worker, which stores the message in D1. */
export function ContactForm({ t, id = "form" }: { t: UiStrings; id?: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error" | "invalid">("idle");
  const [statusText, setStatusText] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const message = String(data.get("message") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    if (!message) {
      setState("invalid");
      setStatusText(t.contactEmptyMessage);
      return;
    }
    setState("sending");
    setStatusText(t.contactSending);
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") ?? "").trim(),
          email,
          message,
        }),
      });
      if (response.ok) {
        setState("sent");
        setStatusText(t.contactSuccess);
        form.reset();
      } else {
        setState("error");
        setStatusText(t.contactError);
      }
    } catch {
      setState("error");
      setStatusText(t.contactError);
    }
  }

  return (
    <form className="contact-form" id={id} data-shipsite-contact onSubmit={onSubmit} data-state={state === "sending" ? "working" : state === "sent" ? "success" : state === "error" || state === "invalid" ? "error" : "idle"}>
      <div className="contact-row">
        <div className="contact-field">
          <label htmlFor={`${id}-name`}>{t.contactName} <span className="contact-optional">{t.contactNameOptional}</span></label>
          <input id={`${id}-name`} name="name" type="text" autoComplete="name" />
        </div>
        <div className="contact-field">
          <label htmlFor={`${id}-email`}>{t.contactEmail}</label>
          <input id={`${id}-email`} name="email" type="email" autoComplete="email" required />
          <p className="contact-hint">{t.contactEmailHint}</p>
        </div>
      </div>
      <div className="contact-field">
        <label htmlFor={`${id}-message`}>{t.contactMessage}</label>
        <textarea id={`${id}-message`} name="message" rows={6} required />
      </div>
      <div className="contact-actions">
        <button type="submit" className="ss-primary contact-submit" disabled={state === "sending"}>
          {state === "sending" ? t.contactSending : t.contactSubmit}
        </button>
        <p className="ss-status" data-state={state === "sent" ? "success" : state === "error" || state === "invalid" ? "error" : undefined} data-shipsite-status role="status" aria-live="polite">
          {statusText}
        </p>
      </div>
    </form>
  );
}
