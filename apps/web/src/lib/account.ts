import { authClient } from "./authClient.ts";

export type AccountMode = "signIn" | "signUp";

export interface AccountDraft {
  readonly name: string;
  readonly email: string;
  readonly password: string;
}

/** The ways an account request can fail. Give each one its own copy in the catalog. */
export type AccountFailure = "credentialsRejected" | "emailTaken" | "accountFailed";

export const accountFailureFor = (code: string | undefined): AccountFailure => {
  if (code === "INVALID_EMAIL_OR_PASSWORD") return "credentialsRejected";
  if (code?.startsWith("USER_ALREADY_EXISTS") === true) return "emailTaken";
  return "accountFailed";
};

/** Null once the session exists. */
export const submitAccount = async (
  mode: AccountMode,
  { name, email, password }: AccountDraft,
): Promise<AccountFailure | null> => {
  try {
    const { error } =
      mode === "signIn"
        ? await authClient.signIn.email({ email, password })
        : await authClient.signUp.email({ name, email, password });
    return error === null ? null : accountFailureFor(error.code);
  } catch (error) {
    console.error("Account request failed", error);
    return "accountFailed";
  }
};

/** False when the session could not be ended. */
export const signOut = async (): Promise<boolean> => {
  try {
    const { error } = await authClient.signOut();
    return error === null;
  } catch (error) {
    console.error("Sign-out request failed", error);
    return false;
  }
};
