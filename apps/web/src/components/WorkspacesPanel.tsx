import { api } from "@q9stack/convex/api";
import {
  Alert,
  Card,
  Heading,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Text,
} from "@q9stack/design-system";
import { useConvexAuth, useQuery } from "convex/react";
import { useCopy } from "../copy/copy.tsx";
import { CreateWorkspaceCard } from "./CreateWorkspaceCard.tsx";

function WorkspaceList() {
  const copy = useCopy();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const workspaces = useQuery(api.workspaces.listMine, isAuthenticated ? {} : "skip");

  if (!isAuthenticated && !isLoading) {
    return <Alert tone="danger">{copy.workspacesUnavailable}</Alert>;
  }
  if (workspaces === undefined) return <Skeleton shape="block" />;
  if (workspaces.length === 0) return <Text tone="muted">{copy.workspacesEmpty}</Text>;
  return (
    <Table label={copy.workspacesHeading}>
      <TableHead>
        <TableRow>
          <TableHeader>{copy.workspaceNameLabel}</TableHeader>
          <TableHeader>{copy.workspaceSlugLabel}</TableHeader>
        </TableRow>
      </TableHead>
      <TableBody>
        {workspaces.map((workspace) => (
          <TableRow key={workspace._id}>
            <TableCell>{workspace.name}</TableCell>
            <TableCell>
              <Text mono inline>
                {workspace.slug}
              </Text>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** Live from Convex: a workspace created here or in another tab appears without a reload. */
export function WorkspacesPanel() {
  const copy = useCopy();
  return (
    <Stack gap="lg">
      <Card>
        <Stack>
          <Heading level={2}>{copy.workspacesHeading}</Heading>
          <WorkspaceList />
        </Stack>
      </Card>
      <CreateWorkspaceCard />
    </Stack>
  );
}
