import { offersLinkedEnvironments } from "@t3tools/client/link-request";
import type { EnvironmentId } from "@t3tools/contracts/base-schemas";

import { useEnvironment } from "../../../../../apps/web/src/state/environments.ts";
import {
  peerLinkEnvironment,
  useLinkedEnvironments,
} from "../../../../../apps/web/src/state/peer/links.ts";
import { useEnvironmentQuery } from "../../../../../apps/web/src/state/query.ts";

/**
 * The computers `homeId` links to, by name. `status` tells a computer that is missing from them
 * from one whose name is still on its way or could not be read.
 */
export function useLinkedComputers(homeId: EnvironmentId, wanted: EnvironmentId | null) {
  const names = useLinkedEnvironments(homeId, wanted ?? undefined);
  const offered = offersLinkedEnvironments(useEnvironment(homeId)?.serverConfig);
  const query = useEnvironmentQuery(
    offered ? peerLinkEnvironment.names({ environmentId: homeId, input: {} }) : null,
  );
  const status = query.isPending ? "loading" : query.isSuccess ? "ready" : "unknown";
  return { names, status } as const;
}
