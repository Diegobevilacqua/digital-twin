// Small inline icons. They're decorative, so assistive technology skips them.

/** Also drawn in public/favicon.svg. */
export function RobotIcon() {
  return (
    <svg
      className="robot-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3.5v3M1.75 11v3.5M22.25 11v3.5M9 15.5h6" />
      <rect x="4" y="6.5" width="16" height="12.5" rx="3.5" />
      <g fill="currentColor" stroke="none">
        <circle cx="12" cy="2.75" r="1.25" />
        <circle cx="8.75" cy="11.5" r="1.4" />
        <circle cx="15.25" cy="11.5" r="1.4" />
      </g>
    </svg>
  );
}

export function SendIcon() {
  return (
    <svg
      className="send-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21.5 2.5 2.5 9.5l8 4 4 8zM21.5 2.5l-11 11" />
    </svg>
  );
}

/** Stands in for the profile photo until the owner adds one. */
export function SilhouetteIcon() {
  return (
    <svg className="silhouette" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="39" r="17" />
      <path d="M16 100c0-23 15-36 34-36s34 13 34 36z" />
    </svg>
  );
}
