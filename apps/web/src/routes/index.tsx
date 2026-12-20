import { Alert } from "@q9stack/design-system";
import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";
import { HomeShell } from "../components/HomeShell.tsx";
import { SlugCheckCard } from "../components/SlugCheckCard.tsx";
import { useCopy } from "../copy/copy.tsx";
import { isBackendConfigured } from "../lib/backendConfig.ts";

export const Route = createFileRoute("/")({
  // The component below is already lazy. Splitting it again would hide its preload from the router.
  codeSplitGroupings: [],
  component: isBackendConfigured
    ? lazyRouteComponent(() => import("../components/AccountHome.tsx"), "AccountHome")
    : SetupHome,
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
