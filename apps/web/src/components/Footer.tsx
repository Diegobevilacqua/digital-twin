import type { ReactNode } from "react";
import { profile } from "../content/profile";
import { GitHubIcon, LinkedInIcon, MailIcon } from "./icons";

interface SocialLink {
  label: string;
  url: string | undefined;
  icon: ReactNode;
  /** Email opens the visitor's email app, so it stays in the same tab. */
  opensNewTab: boolean;
}

const socialLinks: readonly SocialLink[] = [
  {
    label: "Email",
    url: profile.email === undefined ? undefined : `mailto:${profile.email}`,
    icon: <MailIcon />,
    opensNewTab: false,
  },
  { label: "GitHub", url: profile.links.github, icon: <GitHubIcon />, opensNewTab: true },
  { label: "LinkedIn", url: profile.links.linkedin, icon: <LinkedInIcon />, opensNewTab: true },
];

export function Footer() {
  const configuredLinks = socialLinks.filter((link) => link.url !== undefined);

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-profile">
          <p className="footer-name">{profile.name}</p>
          <p className="footer-description">{profile.description}</p>
          <p className="footer-copyright">
            © {new Date().getFullYear()} {profile.name}. All rights reserved.
          </p>
        </div>

        {configuredLinks.length > 0 && (
          <nav aria-label="Contact and social profiles">
            <ul className="footer-links">
              {configuredLinks.map((link) => (
                <li key={link.label}>
                  {link.opensNewTab ? (
                    <a href={link.url} target="_blank" rel="noopener noreferrer">
                      {link.icon}
                      <span className="visually-hidden">{link.label} (opens in a new tab)</span>
                    </a>
                  ) : (
                    <a href={link.url}>
                      {link.icon}
                      <span className="visually-hidden">{link.label}</span>
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </footer>
  );
}
