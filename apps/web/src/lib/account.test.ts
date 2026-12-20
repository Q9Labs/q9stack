import { describe, expect, it } from "vite-plus/test";
import { accountFailureFor } from "./account.ts";

describe("accountFailureFor", () => {
  it.each([
    { code: "INVALID_EMAIL_OR_PASSWORD", failure: "credentialsRejected" },
    { code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL", failure: "emailTaken" },
    { code: "SOMETHING_NEW", failure: "accountFailed" },
    { code: undefined, failure: "accountFailed" },
  ])("maps $code to $failure", ({ code, failure }) => {
    expect(accountFailureFor(code)).toBe(failure);
  });
});
