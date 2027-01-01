import type * as Cloudflare from "@alchemy.run/cloudflare";
import * as Context from "effect/Context";
import type * as Effect from "effect/Effect";

import type * as FcmDeliveries from "../deliveries.ts";

export class FcmDeliveryQueueSender extends Context.Service<
  FcmDeliveryQueueSender,
  {
    readonly send: (
      body: FcmDeliveries.FcmDeliveryJob,
    ) => Effect.Effect<void, Cloudflare.Queues.SendError>;
  }
>()("t3code-relay/agent-activity/fcm/delivery-queue/sender/FcmDeliveryQueueSender") {}
