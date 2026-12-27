// The profile photo and the CV, which the owner adds to src/assets. Vite looks
// for them when it builds the page, so a file that isn't there is undefined
// here instead of a broken image or link.

const photos = import.meta.glob<string>("../assets/profile.{jpg,jpeg,png,webp}", {
  eager: true,
  query: "?url",
  import: "default",
  caseSensitive: false,
});

const cvs = import.meta.glob<string>("../assets/cv.pdf", {
  eager: true,
  query: "?url",
  import: "default",
  caseSensitive: false,
});

export const photoUrl = Object.values(photos)[0];
export const cvUrl = Object.values(cvs)[0];
