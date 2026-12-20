import {
  AppShell,
  applyTheme,
  Button,
  Heading,
  Nav,
  NavItem,
  Row,
  Stack,
  Text,
  useAppearanceTheme,
} from "@q9stack/design-system";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useCopy, useLocaleToggle } from "../copy/copy.tsx";

export function HomeShell({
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
