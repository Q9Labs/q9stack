import {
  Alert,
  AppShell,
  applyTheme,
  Button,
  Heading,
  Nav,
  NavItem,
  Row,
  Skeleton,
  Stack,
  Text,
  useAppearanceTheme,
} from "@q9stack/design-system";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { AccountCard } from "../components/AccountCard.tsx";
import { SessionStatus } from "../components/SessionStatus.tsx";
import { SlugCheckCard } from "../components/SlugCheckCard.tsx";
import { WorkspacesPanel } from "../components/WorkspacesPanel.tsx";
import { useCopy, useLocaleToggle } from "../copy/copy.tsx";
import { isBackendConfigured } from "../lib/backend.tsx";
import { useSessionState, type SessionState } from "../lib/session.ts";

export const Route = createFileRoute("/")({
  component: isBackendConfigured ? AccountHome : SetupHome,
});

function SetupHome() {
  const copy = useCopy();
  return (
    <HomeShell status={null}>
      <Alert title={copy.setupTitle}>{copy.setupDescription}</Alert>
      <SlugCheckCard />
    </HomeShell>
  );
}

function AccountHome() {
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

function HomeShell({
  status,
  children,
}: {
  readonly status: ReactNode;
  readonly children: ReactNode;
}) {
  const copy = useCopy();
  const toggleLocale = useLocaleToggle();
  const theme = useAppearanceTheme();

  return (
    <AppShell
      sidebar={
        <Stack gap="lg">
          <Text weight="medium">{copy.appTitle}</Text>
          <Nav label={copy.navLabel}>
            <NavItem render={<Link to="/" activeOptions={{ exact: true }} />}>
              {copy.navOverview}
            </NavItem>
          </Nav>
          {status}
        </Stack>
      }
      topbar={
        <Row justify="between">
          <Heading size="title">{copy.pageTitle}</Heading>
          <Row>
            <Button tone="ghost" size="sm" onClick={toggleLocale}>
              {copy.switchLanguage}
            </Button>
            <Button
              tone="ghost"
              size="sm"
              onClick={() => applyTheme(theme === "light" ? "dark" : "light")}
            >
              {theme === "light" ? copy.switchToDark : copy.switchToLight}
            </Button>
          </Row>
        </Row>
      }
    >
      <Stack gap="lg">{children}</Stack>
    </AppShell>
  );
}
