import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

import * as ServerSecretStore from "../../auth/secret-store.ts";
import { layerProjectService } from "../../orchestration-v2/runtime/layer.ts";
import * as SqlitePersistence from "../../persistence/sqlite.ts";
import * as ManagedPolicy from "../../policy/managed/policy.ts";
import * as ProjectEnrichmentService from "../../project/enrichment-service.ts";
import * as ProjectFaviconResolver from "../../project/favicon-resolver.ts";
import * as ProjectService from "../../project/service.ts";
import * as RepositoryIdentityResolver from "../../project/repository/identity-resolver.ts";
import * as T3ProjectFileLoader from "../../project/t3-project/file-loader.ts";
import * as ServerSettings from "../../settings/index.ts";
import * as WorkspacePaths from "../../workspace/paths.ts";

/** Opens the database in this process. Import it lazily: it loads most of the server. */
export const layerProjectOffline = layerProjectService.pipe(
  Layer.provideMerge(ProjectEnrichmentService.layer),
  Layer.provideMerge(RepositoryIdentityResolver.layer),
  Layer.provideMerge(
    ProjectFaviconResolver.layer.pipe(
      Layer.provide(WorkspacePaths.layer),
      Layer.provide(T3ProjectFileLoader.layer),
    ),
  ),
  Layer.provideMerge(WorkspacePaths.layer),
  Layer.provideMerge(
    ServerSettings.layer.pipe(
      Layer.provide(Layer.merge(ServerSecretStore.layer, ManagedPolicy.layer)),
    ),
  ),
  // Built after acquireServerOwnership; layerCliConfig would contend with this process's own lock.
  Layer.provideMerge(SqlitePersistence.layerConfig),
);

export const projectService = Effect.service(ProjectService.ProjectService);
