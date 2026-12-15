import type { ReactNode } from "react";
import styles from "./SuccessAlert.module.css";

export function SuccessAlert({ children, onDismiss }: { children: ReactNode; onDismiss?: () => void }) {
  return (
    <div className={styles.alert} role="status" aria-atomic="true">
      <span className={styles.check} aria-hidden="true">✓</span>
      <div className={styles.content}>{children}</div>
      {onDismiss && <button type="button" className={styles.dismiss} onClick={onDismiss} aria-label="Dismiss message">×</button>}
    </div>
  );
}
