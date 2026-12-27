import { cvUrl } from "../content/files";
import { profile } from "../content/profile";

// List items for links that may not exist yet. A missing one renders nothing.

export function CvItem() {
  if (cvUrl === undefined) {
    return null;
  }
  return (
    <li>
      <a href={cvUrl} download={`${profile.name} CV.pdf`}>
        Download CV
      </a>
    </li>
  );
}
