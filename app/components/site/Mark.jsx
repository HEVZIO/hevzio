/** The Starfault wordmark, drawn in whatever text color surrounds it. The shapes live in public/img. */
export function Mark({className = ''}) {
  return <span className={`mark ${className}`} role="img" aria-label="Starfault" />;
}
