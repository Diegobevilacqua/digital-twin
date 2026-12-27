import { cvUrl } from "../content/files";
import { profile } from "../content/profile";

// Links that may not exist yet. A missing one renders nothing.

export function CvLink() {
  if (cvUrl === undefined) {
    return null;
  }
  return (
    <a className="cv-link" href={cvUrl} download={`${profile.name} CV.pdf`}>
      My Resume
    </a>
  );
}
