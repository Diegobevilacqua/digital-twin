// Wrangler puts these files in the Worker's bundle as text, so there is nothing
// to fetch or store at run time. The "rules" in wrangler.jsonc make this work.
//
// A new file in /knowledge isn't used until it's added here.
import backendEngineering from "../../../knowledge/projects/backend-engineering.md";
import education from "../../../knowledge/education.md";
import experience from "../../../knowledge/experience.md";
import profile from "../../../knowledge/profile.md";
import skills from "../../../knowledge/skills.md";

/** The names in the lists of skills.md, which look like "- **Java:** Used at...". */
export const documentedSkills: readonly string[] = Array.from(
  skills.matchAll(/^- \*\*(.+?):\*\*/gm),
  (match) => match[1] ?? "",
);

export const knowledgeDocuments: readonly string[] = [
  profile,
  experience,
  skills,
  education,
  backendEngineering,
];
