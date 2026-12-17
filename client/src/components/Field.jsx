export default function Field({ label, htmlFor, error, hint, children }) {
  return (
    <div className="field">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <small className="field-error">{error}</small> : null}
      {hint ? <small className="hint">{hint}</small> : null}
    </div>
  );
}
