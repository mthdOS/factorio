import * as HostProcess from "@t3tools/shared/host/process";
import * as NodeSqliteClient from "@t3tools/shared/node/sqlite-client";
import * as Migrator from "effect/sql/Migrator";
import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";
import * as SqlError from "effect/sql/SqlError";
import * as Option from "effect/Option";
import * as ChildProcess from "effect/process/ChildProcess";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";
import * as Ref from "effect/Ref";
import * as DatabaseMigrationProgress from "./database/migration/progress.ts";
import {
  DATABASE_MIGRATIONS_FINISHED_MESSAGE,
  DATABASE_MIGRATIONS_STARTED_MESSAGE,
  formatDatabaseMigrationProgress,
} from "@t3tools/shared/database/migration-log";
import {
  reconciledV2PreviewHistory,
  reconcileV2PreviewMigration,
} from "./reconcile/v2/preview-migration.ts";
import { reconcileUpComputerV1Migrations } from "./reconcile/upcomputer/v1-migrations.ts";
import { runExperimentalFeatureMigrations } from "../product/feature/migrations.ts";
import { CORE_FEATURE_MIGRATIONS } from "./core/feature-migrations.ts";

export const migrationEntries = [
  [1, "OrchestrationEvents", () => import("./migrations/001_OrchestrationEvents.ts")],
  [
    2,
    "OrchestrationCommandReceipts",
    () => import("./migrations/002_OrchestrationCommandReceipts.ts"),
  ],
  [3, "CheckpointDiffBlobs", () => import("./migrations/003_CheckpointDiffBlobs.ts")],
  [4, "ProviderSessionRuntime", () => import("./migrations/004_ProviderSessionRuntime.ts")],
  [5, "Projections", () => import("./migrations/005_Projections.ts")],
  [
    6,
    "ProjectionThreadSessionRuntimeModeColumns",
    () => import("./migrations/006_ProjectionThreadSessionRuntimeModeColumns.ts"),
  ],
  [
    7,
    "ProjectionThreadMessageAttachments",
    () => import("./migrations/007_ProjectionThreadMessageAttachments.ts"),
  ],
  [
    8,
    "ProjectionThreadActivitySequence",
    () => import("./migrations/008_ProjectionThreadActivitySequence.ts"),
  ],
  [9, "ProviderSessionRuntimeMode", () => import("./migrations/009_ProviderSessionRuntimeMode.ts")],
  [
    10,
    "ProjectionThreadsRuntimeMode",
    () => import("./migrations/010_ProjectionThreadsRuntimeMode.ts"),
  ],
  [
    11,
    "OrchestrationThreadCreatedRuntimeMode",
    () => import("./migrations/011_OrchestrationThreadCreatedRuntimeMode.ts"),
  ],
  [
    12,
    "ProjectionThreadsInteractionMode",
    () => import("./migrations/012_ProjectionThreadsInteractionMode.ts"),
  ],
  [
    13,
    "ProjectionThreadProposedPlans",
    () => import("./migrations/013_ProjectionThreadProposedPlans.ts"),
  ],
  [
    14,
    "ProjectionThreadProposedPlanImplementation",
    () => import("./migrations/014_ProjectionThreadProposedPlanImplementation.ts"),
  ],
  [
    15,
    "ProjectionTurnsSourceProposedPlan",
    () => import("./migrations/015_ProjectionTurnsSourceProposedPlan.ts"),
  ],
  [
    16,
    "CanonicalizeModelSelections",
    () => import("./migrations/016_CanonicalizeModelSelections.ts"),
  ],
  [
    17,
    "ProjectionThreadsArchivedAt",
    () => import("./migrations/017_ProjectionThreadsArchivedAt.ts"),
  ],
  [
    18,
    "ProjectionThreadsArchivedAtIndex",
    () => import("./migrations/018_ProjectionThreadsArchivedAtIndex.ts"),
  ],
  [
    19,
    "ProjectionSnapshotLookupIndexes",
    () => import("./migrations/019_ProjectionSnapshotLookupIndexes.ts"),
  ],
  [20, "AuthAccessManagement", () => import("./migrations/020_AuthAccessManagement.ts")],
  [21, "AuthSessionClientMetadata", () => import("./migrations/021_AuthSessionClientMetadata.ts")],
  [
    22,
    "AuthSessionLastConnectedAt",
    () => import("./migrations/022_AuthSessionLastConnectedAt.ts"),
  ],
  [
    23,
    "ProjectionThreadShellSummary",
    () => import("./migrations/023_ProjectionThreadShellSummary.ts"),
  ],
  [
    24,
    "BackfillProjectionThreadShellSummary",
    () => import("./migrations/024_BackfillProjectionThreadShellSummary.ts"),
  ],
  [
    25,
    "CleanupInvalidProjectionPendingApprovals",
    () => import("./migrations/025_CleanupInvalidProjectionPendingApprovals.ts"),
  ],
  [
    26,
    "CanonicalizeModelSelectionOptions",
    () => import("./migrations/026_CanonicalizeModelSelectionOptions.ts"),
  ],
  [
    27,
    "ProviderSessionRuntimeInstanceId",
    () => import("./migrations/027_ProviderSessionRuntimeInstanceId.ts"),
  ],
  [
    28,
    "ProjectionThreadSessionInstanceId",
    () => import("./migrations/028_ProjectionThreadSessionInstanceId.ts"),
  ],
  [
    29,
    "ProjectionThreadDetailOrderingIndexes",
    () => import("./migrations/029_ProjectionThreadDetailOrderingIndexes.ts"),
  ],
  [
    30,
    "ProjectionThreadShellArchiveIndexes",
    () => import("./migrations/030_ProjectionThreadShellArchiveIndexes.ts"),
  ],
  [31, "AuthAuthorizationScopes", () => import("./migrations/031_AuthAuthorizationScopes.ts")],
  [
    32,
    "AuthPairingProofKeyThumbprint",
    () => import("./migrations/032_AuthPairingProofKeyThumbprint.ts"),
  ],
  [33, "ProjectionThreadsSettled", () => import("./migrations/033_ProjectionThreadsSettled.ts")],
  [34, "ProjectionThreadsSnoozed", () => import("./migrations/034_ProjectionThreadsSnoozed.ts")],
  [
    35,
    "ProjectionThreadTitleRegeneration",
    () => import("./migrations/035_ProjectionThreadTitleRegeneration.ts"),
  ],
  [36, "ProjectionThreadsPinned", () => import("./migrations/036_ProjectionThreadsPinned.ts")],
  [
    37,
    "ProjectionTurnsKeysetIndex",
    () => import("./migrations/037_ProjectionTurnsKeysetIndex.ts"),
  ],
  [
    38,
    "ProjectionThreadsPinOrderKey",
    () => import("./migrations/038_ProjectionThreadsPinOrderKey.ts"),
  ],
  [
    39,
    "ProjectionProjectsDefaultThreadEnvMode",
    () => import("./migrations/039_ProjectionProjectsDefaultThreadEnvMode.ts"),
  ],
  [
    40,
    "ProjectionProjectFaviconPath",
    () => import("./migrations/040_ProjectionProjectFaviconPath.ts"),
  ],
  [
    41,
    "AuthSessionClientConnection",
    () => import("./migrations/041_AuthSessionClientConnection.ts"),
  ],
  [
    42,
    "ProjectionThreadLinkedPullRequest",
    () => import("./migrations/042_ProjectionThreadLinkedPullRequest.ts"),
  ],
  [
    43,
    "ProjectionThreadsUnsettledAt",
    () => import("./migrations/043_ProjectionThreadsUnsettledAt.ts"),
  ],
  [
    44,
    "ClearAutomaticProjectModelDefaults",
    () => import("./migrations/044_ClearAutomaticProjectModelDefaults.ts"),
  ],
  [
    45,
    "ProjectionProjectsAutoPull",
    () => import("./migrations/045_ProjectionProjectsAutoPull.ts"),
  ],
  [
    46,
    "RepairAutomaticSettlementTimestamps",
    () => import("./migrations/046_RepairAutomaticSettlementTimestamps.ts"),
  ],
  [47, "ProjectionProjectIcon", () => import("./migrations/047_ProjectionProjectIcon.ts")],
  [
    48,
    "ProjectionThreadBranchPullRequest",
    () => import("./migrations/048_ProjectionThreadBranchPullRequest.ts"),
  ],
  [
    49,
    "ProjectionThreadsActiveOrderKey",
    () => import("./migrations/049_ProjectionThreadsActiveOrderKey.ts"),
  ],
  [
    50,
    "ProjectionThreadPullRequests",
    () => import("./migrations/050_ProjectionThreadPullRequests.ts"),
  ],
  [
    51,
    "ProjectionThreadMessageContext",
    () => import("./migrations/051_ProjectionThreadMessageContext.ts"),
  ],
  [
    52,
    "ProjectionThreadTitleState",
    () => import("./migrations/052_ProjectionThreadTitleState.ts"),
  ],
  [53, "PullRequestFilesViewed", () => import("./migrations/053_PullRequestFilesViewed.ts")],
  [
    54,
    "ProjectionThreadsAutoSettleDisabledAt",
    () => import("./migrations/054_ProjectionThreadsAutoSettleDisabledAt.ts"),
  ],
  // Preserve this migration's schema. Future V2 schema changes need new migrations.
  [55, "OrchestrationV2", () => import("./migrations/055_OrchestrationV2.ts")],
  [
    56,
    "RemoveRedundantProjectionIndexes",
    () => import("./migrations/056_RemoveRedundantProjectionIndexes.ts"),
  ],
  [57, "ScheduledTaskWebhooks", () => import("./migrations/057_ScheduledTaskWebhooks.ts")],
  [58, "WebhookRelayDeliveries", () => import("./migrations/058_WebhookRelayDeliveries.ts")],
  [59, "McpAppModelContext", () => import("./migrations/059_McpAppModelContext.ts")],
  [
    60,
    "ThreadSnapshotWindowIndexes",
    () => import("./migrations/060_ThreadSnapshotWindowIndexes.ts"),
  ],
  [61, "PullRequestReviewGuides", () => import("./migrations/061_PullRequestReviewGuides.ts")],
  [62, "ThreadFailureLookupIndex", () => import("./migrations/062_ThreadFailureLookupIndex.ts")],
  [63, "DropUnusedV1Projections", () => import("./migrations/063_DropUnusedV1Projections.ts")],
  [
    64,
    "CanonicalizeThreadPullRequestLinks",
    () => import("./migrations/064_CanonicalizeThreadPullRequestLinks.ts"),
  ],
  [65, "CodexUsageNativeTurnIndex", () => import("./migrations/065_CodexUsageNativeTurnIndex.ts")],
  [
    66,
    "RepairClientSettlementTimestamps",
    () => import("./migrations/066_RepairClientSettlementTimestamps.ts"),
  ],
  [67, "WebhookDedupe", () => import("./migrations/067_WebhookDedupe.ts")],
  [68, "ShellStopRequestIndex", () => import("./migrations/068_ShellStopRequestIndex.ts")],
  [69, "ThreadMessageSearch", () => import("./migrations/069_ThreadMessageSearch.ts")],
  [70, "PeerLinks", () => import("./migrations/070_PeerLinks.ts")],
  [71, "PeerLinkFence", () => import("./migrations/071_PeerLinkFence.ts")],
  [72, "WaitingLinkRequestIndex", () => import("./migrations/072_WaitingLinkRequestIndex.ts")],
  [73, "ActiveTurnItemIndexes", () => import("./migrations/073_ActiveTurnItemIndexes.ts")],
  [
    74,
    "ExcludeAttachmentPlaceholdersFromSearch",
    () => import("./migrations/074_ExcludeAttachmentPlaceholdersFromSearch.ts"),
  ],
  [75, "SubagentDeliveryState", () => import("./migrations/075_SubagentDeliveryState.ts")],
  [
    76,
    "ProjectionProjectsPinArchive",
    () => import("./migrations/076_ProjectionProjectsPinArchive.ts"),
  ],
  [
    77,
    "RepairBooleanSettledOverride",
    () => import("./migrations/077_RepairBooleanSettledOverride.ts"),
  ],
  [
    78,
    "DropOrchestrationEventCorrelationIndex",
    () => import("./migrations/078_DropOrchestrationEventCorrelationIndex.ts"),
  ],
  [79, "DelegatedRecoveryIndexes", () => import("./migrations/079_DelegatedRecoveryIndexes.ts")],
  [80, "ScheduledTaskThreadMode", () => import("./migrations/080_ScheduledTaskThreadMode.ts")],
  [
    81,
    "ProjectionMessageSearchText",
    () => import("./migrations/081_ProjectionMessageSearchText.ts"),
  ],
  [82, "TurnItemConversationIndex", () => import("./migrations/082_TurnItemConversationIndex.ts")],
  [83, "CommandReadIndexes", () => import("./migrations/083_CommandReadIndexes.ts")],
  [84, "LastExecutedRunIndex", () => import("./migrations/084_LastExecutedRunIndex.ts")],
  [85, "TurnItemCounts", () => import("./migrations/085_TurnItemCounts.ts")],
  [86, "QueuedTurnInputIndex", () => import("./migrations/086_QueuedTurnInputIndex.ts")],
  [
    87,
    "ProjectionProjectsCustomTitle",
    () => import("./migrations/087_ProjectionProjectsCustomTitle.ts"),
  ],
  [88, "TurnItemTypeStatusIndex", () => import("./migrations/088_TurnItemTypeStatusIndex.ts")],
  [89, "ShellThreadReadIndexes", () => import("./migrations/089_ShellThreadReadIndexes.ts")],
  [90, "AuthConnectDevices", () => import("./migrations/090_AuthConnectDevices.ts")],
  [91, "AuthConnectDeniedRequests", () => import("./migrations/091_AuthConnectDeniedRequests.ts")],
  [
    92,
    "QueuedTurnInputIndexJsonValid",
    () => import("./migrations/092_QueuedTurnInputIndexJsonValid.ts"),
  ],
  [93, "ProviderTurnAttemptIndex", () => import("./migrations/093_ProviderTurnAttemptIndex.ts")],
  [
    94,
    "TurnItemMessageOrdinalIndex",
    () => import("./migrations/094_TurnItemMessageOrdinalIndex.ts"),
  ],
  [95, "TurnItemInlineWorkOutput", () => import("./migrations/095_TurnItemInlineWorkOutput.ts")],
  [
    96,
    "RepairStaleTitleRegeneration",
    () => import("./migrations/096_RepairStaleTitleRegeneration.ts"),
  ],
  [97, "IssueTrackerBindings", () => import("./migrations/097_IssueTrackerBindings.ts")],
  [98, "ActiveShellIndexIndexes", () => import("./migrations/098_ActiveShellIndexIndexes.ts")],
  [99, "BackgroundRecoveryIndexes", () => import("./migrations/099_BackgroundRecoveryIndexes.ts")],
  [100, "TurnStartReadIndexes", () => import("./migrations/100_TurnStartReadIndexes.ts")],
  [101, "DelegatedTaskReadIndexes", () => import("./migrations/101_DelegatedTaskReadIndexes.ts")],
  [102, "ThreadItemCounts", () => import("./migrations/102_ThreadItemCounts.ts")],
  [
    103,
    "IssueTrackerAdditionalScopes",
    () => import("./migrations/103_IssueTrackerAdditionalScopes.ts"),
  ],
  [
    104,
    "ProjectionProjectsTrackedFolders",
    () => import("./migrations/104_ProjectionProjectsTrackedFolders.ts"),
  ],
  [105, "TaskFolders", () => import("./migrations/105_TaskFolders.ts")],
  [106, "WorktreePathKeyIndex", () => import("./migrations/106_WorktreePathKeyIndex.ts")],
  [107, "DeferredSlashCommandIndex", () => import("./migrations/107_DeferredSlashCommandIndex.ts")],
  [108, "AgentFeedback", () => import("./migrations/108_AgentFeedback.ts")],
  [109, "IssueTrackerAccounts", () => import("./migrations/109_IssueTrackerAccounts.ts")],
  [110, "Workflows", () => import("./migrations/110_Workflows.ts")],
  [111, "SupersededRunAttemptIndex", () => import("./migrations/111_SupersededRunAttemptIndex.ts")],
  [112, "LayoutCommandApprovals", () => import("./migrations/112_LayoutCommandApprovals.ts")],
  [113, "WorkflowSkippedRuns", () => import("./migrations/113_WorkflowSkippedRuns.ts")],
  [114, "WorkflowRunIndexes", () => import("./migrations/114_WorkflowRunIndexes.ts")],
  [115, "WorkflowRunTags", () => import("./migrations/115_WorkflowRunTags.ts")],
  [116, "ForkHistoryMembership", () => import("./migrations/116_ForkHistoryMembership.ts")],
  [117, "WorkflowMailSender", () => import("./migrations/117_WorkflowMailSender.ts")],
  [118, "WorkflowPools", () => import("./migrations/118_WorkflowPools.ts")],
  [119, "WorkflowRunSubject", () => import("./migrations/119_WorkflowRunSubject.ts")],
  [
    120,
    "PeerLinkReachabilityErrors",
    () => import("./migrations/120_PeerLinkReachabilityErrors.ts"),
  ],
  [121, "AgentFeedbackErrorCode", () => import("./migrations/121_AgentFeedbackErrorCode.ts")],
  [122, "WorkflowOpenedRunReceipts", () => import("./migrations/122_WorkflowOpenedRunReceipts.ts")],
  [123, "WorkflowRunTagIndex", () => import("./migrations/123_WorkflowRunTagIndex.ts")],
  [124, "PullRequestThreadIndex", () => import("./migrations/124_PullRequestThreadIndex.ts")],
  [
    125,
    "WorkflowRunReferenceLookup",
    () => import("./migrations/125_WorkflowRunReferenceLookup.ts"),
  ],
  [
    126,
    "ScheduledTaskPendingOutcome",
    () => import("./migrations/126_ScheduledTaskPendingOutcome.ts"),
  ],
  [127, "ScheduledRunPromptIndex", () => import("./migrations/127_ScheduledRunPromptIndex.ts")],
  [
    128,
    "RunRestartContinuationIndex",
    () => import("./migrations/128_RunRestartContinuationIndex.ts"),
  ],
  [129, "PendingSettleScripts", () => import("./migrations/129_PendingSettleScripts.ts")],
  [130, "CleanMessageSearchIndex", () => import("./migrations/130_CleanMessageSearchIndex.ts")],
  [131, "WorkflowRunResultPreviews", () => import("./migrations/131_WorkflowRunResultPreviews.ts")],
  [
    132,
    "DropCommandReceiptSequenceIndex",
    () => import("./migrations/132_DropCommandReceiptSequenceIndex.ts"),
  ],
  [
    133,
    "StripStoredToolOutputImageBytes",
    () => import("./migrations/133_StripStoredToolOutputImageBytes.ts"),
  ],
  [
    134,
    "RefreshLinkLabelSearchText",
    () => import("./migrations/134_RefreshLinkLabelSearchText.ts"),
  ],
  [135, "ScheduledTaskGateScript", () => import("./migrations/135_ScheduledTaskGateScript.ts")],
  [
    136,
    "DropUnusedNodeAndTurnItemIndexes",
    () => import("./migrations/136_DropUnusedNodeAndTurnItemIndexes.ts"),
  ],
  [137, "EffectClaimIndex", () => import("./migrations/137_EffectClaimIndex.ts")],
  [
    138,
    "ActiveShellIndexDelegatedFrom",
    () => import("./migrations/138_ActiveShellIndexDelegatedFrom.ts"),
  ],
  [
    139,
    "TurnItemFoldPlanningIndexes",
    () => import("./migrations/139_TurnItemFoldPlanningIndexes.ts"),
  ],
  [140, "LimitRecoveryWakeIndex", () => import("./migrations/140_LimitRecoveryWakeIndex.ts")],
  [141, "PendingHandoffIndex", () => import("./migrations/141_PendingHandoffIndex.ts")],
  [142, "ThreadWorktreeLookupIndex", () => import("./migrations/142_ThreadWorktreeLookupIndex.ts")],
  [143, "IssueThreadIndex", () => import("./migrations/143_IssueThreadIndex.ts")],
  [144, "ScheduledTaskSendMode", () => import("./migrations/144_ScheduledTaskSendMode.ts")],
  [
    145,
    "SubagentResultTransferIndex",
    () => import("./migrations/145_SubagentResultTransferIndex.ts"),
  ],
  [146, "EffectOutboxPruneIndex", () => import("./migrations/146_EffectOutboxPruneIndex.ts")],
  [147, "WorkflowStepThreadIndex", () => import("./migrations/147_WorkflowStepThreadIndex.ts")],
  [148, "HomeWidgets", () => import("./migrations/148_HomeWidgets.ts")],
  [
    149,
    "HomeWidgetInlineWorkOutput",
    () => import("./migrations/149_HomeWidgetInlineWorkOutput.ts"),
  ],
  [150, "ActiveThreadGroupIndex", () => import("./migrations/150_ActiveThreadGroupIndex.ts")],
  [151, "WebhookTaskDueIndex", () => import("./migrations/151_WebhookTaskDueIndex.ts")],
  [152, "GuestShareLookupIndex", () => import("./migrations/152_GuestShareLookupIndex.ts")],
  [153, "RunUpdatedEventIndex", () => import("./migrations/153_RunUpdatedEventIndex.ts")],
  [
    154,
    "WorkflowRunsByWorkflowIndex",
    () => import("./migrations/154_WorkflowRunsByWorkflowIndex.ts"),
  ],
  [155, "WorkflowExpiryIndexes", () => import("./migrations/155_WorkflowExpiryIndexes.ts")],
  [156, "WorkflowRunningStepIndex", () => import("./migrations/156_WorkflowRunningStepIndex.ts")],
  [157, "FreshContextRunIndex", () => import("./migrations/157_FreshContextRunIndex.ts")],
  [
    158,
    "WorkflowRunsParentWaitIndex",
    () => import("./migrations/158_WorkflowRunsParentWaitIndex.ts"),
  ],
  [159, "LiveRunForkIndex", () => import("./migrations/159_LiveRunForkIndex.ts")],
  [
    160,
    "ProjectSettledThreadsIndex",
    () => import("./migrations/160_ProjectSettledThreadsIndex.ts"),
  ],
  [
    161,
    "TimelineHistoryReadIndexes",
    () => import("./migrations/161_TimelineHistoryReadIndexes.ts"),
  ],
  [
    162,
    "LegacyCommandReceiptsIndex",
    () => import("./migrations/162_LegacyCommandReceiptsIndex.ts"),
  ],
  [163, "ThreadMessageCjkSearch", () => import("./migrations/163_ThreadMessageCjkSearch.ts")],
  [
    164,
    "ProviderThreadNativeIdIndex",
    () => import("./migrations/164_ProviderThreadNativeIdIndex.ts"),
  ],
  [165, "ProviderTurnUsageIndex", () => import("./migrations/165_ProviderTurnUsageIndex.ts")],
  [
    166,
    "PendingMergeBackTransferIndex",
    () => import("./migrations/166_PendingMergeBackTransferIndex.ts"),
  ],
  [167, "RemoteDelegatedTaskIndex", () => import("./migrations/167_RemoteDelegatedTaskIndex.ts")],
  [168, "TurnPlanningIndexes", () => import("./migrations/168_TurnPlanningIndexes.ts")],
  [169, "LiveWindowReadIndexes", () => import("./migrations/169_LiveWindowReadIndexes.ts")],
  [170, "TaskFolderBaseBranch", () => import("./migrations/170_TaskFolderBaseBranch.ts")],
  [
    171,
    "DeletedThreadWorktreeIndex",
    () => import("./migrations/171_DeletedThreadWorktreeIndex.ts"),
  ],
  [
    172,
    "PullRequestWatchCandidateIndex",
    () => import("./migrations/172_PullRequestWatchCandidateIndex.ts"),
  ],
  [173, "RemoteResultIndex", () => import("./migrations/173_RemoteResultIndex.ts")],
  [174, "DeletedThreadIndex", () => import("./migrations/174_DeletedThreadIndex.ts")],
  [175, "RunProviderInstanceIndex", () => import("./migrations/175_RunProviderInstanceIndex.ts")],
  [176, "WorkflowStepThreadIndexes", () => import("./migrations/176_WorkflowStepThreadIndexes.ts")],
  [
    177,
    "ProviderAutoUpdateReleases",
    () => import("./migrations/177_ProviderAutoUpdateReleases.ts"),
  ],
  [178, "ScheduledTaskCreatedFrom", () => import("./migrations/178_ScheduledTaskCreatedFrom.ts")],
  [179, "ContextHandoffWindowIndex", () => import("./migrations/179_ContextHandoffWindowIndex.ts")],
  [
    180,
    "ScopedMessageSearchThreadTriggers",
    () => import("./migrations/180_ScopedMessageSearchThreadTriggers.ts"),
  ],
  [181, "RefreshEscapeSearchText", () => import("./migrations/181_RefreshEscapeSearchText.ts")],
  [182, "WorkflowStepMessage", () => import("./migrations/182_WorkflowStepMessage.ts")],
] as const;

export const migrationManifest = migrationEntries.map(([id, name]) => [id, name] as const);

// Startup screens warn before steps that scan or rewrite every turn item, event, or message.
const LONG_MIGRATION_IDS: ReadonlySet<number> = new Set([
  60, 62, 64, 66, 68, 69, 72, 73, 81, 82, 85, 86, 88, 92, 94, 95, 99, 130, 133, 134, 139, 149, 153,
  161, 163, 165, 168, 181,
]);

// The newest migration that can outlast the fixed 30-minute deadline of older service launchers on
// a large database. Under one, a remote update refuses a large database with it pending. Move this
// to a newer migration that rebuilds indexes over every turn item, event, or message.
export const LATEST_DEADLINE_BREAKING_MIGRATION_ID = 139;

// Node accounts for the process's cgroup limit. Leave room for the WAL and other allocations.
export const migrationPrefetchBytes = (availableBytes: number) => Math.floor(availableBytes * 0.75);

// SQLite skips overflow pages during index builds, defeating filesystem read-ahead.
// Closing another descriptor here would drop SQLite's POSIX locks. Only a child opens the file.
const migrationPrefetch = Effect.fn("migrationPrefetch")(
  function* () {
    const platform = yield* HostProcess.Platform;
    if (platform !== "darwin" && platform !== "linux") return;
    const spawner = yield* Effect.serviceOption(ChildProcessSpawner.ChildProcessSpawner);
    if (Option.isNone(spawner)) return;
    const sql = yield* SqlClient.SqlClient;
    const [db] = yield* sql<{ file: string; bytes: number }>`
      SELECT file, page_count * page_size AS bytes
      FROM pragma_database_list, pragma_page_count, pragma_page_size
      WHERE name = 'main'
    `;
    const MiB = 1024 * 1024;
    if (!db?.file || db.bytes < 128 * MiB) return;
    const readCommand = (skip: number, count: number) =>
      ChildProcess.make(
        "/bin/dd",
        [`if=${db.file}`, "of=/dev/null", `bs=${MiB}`, `skip=${skip}`, `count=${count}`],
        {
          stdin: "ignore",
          stdout: "ignore",
          stderr: "ignore",
          ...(platform === "linux" ? { forceKillAfter: "2 seconds" } : {}),
        },
      );

    if (platform === "darwin") {
      const totalMemory = yield* HostProcess.TotalMemoryBytes;
      yield* spawner.value.spawn(readCommand(0, Math.floor(totalMemory() / 2 / MiB)));
      return;
    }

    const available = yield* HostProcess.AvailableMemoryBytes;
    const count = Math.min(
      Math.ceil(db.bytes / (4 * MiB)),
      Math.floor(migrationPrefetchBytes(available()) / (4 * MiB)),
    );
    if (count < 1) return;
    // exitCode scopes each child to its read so a failure stops the other readers before migrations run.
    const read = Effect.fn("Migrations.readRange")(function* (skip: number) {
      const code = yield* spawner.value.exitCode(readCommand(skip, count));
      if (code !== 0) return yield* Effect.fail(code);
    });
    return Effect.forEach([0, count, 2 * count, 3 * count], read, {
      concurrency: "unbounded",
      discard: true,
    }).pipe(Effect.ignore);
  },
  Effect.catch(() => Effect.undefined),
);

const makeMigrationLoader = (throughId?: number): Migrator.Loader<never> =>
  Effect.succeed(
    migrationEntries
      .filter(([id]) => throughId === undefined || id <= throughId)
      .map(([id, name, load]) => [id, name, Effect.promise(load)] as const),
  );

const FIRST_V2_MIGRATION_ID = 55;
const manifestNames = new Map<number, string>(migrationManifest);
export const BUILD_MIGRATION_HEAD = Math.max(...migrationManifest.map(([id]) => id));
type MigrationRow = { readonly id: number; readonly name: string };

// The person reads the first sentence; the rest is for the report they send.
const DIFFERENT_VERSION_MESSAGE =
  "Your Up.computer data was saved by a different version, and this version can't open it safely. Install the version you used last, or contact support.";

// A track switch is safe only when this build knows the recorded V2 history. Older
// databases can have site-local migrations before V2, so those remain warnings.
export function checkMigrationHistory(
  recorded: ReadonlyArray<MigrationRow>,
  throughId = BUILD_MIGRATION_HEAD,
) {
  const unknown = recorded.findLast(
    ({ id }) => id >= FIRST_V2_MIGRATION_ID && !manifestNames.has(id),
  );
  if (unknown) {
    return {
      reason: `${DIFFERENT_VERSION_MESSAGE} Details: this build does not know database migration ${unknown.id}_${unknown.name}; its latest migration is ${BUILD_MIGRATION_HEAD}.`,
    };
  }

  // Preview ids move before the migrator skips everything up to the highest recorded id.
  const history =
    throughId < FIRST_V2_MIGRATION_ID ? recorded : reconciledV2PreviewHistory(recorded);
  if (history === null) {
    return {
      reason: `${DIFFERENT_VERSION_MESSAGE} Details: a V2 preview database has unexpected later migrations.`,
    };
  }
  const latest = history.at(-1)?.id ?? 0;
  const names = new Map(history.map(({ id, name }) => [id, name]));
  for (const [id, name] of migrationManifest) {
    if (id < FIRST_V2_MIGRATION_ID || id > latest || id > throughId) continue;
    const actual = names.get(id);
    if (actual !== name) {
      return {
        reason: `${DIFFERENT_VERSION_MESSAGE} Details: the migration history would skip ${id}_${name} (recorded: ${actual ?? "nothing"}).`,
      };
    }
  }
  return { history, latest, preview: history !== recorded };
}

export const checkMigrations = Effect.fn("checkMigrations")(function* (throughId?: number) {
  const sql = yield* SqlClient.SqlClient;
  const tables = yield* sql`
    SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'effect_sql_migrations'
  `;
  if (tables.length === 0) return { latest: 0, preview: false };
  const recorded = yield* sql<MigrationRow>`
    SELECT migration_id AS id, name FROM effect_sql_migrations ORDER BY migration_id
  `;
  const result = checkMigrationHistory(recorded, throughId);
  if (result.reason !== undefined) {
    return yield* new Migrator.MigrationError({ kind: "BadState", message: result.reason });
  }
  const divergent = result.history.flatMap(({ id, name }) => {
    const expected = manifestNames.get(id);
    return expected === name ? [] : [`${id}:${name} (this build: ${expected ?? "unknown"})`];
  });
  if (divergent.length > 0) {
    yield* Effect.logWarning(
      "Database migration history diverges from this build; recorded migration ids are skipped, not reconciled by name.",
    ).pipe(Effect.annotateLogs({ divergent }));
  }
  return { latest: result.latest, preview: result.preview };
});

export const isDatabaseBusy = (cause: unknown) =>
  SqlError.isSqlError(cause) && cause.reason._tag === "LockTimeoutError";

// Closing a writer can checkpoint a WAL left by a crashed server, even without a single write.
export const checkDatabaseFile = Effect.fn("checkDatabaseFile")(function* (
  filename: string,
  options?: {
    readonly writerWorker?: boolean;
    readonly sqliteClientLayer?: typeof NodeSqliteClient.layer;
  },
) {
  const clientLayer = options?.sqliteClientLayer ?? NodeSqliteClient.layer;
  yield* checkMigrations().pipe(
    Effect.provide(
      clientLayer({
        ...(options?.writerWorker === undefined ? {} : { writerWorker: options.writerWorker }),
        filename,
        readonly: true,
      }),
    ),
  );
});

const run = Migrator.make({});

export interface RunMigrationsOptions {
  readonly toMigrationInclusive?: number | undefined;
}

export const runMigrations = Effect.fn("runMigrations")(function* ({
  toMigrationInclusive,
}: RunMigrationsOptions = {}) {
  const progress = yield* Effect.serviceOption(DatabaseMigrationProgress.DatabaseMigrationProgress);
  const { latest: latestRecordedId, preview } = yield* checkMigrations(toMigrationInclusive);
  // The desktop waits past its readiness budget until the finished line follows this one.
  const hasPending = preview || latestRecordedId < (toMigrationInclusive ?? BUILD_MIGRATION_HEAD);
  if (hasPending) {
    yield* Effect.log(DATABASE_MIGRATIONS_STARTED_MESSAGE);
  }
  // A V1 ledger stops at 37, so it always has pending migrations; the reconcile takes the write lock.
  const upComputerV1Migrations =
    hasPending && (toMigrationInclusive === undefined || toMigrationInclusive >= 37)
      ? yield* reconcileUpComputerV1Migrations()
      : [];
  const previewMigrations = preview ? yield* reconcileV2PreviewMigration() : [];
  const pending = migrationEntries.filter(
    ([id]) =>
      id > latestRecordedId && (toMigrationInclusive === undefined || id <= toMigrationInclusive),
  );
  // One transaction per migration: an index build on a large database can take minutes, and a
  // restart then resumes after the last finished migration instead of rolling all of them back.
  const executedMigrations: Array<readonly [id: number, name: string]> = [
    ...upComputerV1Migrations,
    ...previewMigrations,
  ];
  yield* Effect.gen(function* () {
    const prefetch =
      latestRecordedId > 0 && pending.some(([id]) => id === 139 || id === 149 || id === 153)
        ? yield* migrationPrefetch()
        : undefined;
    for (const [index, [id, name]] of pending.entries()) {
      const step = {
        current: index + 1,
        total: pending.length,
        ...(LONG_MIGRATION_IDS.has(id) || (index === 0 && prefetch) ? { long: true } : {}),
      };
      if (Option.isSome(progress)) {
        yield* Ref.set(progress.value.current, step);
      }
      if (latestRecordedId > 0) {
        yield* Effect.log(formatDatabaseMigrationProgress(step)).pipe(
          Effect.annotateLogs({
            migration: `${id}_${name}`,
            progress: `${index + 1} of ${pending.length}`,
          }),
        );
      }
      if (index === 0 && prefetch) yield* prefetch;
      executedMigrations.push(...(yield* run({ loader: makeMigrationLoader(id) })));
    }
  }).pipe(
    Effect.scoped,
    Effect.ensuring(Option.isSome(progress) ? Ref.set(progress.value.current, null) : Effect.void),
  );
  if (toMigrationInclusive === undefined) {
    // A ledger this build does not recognize cannot be repaired here; stop startup.
    yield* runExperimentalFeatureMigrations([CORE_FEATURE_MIGRATIONS]).pipe(
      Effect.catchTags({ FeatureMigrationError: Effect.die }),
    );
  }
  const migrations = executedMigrations.map(([id, name]) => `${id}_${name}`);
  yield* migrations.length === 0
    ? Effect.logDebug("Database schema is current")
    : Effect.log(DATABASE_MIGRATIONS_FINISHED_MESSAGE).pipe(Effect.annotateLogs({ migrations }));

  return executedMigrations;
});
