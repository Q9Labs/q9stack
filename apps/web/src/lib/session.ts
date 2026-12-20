import { authClient } from "./authClient.ts";

export type SessionState =
  | { readonly status: "pending" }
  | { readonly status: "unavailable" }
  | { readonly status: "signedOut" }
  | { readonly status: "signedIn"; readonly email: string };

interface SessionSnapshot {
  readonly data: { readonly user: { readonly email: string } } | null;
  readonly isPending: boolean;
  readonly error: unknown;
}

export const sessionStateFrom = ({ data, isPending, error }: SessionSnapshot): SessionState => {
  if (data !== null) return { status: "signedIn", email: data.user.email };
  if (isPending) return { status: "pending" };
  if (error !== null && error !== undefined) return { status: "unavailable" };
  return { status: "signedOut" };
};

export const useSessionState = (): SessionState => sessionStateFrom(authClient.useSession());
