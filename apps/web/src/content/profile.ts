// Everything the page says about you. Edit this file to update your profile.
// The photo and the CV are separate files in src/assets.
//
// This file is public, both on the website and in the repository, so leave out
// private contact details, salary information and confidential information about
// employers or clients.
//
// vite.config.ts also reads this file to fill in index.html, so it can't use
// browser or Vite features such as import.meta.

type HttpsUrl = `https://${string}`;
type EmailAddress = `${string}@${string}`;

export interface Profile {
  name: string;
  /** Not shown on the page. It's the page description that link previews and search engines show. */
  headline: string;
  /** The short description in the footer. */
  description: string;
  /** Public, because the footer's "Get in touch" link shows it. The footer leaves out the link if it isn't here. */
  email?: EmailAddress;
  /** The footer leaves out a link that isn't here. */
  links: {
    linkedin?: HttpsUrl;
    github?: HttpsUrl;
  };
}

export const profile: Profile = {
  name: "Diego Bevilacqua",
  headline: "Senior Java Developer | Java, Spring Boot, AWS & Microservices",
  description: "Software Engineer building scalable backend systems and modern digital experiences.",
  email: "diegofbevilacqua1998@gmail.com",
  links: {
    linkedin: "https://www.linkedin.com/in/diego-bevilacqua/",
    github: "https://github.com/Diegobevilacqua",
  },
};
