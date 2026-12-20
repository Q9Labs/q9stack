import { Field, Input } from "@q9stack/design-system";
import { useCopy } from "../copy/copy.tsx";

interface SlugFieldProps {
  readonly slug: string;
  readonly error: string | undefined;
  readonly onSlugChange: (slug: string) => void;
}

export function SlugField({ slug, error, onSlugChange }: SlugFieldProps) {
  const copy = useCopy();
  return (
    <Field label={copy.workspaceSlugLabel} hint={copy.workspaceSlugHint} error={error}>
      <Input
        value={slug}
        placeholder={copy.workspaceSlugPlaceholder}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        dir="ltr"
        onChange={(event) => onSlugChange(event.target.value)}
      />
    </Field>
  );
}
