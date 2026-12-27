import { profile } from "../content/profile";
import { RobotIcon } from "./icons";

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
    </header>
  );
}
