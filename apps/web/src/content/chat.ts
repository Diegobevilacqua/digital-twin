import { profile } from "./profile";

type ChatStatus = "coming-soon" | "online";

/**
 * Switches the status pill and the greeting together. It's a fixed setting, not
 * a live check of the API: use "coming-soon" to take the chat offline.
 */
export const chatStatus: ChatStatus = "online";

interface ChatCopy {
  status: string;
  greeting: string;
}

const copyByStatus: Record<ChatStatus, ChatCopy> = {
  "coming-soon": {
    status: "Chat coming soon",
    greeting: `Hi, I’m ${profile.name}’s AI Digital Twin. The chat is still being built, so I can’t answer questions yet.`,
  },
  online: {
    status: "Online / AI Active",
    greeting: `Hi, I’m ${profile.name}’s AI Digital Twin. What would you like to know about my experience, projects or education?`,
  },
};

export const chatCopy = copyByStatus[chatStatus];

/** Clicking one puts it in the chat input. */
export const suggestedQuestions = [
  "What is your tech stack?",
  "Tell me about your education",
  "Show me your latest projects",
];
