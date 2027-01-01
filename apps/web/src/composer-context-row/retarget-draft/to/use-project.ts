import { scopeProjectRef } from "@t3tools/client/environment";
import type { EnvironmentProject } from "@t3tools/client/state/shell";
import type { ServerSettings } from "@t3tools/contracts/settings";
import { resolveProjectSettings } from "@t3tools/shared/project/settings";

import { type DraftId, useComposerDraftStore } from "../../../composer/draft-store";
import { useClientSettings } from "../../../hooks/use-settings";
import { hasExplicitComposerModelSelection } from "../../../lib/chat/thread-actions";
import {
  deriveLogicalProjectKeyFromSettings,
  selectProjectGroupingSettings,
} from "@t3tools/client/state/project-grouping";
import { isProviderInstanceIdRunnableForProject } from "../../../provider/instances";
import { readEnvironmentProviders, useEnvironments } from "../../../state/environments";

/**
 * Moves an unsent draft into a project in place, as the draft headline's
 * project menu does (`DraftHeroHeadline`'s `selectProject`): same draft and
 * prompt, the project's folder, and its default model unless one was chosen.
 */
export function retargetDraftToProject(
  draftId: DraftId,
  project: EnvironmentProject,
  context: {
    readonly serverSettings: ServerSettings | undefined;
    readonly projectGroupingSettings: ReturnType<typeof selectProjectGroupingSettings>;
  },
): void {
  const store = useComposerDraftStore.getState();
  const currentDraft = store.getComposerDraft(draftId);
  store.setLogicalProjectDraftThreadId(
    deriveLogicalProjectKeyFromSettings(project, context.projectGroupingSettings),
    scopeProjectRef(project.environmentId, project.id),
    draftId,
  );
  if (hasExplicitComposerModelSelection(currentDraft)) return;
  const providers = readEnvironmentProviders(project.environmentId) ?? [];
  const allowActiveProvider = (instanceId: NonNullable<typeof store.stickyActiveProvider>) =>
    providers.length === 0 ||
    isProviderInstanceIdRunnableForProject(
      providers,
      context.serverSettings,
      project.id,
      instanceId,
    );
  store.applyStickyState(draftId, { allowActiveProvider });
  const rawDefaultModelSelection = context.serverSettings
    ? resolveProjectSettings(context.serverSettings, project.id, project).settings
        .defaultModelSelection
    : project.defaultModelSelection;
  if (rawDefaultModelSelection && allowActiveProvider(rawDefaultModelSelection.instanceId)) {
    store.setModelSelection(draftId, rawDefaultModelSelection, { replaceOptions: true });
  }
}

export function useRetargetDraftToProject() {
  const { environments } = useEnvironments();
  const projectGroupingSettings = useClientSettings(selectProjectGroupingSettings);

  return (draftId: DraftId, project: EnvironmentProject) =>
    retargetDraftToProject(draftId, project, {
      serverSettings: environments.find(
        (environment) => environment.environmentId === project.environmentId,
      )?.serverConfig?.settings,
      projectGroupingSettings,
    });
}
