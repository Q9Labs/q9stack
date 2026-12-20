import { Button, Text, useToast } from "@q9stack/design-system";
import { useCopy } from "../copy/copy.tsx";
import { signOut } from "../lib/account.ts";
import type { SessionState } from "../lib/session.ts";

export function SessionStatus({ session }: { readonly session: SessionState }) {
  const copy = useCopy();
  const toast = useToast();
  const endSession = async () => {
    if (!(await signOut())) toast.show({ title: copy.signOutFailed, tone: "danger" });
  };

  if (session.status === "signedIn") {
    return (
      <>
        <Text tone="subtle" size="small">
          {session.email}
        </Text>
        <Button size="sm" onClick={() => void endSession()}>
          {copy.signOutAction}
        </Button>
      </>
    );
  }
  return (
    <Text tone="subtle" size="small">
      {session.status === "pending" ? copy.sessionPending : copy.signedOutStatus}
    </Text>
  );
}
