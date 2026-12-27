import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, SubmitEvent } from "react";
import { MAX_MESSAGE_LENGTH, sendChatMessage, type ChatMessage } from "../api/chat";
import { chatCopy, suggestedQuestions } from "../content/chat";
import { photoUrl } from "../content/files";
import { RobotIcon, SendIcon } from "./icons";

type EntryKind = "visitor" | "service" | "error";

interface LogEntry {
  id: number;
  kind: EntryKind;
  text: string;
}

const entryLabels: Record<EntryKind, string> = {
  visitor: "You",
  service: "AI Digital Twin",
  error: "Error",
};

/** The photo next to each answer, or the robot until the owner adds one. The
    empty alt is because the messages already say who wrote them. */
function AnswerAvatar() {
  return photoUrl === undefined ? (
    <RobotIcon />
  ) : (
    <img className="chat-avatar" src={photoUrl} alt="" />
  );
}

export function Chat() {
  const [draft, setDraft] = useState("");
  const [entries, setEntries] = useState<readonly LogEntry[]>([]);
  // Only answered questions, so the model never sees a question without its answer.
  const [history, setHistory] = useState<readonly ChatMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const chatRef = useRef<HTMLElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const lastQuestionRef = useRef<HTMLLIElement>(null);

  // Show the latest question at the top of the log, so that a long answer can be
  // read from its start. A short one leaves the log at its end. Then bring the
  // whole chat into the window, because it grows with the conversation.
  useEffect(() => {
    const log = logRef.current;
    const lastQuestion = lastQuestionRef.current;
    if (log !== null && lastQuestion !== null) {
      log.scrollTop = lastQuestion.offsetTop - 16;
      chatRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [entries, isSending]);

  const lastQuestionId = entries.findLast((entry) => entry.kind === "visitor")?.id;

  function addEntry(kind: EntryKind, text: string) {
    setEntries((current) => [...current, { id: current.length, kind, text }]);
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft.trim();
    if (message === "" || isSending) {
      return;
    }
    setDraft("");
    void send(message);
  }

  /** Suggested questions leave whatever the visitor was typing in the input. */
  function sendQuestion(question: string) {
    if (!isSending) {
      void send(question);
    }
  }

  async function send(message: string) {
    setIsSending(true);
    addEntry("visitor", message);

    const outcome = await sendChatMessage(message, history);
    if (outcome.kind === "answer") {
      addEntry("service", outcome.answer);
      setHistory([
        ...history,
        { role: "user", content: message },
        { role: "assistant", content: outcome.answer },
      ]);
    } else {
      addEntry("error", outcome.message);
      // Put the question back so it can be sent again, unless there's a new one.
      setDraft((current) => (current === "" ? message : current));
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

  function renderQuestion(question: string) {
    return (
      <li key={question}>
        <button type="button" aria-disabled={isSending} onClick={() => sendQuestion(question)}>
          {question}
        </button>
      </li>
    );
  }

  return (
    <section ref={chatRef} className="chat panel" aria-labelledby="chat-heading">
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
            <AnswerAvatar />
            <p id="chat-greeting" className="bubble">
              {chatCopy.greeting}
            </p>
          </li>
          {entries.map((entry) => (
            <li
              key={entry.id}
              ref={entry.id === lastQuestionId ? lastQuestionRef : null}
              className={`entry entry-${entry.kind}`}
            >
              {entry.kind === "service" && <AnswerAvatar />}
              <p className="bubble">
                <span className={entry.kind === "error" ? "error-label" : "visually-hidden"}>
                  {entryLabels[entry.kind]}:{" "}
                </span>
                {entry.text}
              </p>
            </li>
          ))}
          {isSending && (
            <li className="entry entry-service entry-typing">
              <AnswerAvatar />
              <p className="bubble">
                <span className="visually-hidden">Writing an answer…</span>
                <span className="typing-dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
              </p>
            </li>
          )}
        </ol>
      </div>

      <div className="composer">
        <ul className="chips" aria-label="Suggested questions">
          {suggestedQuestions.map(renderQuestion)}
        </ul>

        <form className="input-row" onSubmit={handleSubmit}>
          <label htmlFor="chat-input" className="visually-hidden">
            Your question
          </label>
          <textarea
            id="chat-input"
            rows={1}
            required
            maxLength={MAX_MESSAGE_LENGTH}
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
      </div>
    </section>
  );
}
