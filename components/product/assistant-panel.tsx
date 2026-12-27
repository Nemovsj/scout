"use client";

import { ArrowUp, RotateCcw, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { assistantPrompts, assistantResults } from "@/data/mock";
import { useRole } from "./role-context";
import { Badge, Button, ChatBubble, Drawer, Input, ResultCard } from "./ui";

export function AssistantPanel({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { role, label } = useRole();
  const [question, setQuestion] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  // Canned answers are per-role, so a role change starts a fresh thread.
  useEffect(() => {
    setQuestion(null);
    setDraft("");
  }, [role]);

  const results = assistantResults[role].slice(0, 3);

  function ask(value: string) {
    const next = value.trim();
    if (!next) return;
    setQuestion(next);
    setDraft("");
  }

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      title="Assistant"
      description={`${label} view · mock results`}
      width="440px"
      footer={
        <div className="w-full">
          <form
            className="flex items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              ask(draft);
            }}
          >
            <label htmlFor="assistant-input" className="sr-only">
              Ask the assistant
            </label>
            <Input
              id="assistant-input"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask about athletes, teams, events"
              className="h-9 flex-1"
              autoComplete="off"
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              aria-label="Send question"
              disabled={!draft.trim()}
            >
              <ArrowUp aria-hidden="true" className="size-4" strokeWidth={2} />
            </Button>
          </form>
          <p className="mt-2 font-data text-[9px] uppercase tracking-[0.1em] text-muted">
            Demo · canned answers · not live data
          </p>
        </div>
      }
    >
      <div className="grid gap-4">
        <div className="flex items-start gap-2.5 rounded-tile border border-line bg-canvas px-3 py-2.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-lime text-lime-ink">
            <Sparkles aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <p className="text-[12px] text-fg">
              Ask in plain language. Results are ranked by fit, location, and how
              recently a profile was updated.
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <Badge variant="outline">Beta</Badge>
              <Badge>Mock data</Badge>
            </div>
          </div>
        </div>

        {!question ? (
          <div>
            <p className="font-data text-[9.5px] uppercase tracking-[0.12em] text-muted">
              Try asking
            </p>
            <div className="mt-2 grid gap-1.5">
              {assistantPrompts[role].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => ask(prompt)}
                  className="flex items-center justify-between gap-3 rounded-tile border border-line bg-panel px-3 py-2.5 text-left text-[12px] text-fg transition-colors hover:border-line-strong hover:bg-tile"
                >
                  {prompt}
                  <ArrowUp
                    aria-hidden="true"
                    className="size-3.5 shrink-0 rotate-45 text-muted"
                    strokeWidth={1.75}
                  />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div aria-live="polite" className="grid gap-3">
            <ChatBubble from="me" body={question} time="Now" />
            <ChatBubble
              from="them"
              author="Scout Assistant"
              ai
              body={`Here are the closest matches for that. I filtered out profiles that do not fit your ${label.toLowerCase()} view, then ranked what is left.`}
            />

            <div className="grid gap-2.5">
              {results.map((result) => (
                <ResultCard key={result.id} result={result} />
              ))}
            </div>

            <Button
              size="sm"
              variant="ghost"
              className="justify-self-start"
              onClick={() => setQuestion(null)}
            >
              <RotateCcw aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
              Ask another question
            </Button>
          </div>
        )}
      </div>
    </Drawer>
  );
}
