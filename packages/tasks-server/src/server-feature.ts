import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

import {
  defineExperimentalServerFeature,
  eraseExperimentalServerLayer,
  forkParked,
  PeerForwarding,
  PeerLinks,
  PeerMcpClient,
} from "../../../apps/server/src/extension-api.ts";
import { TaskAgentOrchestrationInstructionsLive } from "./agents/task/orchestration-instructions.ts";
import { TaskChatToolHintsLive } from "./tools/task/chat/tool-hints.ts";
import * as RemoteTaskAgentRuns from "./agents/remote-task/agent-runs.ts";
import { TaskAgentService, TaskAgentServiceLive } from "./agents/task/service.ts";
import { TaskSourceWakeLive } from "./agents/task/source-wake.ts";
import { TaskAutomationServiceLive } from "./automations/task/automation-service.ts";
import { TaskToolContextResolverLive } from "./context/task-tool/context-resolver.ts";
import { InboxProjectLive } from "./inbox/project.ts";
import {
  InstructionUpdatesService,
  InstructionUpdatesServiceLive,
} from "./instruction-updates/service.ts";
import { TaskMcpToolsLive } from "./mcp/task/mcp-tools.ts";
import {
  AllChatsInstructionsLive,
  ProjectAllChatsLive,
  TASK_MIGRATION_CONTRIBUTION,
  TaskPromptSettingsStoreLive,
  TaskRepositoryLive,
} from "./persistence/index.ts";
import { retryOperational } from "./retry-operational.ts";
import { TASK_RPC_CONTRIBUTIONS } from "./rpc/contributions.ts";
import { TaskReminderSweeperLive } from "./schedule/task/reminder-sweeper.ts";
import { TaskScheduleServiceLive } from "./schedule/task/service.ts";
import { TaskToolServiceLive } from "./tools/task/service/index.ts";
import { TaskFeatureCountsLive } from "./telemetry/feature-counts.ts";
import * as Bots from "./bots/service.ts";
import * as BotMentions from "./bots/mentions.ts";
import { BotContextLive, BOTS_RPC_CONTRIBUTION } from "./bots/contributions.ts";
import { BotMcpToolsLive } from "./bots/mcp-tools.ts";
import { ArtifactMcpToolsLive } from "./artifacts/mcp-tools.ts";
import * as Artifacts from "./artifacts/service.ts";
import * as ArtifactThumbnails from "./artifacts/thumbnails.ts";
import { ARTIFACTS_RPC_CONTRIBUTION } from "./artifacts/contributions.ts";

const TASKS_FEATURE_ID = "upcomputer.tasks";

/** Links to other computers: the server's own instances, since layers memoize by reference. */
const peersLive = PeerForwarding.layer.pipe(
  Layer.provideMerge(PeerMcpClient.layer),
  Layer.provideMerge(PeerLinks.layer),
);

const taskAgentsLive = TaskAgentServiceLive.pipe(
  Layer.provideMerge(RemoteTaskAgentRuns.layer.pipe(Layer.provide(peersLive))),
  Layer.provideMerge(Layer.mergeAll(TaskRepositoryLive, TaskPromptSettingsStoreLive)),
  Layer.provide(AllChatsInstructionsLive),
);

export const TaskServicesLive = TaskToolServiceLive.pipe(
  Layer.provideMerge(
    Layer.mergeAll(
      TaskToolContextResolverLive,
      TaskAutomationServiceLive,
      TaskSourceWakeLive,
      InboxProjectLive,
      TaskScheduleServiceLive,
      BotMentions.layer.pipe(Layer.provideMerge(Bots.layer)),
      InstructionUpdatesServiceLive,
      ArtifactThumbnails.layer.pipe(Layer.provideMerge(Artifacts.layer)),
    ),
  ),
  Layer.provideMerge(taskAgentsLive),
);

/** After activation, settles runs that ended while the server was down and starts due agents. */
const TaskRecoveryLive = Layer.effectDiscard(
  Effect.gen(function* () {
    const agents = yield* TaskAgentService;
    yield* forkParked(retryOperational(agents.recover, { operation: "recover-task-agents" }));
  }),
);

/** After activation, records entries this build added and applies them when the install asks for that. */
const InstructionUpdatesSyncLive = Layer.effectDiscard(
  Effect.gen(function* () {
    const updates = yield* InstructionUpdatesService;
    yield* forkParked(retryOperational(updates.sync, { operation: "sync-instruction-updates" }));
  }),
);

/** Tasks, task agents, automations, artifacts and instructions: the first UpComputer product feature. */
export const TASKS_SERVER_FEATURE = defineExperimentalServerFeature({
  id: TASKS_FEATURE_ID,
  version: 1,
  migrations: [TASK_MIGRATION_CONTRIBUTION],
  layers: [
    {
      id: "tasks-services",
      ownerId: TASKS_FEATURE_ID,
      version: 1,
      layer: eraseExperimentalServerLayer(
        Layer.mergeAll(
          TaskRecoveryLive,
          InstructionUpdatesSyncLive,
          TaskReminderSweeperLive,
          TaskAgentOrchestrationInstructionsLive,
          TaskChatToolHintsLive,
          BotContextLive,
          TaskFeatureCountsLive,
          ProjectAllChatsLive.pipe(Layer.provide(AllChatsInstructionsLive)),
        ).pipe(Layer.provideMerge(TaskServicesLive)),
      ),
    },
  ],
  mcpTools: [
    {
      id: "task-tools",
      ownerId: TASKS_FEATURE_ID,
      version: 1,
      layer: eraseExperimentalServerLayer(
        Layer.mergeAll(TaskMcpToolsLive, BotMcpToolsLive, ArtifactMcpToolsLive),
      ),
    },
  ],
  rpc: [...TASK_RPC_CONTRIBUTIONS, BOTS_RPC_CONTRIBUTION, ARTIFACTS_RPC_CONTRIBUTION],
});
