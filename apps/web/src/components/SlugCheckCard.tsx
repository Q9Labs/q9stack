import { Alert, Button, Card, Heading, Row, Stack } from "@q9stack/design-system";
import { parseWorkspaceSlug } from "@q9stack/domain";
import * as Option from "effect/Option";
import { useState, type FormEvent } from "react";
import { useCopy } from "../copy/copy.tsx";
import { SlugField } from "./SlugField.tsx";

/** Runs the shared domain rule in the browser, so it works before any backend exists. */
export function SlugCheckCard() {
  const copy = useCopy();
  const [slug, setSlug] = useState("");
  const [checked, setChecked] = useState(false);
  const valid = Option.isSome(parseWorkspaceSlug(slug));

  const checkSlug = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setChecked(true);
  };

  return (
    <Card>
      <form onSubmit={checkSlug} noValidate>
        <Stack>
          <Heading level={2}>{copy.workspaceHeading}</Heading>
          <SlugField
            slug={slug}
            error={checked && !valid ? copy.workspaceFailures.invalid_slug : undefined}
            onSlugChange={(next) => {
              setSlug(next);
              setChecked(false);
            }}
          />
          {checked && valid ? <Alert tone="success">{copy.workspaceSlugValid}</Alert> : null}
          <Row>
            <Button tone="primary" type="submit">
              {copy.checkSlugAction}
            </Button>
          </Row>
        </Stack>
      </form>
    </Card>
  );
}
