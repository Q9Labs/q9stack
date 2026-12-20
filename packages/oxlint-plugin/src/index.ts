import { definePlugin } from "@oxlint/plugins";
import maxReturns from "./rules/max-returns.ts";
import noArbitraryTailwindValues from "./rules/no-arbitrary-tailwind-values.ts";
import noCauseDroppingMapError from "./rules/no-cause-dropping-map-error.ts";
import noEffectGenArrow from "./rules/no-effect-gen-arrow.ts";
import noEffectPromiseIo from "./rules/no-effect-promise-io.ts";
import noEmDashInUiCopy from "./rules/no-em-dash-in-ui-copy.ts";
import noExcessiveMocks from "./rules/no-excessive-mocks.ts";
import noHardcodedUiText from "./rules/no-hardcoded-ui-text.ts";
import noHistoryComments from "./rules/no-history-comments.ts";
import noInlineStyle from "./rules/no-inline-style.ts";
import noMockOnlyAssertions from "./rules/no-mock-only-assertions.ts";
import noModuleLevelMutableState from "./rules/no-module-level-mutable-state.ts";
import noPhysicalDirectionClasses from "./rules/no-physical-direction-classes.ts";
import noRawColorsOutsideDesignSystem from "./rules/no-raw-colors-outside-design-system.ts";
import noReactEffects from "./rules/no-react-effects.ts";
import noRunPromiseInService from "./rules/no-run-promise-in-service.ts";
import noSilentEffectIgnore from "./rules/no-silent-effect-ignore.ts";
import noSleepInTests from "./rules/no-sleep-in-tests.ts";
import noSwallowedCatch from "./rules/no-swallowed-catch.ts";
import noTautologicalExpect from "./rules/no-tautological-expect.ts";
import noUnboundedCollect from "./rules/no-unbounded-collect.ts";
import noUnindexedConvexFilter from "./rules/no-unindexed-convex-filter.ts";
import noVagueNames from "./rules/no-vague-names.ts";
import requireAuthCheckInPublicFn from "./rules/require-auth-check-in-public-fn.ts";
import requireRetrySchedule from "./rules/require-retry-schedule.ts";

export default definePlugin({
  meta: { name: "q9" },
  rules: {
    "max-returns": maxReturns,
    "no-arbitrary-tailwind-values": noArbitraryTailwindValues,
    "no-cause-dropping-map-error": noCauseDroppingMapError,
    "no-effect-gen-arrow": noEffectGenArrow,
    "no-effect-promise-io": noEffectPromiseIo,
    "no-em-dash-in-ui-copy": noEmDashInUiCopy,
    "no-excessive-mocks": noExcessiveMocks,
    "no-hardcoded-ui-text": noHardcodedUiText,
    "no-history-comments": noHistoryComments,
    "no-inline-style": noInlineStyle,
    "no-mock-only-assertions": noMockOnlyAssertions,
    "no-module-level-mutable-state": noModuleLevelMutableState,
    "no-physical-direction-classes": noPhysicalDirectionClasses,
    "no-raw-colors-outside-design-system": noRawColorsOutsideDesignSystem,
    "no-react-effects": noReactEffects,
    "no-run-promise-in-service": noRunPromiseInService,
    "no-silent-effect-ignore": noSilentEffectIgnore,
    "no-sleep-in-tests": noSleepInTests,
    "no-swallowed-catch": noSwallowedCatch,
    "no-tautological-expect": noTautologicalExpect,
    "no-unbounded-collect": noUnboundedCollect,
    "no-unindexed-convex-filter": noUnindexedConvexFilter,
    "no-vague-names": noVagueNames,
    "require-auth-check-in-public-fn": requireAuthCheckInPublicFn,
    "require-retry-schedule": requireRetrySchedule,
  },
});
