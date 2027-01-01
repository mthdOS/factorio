import type { StaticScreenProps } from "@react-navigation/native";
import type { TurnItemId } from "@t3tools/contracts/base-schemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { AddProjectDestinationScreen } from "./screen";

type AddProjectDestinationRouteParams = {
  readonly environmentId?: string | string[];
  readonly source?: string | string[];
  readonly remoteUrl?: string | string[];
  readonly repositoryTitle?: string | string[];
  readonly repositoryName?: string | string[];
  readonly prompt?: string | string[];
  readonly subdirectory?: string;
  readonly handoff?: ScopedThreadRef & { readonly turnItemId?: TurnItemId };
};

export function AddProjectDestinationRoute({
  route,
}: StaticScreenProps<AddProjectDestinationRouteParams | undefined>) {
  return <AddProjectDestinationScreen {...(route.params ?? {})} />;
}
