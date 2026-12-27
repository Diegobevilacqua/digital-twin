export type Language = "en" | "es";

// \b only knows ASCII letters, so it breaks on words such as "trabajé".
const words = (list: string) => new RegExp(`(?<!\\p{L})(?:${list})(?!\\p{L})`, "iu");

const firstPerson: Record<Language, RegExp> = {
  en: words("I|my|me"),
  es: words(
    "yo|mi|mis|me|conmigo|soy|estoy|tengo|trabajo|trabajé|he|uso|usé|utilizo|utilicé|desarrollo|desarrollé|estudié|puedo|cuento",
  ),
};

const thirdPerson: Record<Language, RegExp> = {
  en: words("he|him|his|himself"),
  es: words("él|trabaja|trabajó|estudió|desarrolló|utilizó|se graduó|se recibió|contactarlo|contactarle|escribirle|escribiéndole"),
};

/** The one allowed way to name Diego: "Diego's AI Digital Twin" or "el gemelo digital de Diego". */
const ownName = /Diego(?: Bevilacqua)?['’]s (?:AI )?(?:Digital )?Twin|(?:gemelo digital|Digital Twin)(?: \p{L}+){0,3} de Diego(?: Bevilacqua)?/giu;

/** Returns what is wrong with the voice of an answer, or an empty list. */
export function findVoiceProblems(answer: string, language: Language): string[] {
  const text = answer.replace(ownName, "");
  const problems: string[] = [];
  if (!firstPerson[language].test(text)) {
    problems.push("doesn't use the first person");
  }
  if (/Diego/i.test(text)) {
    problems.push("names Diego as someone else");
  }
  const match = thirdPerson[language].exec(text);
  if (match) {
    problems.push(`uses the third person ("${match[0]}")`);
  }
  return problems;
}
