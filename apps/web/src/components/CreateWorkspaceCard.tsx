import { api } from "@q9stack/convex/api";
import {
  Alert,
  Button,
  Card,
  Field,
  Heading,
  Input,
  Row,
  Stack,
  useToast,
} from "@q9stack/design-system";
import {
  parseWorkspaceFailure,
  parseWorkspaceName,
  parseWorkspaceSlug,
  type WorkspaceFailure,
} from "@q9stack/domain";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import * as Option from "effect/Option";
import { useState, type FormEvent } from "react";
import { useCopy } from "../copy/copy.tsx";
import { SlugField } from "./SlugField.tsx";

type Failure = WorkspaceFailure["code"] | "unknown";
type Submission = "idle" | "sending" | Failure;

const failureFrom = (error: unknown): Failure => {
  const payload = error instanceof ConvexError ? error.data : undefined;
  return Option.match(parseWorkspaceFailure(payload), {
    onNone: () => "unknown" as const,
    onSome: (failure) => failure.code,
  });
};

const draftFailure = (name: string, slug: string): Failure | null => {
  if (Option.isNone(parseWorkspaceName(name))) return "invalid_name";
  if (Option.isNone(parseWorkspaceSlug(slug))) return "invalid_slug";
  return null;
};

const isSlugFailure = (submission: Submission) =>
  submission === "invalid_slug" || submission === "slug_taken";

export function CreateWorkspaceCard() {
  const copy = useCopy();
  const toast = useToast();
  const createWorkspace = useMutation(api.workspaces.create);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [submission, setSubmission] = useState<Submission>("idle");

  const messageFor = (failure: Failure): string =>
    failure === "unknown" ? copy.workspaceCreateFailed : copy.workspaceFailures[failure];
  const failure = submission === "idle" || submission === "sending" ? null : submission;
  const belongsToField = submission === "invalid_name" || isSlugFailure(submission);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const invalid = draftFailure(name, slug);
    if (invalid !== null) {
      setSubmission(invalid);
      return;
    }
    setSubmission("sending");
    try {
      await createWorkspace({ name, slug });
      setName("");
      setSlug("");
      setSubmission("idle");
      toast.show({ title: copy.workspaceCreated, tone: "success" });
    } catch (error) {
      console.error("Workspace creation failed", error);
      setSubmission(failureFrom(error));
    }
  };

  return (
    <Card>
      <form onSubmit={(event) => void submit(event)} noValidate>
        <Stack>
          <Heading level={2}>{copy.createWorkspaceHeading}</Heading>
          <Field
            label={copy.workspaceNameLabel}
            hint={copy.workspaceNameHint}
            error={submission === "invalid_name" ? messageFor(submission) : undefined}
          >
            <Input
              value={name}
              autoComplete="organization"
              onChange={(event) => {
                setName(event.target.value);
                setSubmission("idle");
              }}
            />
          </Field>
          <SlugField
            slug={slug}
            error={failure !== null && isSlugFailure(failure) ? messageFor(failure) : undefined}
            onSlugChange={(next) => {
              setSlug(next);
              setSubmission("idle");
            }}
          />
          {failure === null || belongsToField ? null : (
            <Alert tone="danger">{messageFor(failure)}</Alert>
          )}
          <Row>
            <Button tone="primary" type="submit" loading={submission === "sending"}>
              {copy.createWorkspaceAction}
            </Button>
          </Row>
        </Stack>
      </form>
    </Card>
  );
}
