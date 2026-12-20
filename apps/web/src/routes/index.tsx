import { createFileRoute } from "@tanstack/react-router";
import { useCopy } from "../copy/copy.tsx";

export const Route = createFileRoute("/")({ component: PromptPage });

function PromptPage() {
  const copy = useCopy();
  return (
    <main>
      <h1>{copy.promptTitle}</h1>
      {copy.promptParagraphs.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </main>
  );
}
