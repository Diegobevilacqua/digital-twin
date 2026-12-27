import { profile } from "./profile";

type ChatStatus = "coming-soon" | "online";

/**
 * Change this to "online" once /api/chat returns real answers. It switches the
 * status pill and the greeting together.
 */
export const chatStatus: ChatStatus = "coming-soon";

interface ChatCopy {
  status: string;
  greeting: string;
}

const copyByStatus: Record<ChatStatus, ChatCopy> = {
  "coming-soon": {
    status: "Chat coming soon",
    greeting: `Hi, I’m ${profile.name}’s Digital Twin. The chat is still being built, so I can’t answer questions yet.`,
  },
  online: {
    status: "Online / AI Active",
    greeting: `Hi, I’m ${profile.name}’s Digital Twin. What would you like to know about my experience, projects or education?`,
  },
};

export const chatCopy = copyByStatus[chatStatus];

/** Clicking one puts it in the chat input. */
export const suggestedQuestions = [
  "What is your tech stack?",
  "Tell me about your education",
  "Show me your latest projects",
];
