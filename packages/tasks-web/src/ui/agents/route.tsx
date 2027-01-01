import { useCallback, useMemo } from "react";
import { useCanGoBack, useLocation, useNavigate } from "@tanstack/react-router";
import type { EnvironmentId } from "@t3tools/contracts/base-schemas";
import type { ProviderInstanceId } from "@t3tools/contracts/provider/instance";
import { taskWorkflowVersionOf } from "@t3tools/tasks-contracts/v1";

import { usePrimarySettings } from "../../../../../apps/web/src/hooks/use-settings.ts";
import {
  getAppModelOptionsForInstance,
  type AppModelOption,
} from "../../../../../apps/web/src/model/selection.ts";
import {
  deriveProviderInstanceEntries,
  sortProviderInstanceEntries,
} from "../../../../../apps/web/src/provider/instances.ts";
import { useEnvironmentProviders } from "../../../../../apps/web/src/state/environments.ts";

import { AgentsView } from "./view.tsx";
import { useTaskListSettings } from "../task-list/use-settings.ts";
import { useTasksWorkspaceData } from "../workspace/use-data.ts";

export default function AgentsRoute() {
  const navigate = useNavigate();
  const canGoBack = useCanGoBack();
  const selectedAgentKey = useLocation({
    select: (location) => {
      const agent = (location.search as Record<string, unknown>).agent;
      return typeof agent === "string" && agent.length > 0 ? agent : undefined;
    },
  });
  const data = useTasksWorkspaceData();
  const { settings: listSettings } = useTaskListSettings(data.taskTargets);
  const providersByEnvironment = useEnvironmentProviders();
  const settings = usePrimarySettings();
  const providerCatalogByEnvironment = useMemo(() => {
    const catalogs = new Map<
      EnvironmentId,
      {
        readonly entries: ReturnType<typeof deriveProviderInstanceEntries>;
        readonly modelOptionsByInstance: ReadonlyMap<ProviderInstanceId, readonly AppModelOption[]>;
      }
    >();
    // Workers can live where no project has a default model yet, and still name theirs.
    for (const environmentId of new Set(
      [...data.agentProjects, ...data.agents.agents].map((item) => item.environmentId),
    )) {
      const environmentProviders = providersByEnvironment.get(environmentId);
      if (!environmentProviders) continue;
      const entries = sortProviderInstanceEntries(
        deriveProviderInstanceEntries(environmentProviders),
      );
      const modelOptionsByInstance = new Map<ProviderInstanceId, readonly AppModelOption[]>();
      for (const entry of entries) {
        modelOptionsByInstance.set(
          entry.instanceId,
          getAppModelOptionsForInstance(settings, entry),
        );
      }
      catalogs.set(environmentId, { entries, modelOptionsByInstance });
    }
    return catalogs;
  }, [data.agentProjects, data.agents.agents, providersByEnvironment, settings]);
  const navigateBack = useCallback(() => {
    if (canGoBack) {
      window.history.back();
      return;
    }
    void navigate({
      to: selectedAgentKey ? "/workers" : "/",
      ...(selectedAgentKey ? { search: {}, replace: true } : {}),
    } as never);
  }, [canGoBack, navigate, selectedAgentKey]);

  return (
    <AgentsView
      projects={data.agentProjects}
      allProjects={data.projects}
      agents={data.agents.agents}
      tasks={data.tasks.tasks}
      runs={data.agents.runs}
      status={data.agentsStatus}
      {...(selectedAgentKey === undefined ? {} : { initialSelectedAgentKey: selectedAgentKey })}
      canMutateEnvironment={data.canMutateAgents}
      workflowVersion={taskWorkflowVersionOf(listSettings)}
      providerCatalogByEnvironment={providerCatalogByEnvironment}
      getClient={data.getClient}
      onReload={data.reload}
      onNavigateBack={navigateBack}
      onSelectedAgentKeyChange={(agentKey) => {
        void navigate({
          to: "/workers",
          search: agentKey ? { agent: agentKey } : {},
          ...(agentKey ? {} : { replace: true }),
        } as never);
      }}
      onOpenTask={(environmentId, taskId) => {
        void navigate({
          to: "/tasks",
          search: { task: `${environmentId}:${taskId}` },
        } as never);
      }}
      onOpenThread={(environmentId, threadId) => {
        void navigate({
          to: "/$environmentId/$threadId",
          params: { environmentId, threadId },
        });
      }}
    />
  );
}
