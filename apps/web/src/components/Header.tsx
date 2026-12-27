import { profile } from "../content/profile";
import { RobotIcon } from "./icons";
import { CvLink } from "./links";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  return (
    <header className="site-header">
      {/* Browsers scroll "#top" to the start of the page, where the chat is. */}
      <a className="brand" href="#top">
        <RobotIcon />
        <span>
          <strong>{profile.name}</strong> • AI Digital Twin
        </span>
      </a>
      <div className="header-actions">
        <CvLink />
        <ThemeToggle />
      </div>
    </header>
  );
}
