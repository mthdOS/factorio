import { useMemo, useState } from "react";
import type { EnvironmentId } from "@t3tools/contracts/base-schemas";
import {
  ArtifactFilters,
  artifactListStatus,
  ArtifactListView,
  artifactTags,
  DEFAULT_ARTIFACT_FILTERS,
  matchingArtifacts,
  type ScopedArtifact,
  withChatArtifacts,
} from "@t3tools/tasks-client/artifacts/lists";
import type { ArtifactChat } from "@t3tools/tasks-client/artifacts/store";

import { useLocalStorage } from "../../../../apps/web/src/hooks/local-storage.ts";
import { filterIdsToComputerScope } from "../../../../apps/web/src/sidebar/computers/index.logic.ts";
import { useSidebarComputerScope } from "../../../../apps/web/src/sidebar/computers/selection.ts";
import { usePrimaryEnvironmentId } from "../../../../apps/web/src/state/environment/index.ts";
import { filterByProjectFilter } from "../ui/project/filter/index.ts";
import { type TasksWebProject, tasksEnvironmentIds } from "../ui/shared.ts";
import { taskProjectsOf } from "../ui/task/projects.ts";
import { useSidebarProjectSnapshots } from "../ui/workspace/use-data.ts";
import { artifactStore, useArtifacts, useChatArtifacts } from "./data.ts";

export type ArtifactProjects = ReadonlyMap<string, TasksWebProject>;

export const projectOf = (projects: ArtifactProjects, artifact: ScopedArtifact) =>
  projects.get(`${artifact.environmentId}:${artifact.projectId}`) ?? null;

function useProjects() {
  const groups = useSidebarProjectSnapshots();
  return useMemo(() => {
    const projects = taskProjectsOf(groups);
    return {
      groups,
      list: projects,
      byKey: new Map<string, TasksWebProject>(
        projects.map((project) => [`${project.environmentId}:${project.id}`, project]),
      ),
    };
  }, [groups]);
}

export const useArtifactProject = (artifact: ScopedArtifact) =>
  projectOf(useProjects().byKey, artifact);

/**
 * The list behind the page and the panel entry, with the controls that narrow it. `chat` is the
 * one the panel is beside; the page has none.
 */
export function useArtifactBrowser(chat: ArtifactChat | null) {
  const [filters, setFilters] = useLocalStorage(
    `upcomputer:artifacts:filters:${chat === null ? "page" : "panel"}`,
    DEFAULT_ARTIFACT_FILTERS,
    ArtifactFilters,
  );
  const [view, setView] = useLocalStorage<ArtifactListView, ArtifactListView>(
    "upcomputer:artifacts:view",
    "grid",
    ArtifactListView,
  );
  const [projectKey, setProjectKey] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const projects = useProjects();
  const primaryEnvironmentId = usePrimaryEnvironmentId();
  const computerScope = useSidebarComputerScope();
  const environmentIds: ReadonlyArray<EnvironmentId> = filterIdsToComputerScope(
    tasksEnvironmentIds(projects.list, primaryEnvironmentId),
    computerScope,
  );
  const listed = useArtifacts(environmentIds);
  const only = filters.thisChat ? chat : null;
  const own = useChatArtifacts(only);
  const all = useMemo(
    () => (only && own ? withChatArtifacts(listed, only, own) : listed),
    [listed, only, own],
  );
  const group = projects.groups.find((candidate) => candidate.projectKey === projectKey);
  const artifacts = useMemo(
    () =>
      matchingArtifacts(
        filterByProjectFilter(
          all.artifacts,
          group
            ? {
                key: group.projectKey,
                projectRefs: group.memberProjectRefs,
              }
            : null,
        ),
        filters,
        query,
        chat,
      ),
    [all.artifacts, group, filters, query, chat],
  );
  /** The filters that hold something back; showing archived ones too is not one. */
  const narrowing = [group !== undefined, filters.tags.length > 0, only !== null].filter(Boolean);
  return {
    artifacts,
    status: artifactListStatus(all, artifacts, narrowing.length > 0 || query.trim() !== ""),
    tags: artifactTags(all.artifacts),
    projects: projects.byKey,
    projectGroups: projects.groups,
    /** One project is chosen, so rows need not name it. */
    projectKey: group ? projectKey : null,
    setProjectKey,
    /** How many filters hold something back or add archived ones; the view is not one. */
    filterCount: narrowing.length + Number(filters.archived),
    /** The list is beside a chat, so it can show that chat's artifacts alone. */
    besideChat: chat !== null,
    filters,
    setFilters,
    view,
    setView,
    query,
    setQuery,
    reset: () => {
      setFilters(DEFAULT_ARTIFACT_FILTERS);
      setProjectKey(null);
    },
    retry: () => {
      for (const environmentId of environmentIds) artifactStore.retryList(environmentId);
      if (only) artifactStore.chats.retry(only);
    },
  };
}
export type ArtifactBrowser = ReturnType<typeof useArtifactBrowser>;
