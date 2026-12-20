import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import { Stage } from "alchemy/Stage";
import { localState } from "alchemy/State";
import * as Effect from "effect/Effect";
import { projectSlug, workerNameFor } from "../scripts/ops/project.ts";
import { CLOUDFLARE_HARDENED_ZONE_SETTINGS, ORIGIN_PQE_MODE } from "./src/cloudflare-zone.ts";
import { managedZoneId, usesRemoteState, webBindings } from "./src/deploy-env.ts";

export default Alchemy.Stack(
  projectSlug,
  {
    providers: Cloudflare.providers(),
    state: usesRemoteState(process.env) ? Cloudflare.state() : localState(),
  },
  Effect.gen(function* () {
    const stage = yield* Stage;
    const configuredDomain = process.env.CLOUDFLARE_DOMAIN;
    const domain =
      configuredDomain === undefined || configuredDomain === "" ? null : configuredDomain;
    const releaseTag = process.env.RELEASE_TAG ?? process.env.GITHUB_SHA ?? stage;
    const web = yield* Cloudflare.Website.Vite("Web", {
      rootDir: "../apps/web",
      name: workerNameFor(stage),
      ...(domain === null ? {} : { domain }),
      env: webBindings(process.env, releaseTag),
      version: {
        tag: releaseTag,
        message: `${projectSlug} ${stage} deploy`,
      },
    });

    const zoneId = managedZoneId(process.env);
    if (zoneId !== null) {
      yield* Cloudflare.OriginPostQuantumEncryption.OriginPostQuantumEncryption("OriginPqe", {
        zoneId,
        value: ORIGIN_PQE_MODE,
      });
      for (const spec of CLOUDFLARE_HARDENED_ZONE_SETTINGS) {
        yield* Cloudflare.Zone.Setting(spec.id, {
          zoneId,
          settingId: spec.settingId,
          value: spec.value,
        });
      }
    }

    return {
      stage,
      stageUrl: web.url ?? null,
      customDomain: domain,
      workerName: web.workerName,
      workerVersionId: web.versionId ?? null,
      workerDeploymentId: web.deploymentId ?? null,
      workerAccountId: web.accountId,
      hardenedZoneApplied: zoneId !== null,
    };
  }).pipe(Effect.orDie),
);
