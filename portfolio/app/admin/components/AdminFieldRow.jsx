import { adminHint, adminLabel, adminRow } from './adminStyles';

// Shared row layout for the admin content forms.
export default function AdminFieldRow({ children, hint, label }) {
  return (
    <div className={adminRow}>
      <div>
        <p className={adminLabel}>{label}</p>
      </div>
      <div>
        {children}
        {hint && <p className={adminHint}>{hint}</p>}
      </div>
    </div>
  );
}
