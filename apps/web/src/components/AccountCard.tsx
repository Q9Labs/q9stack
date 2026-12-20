import { Alert, Button, Card, Field, Heading, Input, Row, Stack } from "@q9stack/design-system";
import { useState, type FormEvent } from "react";
import { useCopy } from "../copy/copy.tsx";
import {
  submitAccount,
  type AccountDraft,
  type AccountFailure,
  type AccountMode,
} from "../lib/account.ts";

const MIN_PASSWORD_LENGTH = 8;

type Submission = "idle" | "sending" | AccountFailure;

export function AccountCard() {
  const copy = useCopy();
  const [mode, setMode] = useState<AccountMode>("signIn");
  const [draft, setDraft] = useState<AccountDraft>({ name: "", email: "", password: "" });
  const [submission, setSubmission] = useState<Submission>("idle");
  const signingUp = mode === "signUp";

  const edit = (change: Partial<AccountDraft>) => {
    setDraft((current) => ({ ...current, ...change }));
    setSubmission("idle");
  };
  const switchMode = () => {
    setMode(signingUp ? "signIn" : "signUp");
    setSubmission("idle");
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmission("sending");
    setSubmission((await submitAccount(mode, draft)) ?? "idle");
  };

  return (
    <Card>
      <form onSubmit={(event) => void submit(event)}>
        <Stack>
          <Heading level={2}>{signingUp ? copy.signUpHeading : copy.signInHeading}</Heading>
          {signingUp ? (
            <Field label={copy.personNameLabel}>
              <Input
                value={draft.name}
                required
                autoComplete="name"
                onChange={(event) => edit({ name: event.target.value })}
              />
            </Field>
          ) : null}
          <Field label={copy.emailLabel}>
            <Input
              type="email"
              value={draft.email}
              required
              autoComplete="email"
              dir="ltr"
              onChange={(event) => edit({ email: event.target.value })}
            />
          </Field>
          <Field label={copy.passwordLabel} hint={signingUp ? copy.newPasswordHint : undefined}>
            <Input
              type="password"
              value={draft.password}
              required
              minLength={signingUp ? MIN_PASSWORD_LENGTH : undefined}
              autoComplete={signingUp ? "new-password" : "current-password"}
              dir="ltr"
              onChange={(event) => edit({ password: event.target.value })}
            />
          </Field>
          {submission === "idle" || submission === "sending" ? null : (
            <Alert tone="danger">{copy[submission]}</Alert>
          )}
          <Row>
            <Button tone="primary" type="submit" loading={submission === "sending"}>
              {signingUp ? copy.signUpAction : copy.signInAction}
            </Button>
            <Button tone="ghost" onClick={switchMode}>
              {signingUp ? copy.signInSwitch : copy.signUpSwitch}
            </Button>
          </Row>
        </Stack>
      </form>
    </Card>
  );
}
