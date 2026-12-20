import { Alert, Skeleton } from "@q9stack/design-system";
import { useCopy } from "../copy/copy.tsx";
import { useSessionState, type SessionState } from "../lib/session.ts";
import { AccountCard } from "./AccountCard.tsx";
import { HomeShell } from "./HomeShell.tsx";
import { SessionStatus } from "./SessionStatus.tsx";
import { SlugCheckCard } from "./SlugCheckCard.tsx";
import { WorkspacesPanel } from "./WorkspacesPanel.tsx";

export function AccountHome() {
  const session = useSessionState();
  return (
    <HomeShell status={<SessionStatus session={session} />}>
      <SessionContent status={session.status} />
    </HomeShell>
  );
}

function SessionContent({ status }: { readonly status: SessionState["status"] }) {
  const copy = useCopy();
  if (status === "pending") return <Skeleton shape="block" />;
  if (status === "signedIn") return <WorkspacesPanel />;
  return (
    <>
      {status === "unavailable" ? (
        <Alert tone="danger">{copy.sessionUnavailable}</Alert>
      ) : (
        <AccountCard />
      )}
      <SlugCheckCard />
    </>
  );
}
