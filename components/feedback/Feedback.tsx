"use client";

import { useCallback, useState } from "react";
import { SuccessAlert } from "./SuccessAlert";

type Feedback = { ok: boolean; message: string };

export function useFeedback() {
  const [feedback, setFeedback] = useState<Feedback>({ ok: false, message: "" });
  const setMessage = useCallback((message: string) => setFeedback({ ok: false, message }), []);
  const setSuccess = (message: string) => setFeedback({ ok: true, message });
  return { feedback, setFeedback, setMessage, setSuccess };
}

export function FeedbackMessage({ feedback, onDismiss, className }: {
  feedback: Feedback; onDismiss?: () => void; className?: string;
}) {
  if (!feedback.message) return null;
  if (feedback.ok) return <SuccessAlert onDismiss={onDismiss}>{feedback.message}</SuccessAlert>;
  return <p role="status" className={className}>{feedback.message}
    {onDismiss && <button type="button" onClick={onDismiss} aria-label="Dismiss message">×</button>}
  </p>;
}
