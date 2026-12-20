import { defineRule } from "@oxlint/plugins";

const HISTORY_PATTERN =
  /\b(?:used to be|previously was|was previously|refactored from|migrated from|replaced old|no longer needed|removed old)\b/i;

export default defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description: "Forbid comments that narrate past code history instead of current invariants.",
    },
    messages: {
      history: "Remove change-history prose from comments; Git owns history.",
    },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (HISTORY_PATTERN.test(comment.value)) {
            context.report({ loc: comment.loc, messageId: "history" });
          }
        }
      },
    };
  },
});
