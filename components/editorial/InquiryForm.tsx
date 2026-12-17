"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SuccessAlert } from "@/components/feedback/SuccessAlert";
import Script from "next/script";
import { useRouter, useSearchParams } from "next/navigation";
import {
  formCatalog,type CatalogOptions,
  validate,
  type Answers,
  type Kind,
} from "@/config/inquiry";

interface Widget {
  render(node: HTMLElement, config: Record<string, unknown>): string;
  remove(id: string): void;
}
declare global {
  interface Window {
    turnstile?: Widget;
  }
}
function Verification({ kind, onToken }: { kind: Kind; onToken: (s: string) => void }) {
  const node = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!ready || !window.turnstile || !node.current) return;
    const api = window.turnstile;
    const widget = api.render(node.current, {
      sitekey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
      action: kind,
      size: "flexible",
      callback: onToken,
      "expired-callback": () => onToken(""),
      "error-callback": () => {
        onToken("");
        setError(true);
      },
    });
    return () => {
      api.remove(widget);
      onToken("");
    };
  }, [kind, onToken, ready]);
  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setReady(true)}
        onError={() => setError(true)}
      />
      <div ref={node} />
      {error && <p role="alert">Verification could not load. Refresh the page and try again.</p>}
    </>
  );
}
export function InquiryForm({ kind, enabled, verify,options }: { options:CatalogOptions;kind: Kind; enabled: boolean; verify: boolean }) {
  const {steps,contactFields,bookingFields}=formCatalog(options);
  const search = useSearchParams();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>(() => ({
    service: options.service.find(s=>s===search.get("service"))??"",
    package: options.package.find(s=>s===search.get("package"))??"",
  }));
  const [errors, setErrors] = useState<Answers>({});
  const [consent, setConsent] = useState(false);
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [reference, setReference] = useState("");
  const id = useRef("");
  const title = useRef<HTMLHeadingElement>(null);
  const booking = kind === "booking";
  const last = !booking || step === steps.length - 1;
  const fields = booking ? steps[step].fields : contactFields;
  function changeStep(next: number) {
    setStep(next);
    setStatus("");
    setErrors({});
    requestAnimationFrame(() => title.current?.focus());
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const problems = validate(last && booking ? bookingFields : fields, answers);
    setErrors(problems);
    if (Object.keys(problems).length) {
      const key = Object.keys(problems)[0];
      if (last && booking) setStep(steps.findIndex((s) => s.fields.some((f) => f.key === key)));
      requestAnimationFrame(() => document.getElementById("field-" + key)?.focus());
      return;
    }
    if (!last) {
      changeStep(step + 1);
      return;
    }
    if (!enabled || !consent || (verify && !token)) {
      setStatus("Complete the required submission checks.");
      return;
    }
    setBusy(true);
    setStatus("");
    try {
      id.current ||= crypto.randomUUID();
      const response = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, answers, consent, token, id: id.current }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 422 && data.errors) {
          setErrors(data.errors);
          const key = Object.keys(data.errors)[0];
          if (booking) setStep(steps.findIndex(s => s.fields.some(f => f.key === key)));
          requestAnimationFrame(() => document.getElementById("field-" + key)?.focus());
        }
        throw Error(data.error);
      }
      if (booking) {
        router.push("/booking/confirmation");
        router.refresh();
        return;
      }
      setReference(data.reference);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to submit. Please try again.");
      setToken("");
      setAttempt((n) => n + 1);
    } finally {
      setBusy(false);
    }
  }
  if (reference)
    return (
      <SuccessAlert>
        <h2>Thank you for getting in touch.</h2>
        <p>
          Your inquiry reference is <strong>{reference}</strong>. The studio will review your
          message.
        </p>
      </SuccessAlert>
    );
  return (
    <form className="ed-form" noValidate onSubmit={submit}>
      {!enabled && (
        <p className="ed-notice">
          Online submission is currently closed. You can review the information the studio will need
          here.
        </p>
      )}
      <small>{booking ? "Step " + (step + 1) + " of 5" : "Studio inquiry"}</small>
      <h2 ref={title} tabIndex={-1}>
        {booking ? steps[step].title : "Tell us about your plans"}
      </h2>
      {booking && step === 1 && (
        <p>
          Consultation times are in Dallas local time (America/Chicago). Your requested time is
          subject to studio approval.
        </p>
      )}
      <div className="ed-fields">
        {fields.map((f) => {
          const shared = {
            id: "field-" + f.key,
            name: f.key,
            value: answers[f.key] ?? "",
            required: f.required,
            "aria-invalid": !!errors[f.key],
            "aria-describedby": errors[f.key] ? "error-" + f.key : undefined,
            onChange: (
              e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
            ) => setAnswers({ ...answers, [f.key]: e.target.value }),
          };
          return (
            <label key={f.key} htmlFor={shared.id} className="ed-field">
              {f.label}
              {f.required ? " (required)" : ""}
              {f.options ? (
                <select {...shared}>
                  <option value="">Select an option</option>
                  {f.options.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              ) : f.type === "textarea" ? (
                <textarea {...shared} maxLength={f.max ?? 160} rows={4} />
              ) : (
                <input
                  {...shared}
                  type={f.type ?? "text"}
                  min={f.type === "number" ? 0 : undefined}
                  maxLength={f.max ?? 160}
                />
              )}
              {errors[f.key] && (
                <span id={"error-" + f.key} className="ed-error">
                  {errors[f.key]}
                </span>
              )}
            </label>
          );
        })}
      </div>
      {last &&
        booking &&
        steps.slice(0, -1).map((s, i) => (
          <section key={s.title} className="ed-review">
            <h3>{s.title}</h3>
            <dl>
              {s.fields.map((f) => (
                <div key={f.key}>
                  <dt>{f.label}</dt>
                  <dd>{answers[f.key] || "Not specified"}</dd>
                </div>
              ))}
            </dl>
            <button type="button" onClick={() => changeStep(i)}>
              Edit {s.title.toLowerCase()}
            </button>
          </section>
        ))}
      {last && (
        <>
          <label className="ed-consent">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />{" "}
            I consent to the studio using these details to respond to my request.
          </label>
          <Link href="/privacy-policy" target="_blank">
            Read privacy information ↗
          </Link>
          {enabled && verify && <Verification key={attempt} kind={kind} onToken={setToken} />}
        </>
      )}
      <div className="ed-links">
        {step > 0 && (
          <button type="button" disabled={busy} onClick={() => changeStep(step - 1)}>
            ← Back
          </button>
        )}
        <button className="ed-button" disabled={busy || (last && (!enabled || !consent || (verify && !token)))}>
          {busy ? "Submitting…" : last ? "Submit request" : "Continue →"}
        </button>
      </div>
      <p role="status">{status}</p>
    </form>
  );
}
