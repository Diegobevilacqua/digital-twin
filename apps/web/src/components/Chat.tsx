import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, SubmitEvent } from "react";
import { sendChatMessage } from "../api/chat";
import { chatCopy, suggestedQuestions } from "../content/chat";
import { RobotIcon, SendIcon } from "./icons";
import { CvItem } from "./links";

type EntryKind = "visitor" | "service" | "error";

interface LogEntry {
  id: number;
  kind: EntryKind;
  text: string;
}

const entryLabels: Record<EntryKind, string> = {
  visitor: "You",
  service: "Chat service",
  error: "Error",
};

export function Chat() {
  const [draft, setDraft] = useState("");
  const [entries, setEntries] = useState<readonly LogEntry[]>([]);
  const [isSending, setIsSending] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Keep the newest entry in view. The greeting on its own stays at the top.
  useEffect(() => {
    const log = logRef.current;
    if (log !== null && entries.length > 0) {
      log.scrollTop = log.scrollHeight;
    }
  }, [entries]);

  function addEntry(kind: EntryKind, text: string) {
    setEntries((current) => [...current, { id: current.length, kind, text }]);
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft.trim();
    if (message === "" || isSending) {
      return;
    }

    setIsSending(true);
    setDraft("");
    addEntry("visitor", message);

    const outcome = await sendChatMessage(message);
    if (outcome.kind === "not-implemented") {
      addEntry("service", outcome.message);
    } else {
      addEntry(
        "error",
        "The chat service is unavailable or sent an unexpected reply. Please try again later.",
      );
    }
    setIsSending(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter also confirms text in input methods such as Japanese, so it only
    // sends the message when no text is being composed.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  function fillQuestion(question: string) {
    setDraft(question);
    inputRef.current?.focus();
  }

  function renderQuestion(question: string) {
    return (
      <li key={question}>
        <button type="button" onClick={() => fillQuestion(question)}>
          {question}
        </button>
      </li>
    );
  }

  return (
    <section className="chat panel" aria-labelledby="chat-heading">
      <h2 id="chat-heading" className="visually-hidden">
        Chat
      </h2>

      <div
        ref={logRef}
        className="chat-log"
        role="log"
        aria-live="polite"
        aria-label="Conversation"
        tabIndex={0}
      >
        <ol>
          <li className="entry entry-service">
            <RobotIcon />
            <p id="chat-greeting" className="bubble">
              {chatCopy.greeting}
            </p>
          </li>
          {entries.map((entry) => (
            <li key={entry.id} className={`entry entry-${entry.kind}`}>
              {entry.kind === "service" && <RobotIcon />}
              <p className="bubble">
                <span className={entry.kind === "error" ? "error-label" : "visually-hidden"}>
                  {entryLabels[entry.kind]}:{" "}
                </span>
                {entry.text}
              </p>
            </li>
          ))}
        </ol>
      </div>

      <div className="composer">
        <form className="input-row" onSubmit={handleSubmit}>
          <label htmlFor="chat-input" className="visually-hidden">
            Your question
          </label>
          <textarea
            ref={inputRef}
            id="chat-input"
            rows={1}
            required
            placeholder="Ask my Digital Twin about my experience, skills or projects…"
            value={draft}
            onChange={(event) => setDraft(event.currentTarget.value)}
            onKeyDown={handleKeyDown}
            aria-describedby="chat-greeting chat-hint"
          />
          <p id="chat-hint" className="visually-hidden">
            Press Enter to send, or Shift + Enter for a new line.
          </p>
          {/* aria-disabled rather than disabled, which would drop keyboard focus. */}
          <button type="submit" aria-disabled={isSending}>
            <SendIcon />
            <span className="visually-hidden">{isSending ? "Sending…" : "Send"}</span>
          </button>
        </form>

        <ul className="chips" aria-label="Suggested questions">
          {suggestedQuestions.map(renderQuestion)}
          <CvItem />
        </ul>
      </div>
    </section>
  );
}
