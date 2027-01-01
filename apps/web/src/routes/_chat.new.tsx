import { parseNewThreadLink } from "@t3tools/client/prompt-links";
import { createFileRoute } from "@tanstack/react-router";
import { T, useMessages } from "gt-react";
import { NewThreadLinkView } from "../components/prompt-links/new-thread/link-view";
import { useRawLocationSearch } from "../components/prompt-links/raw-location/use-search";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "../components/ui/empty";
import { SidebarInset } from "../components/ui/sidebar/index";
import { useFormattingLocale } from "../i18n/provider";

function NewThreadLinkRoute() {
  const search = useRawLocationSearch();
  const resolve = useMessages();
  const locale = useFormattingLocale();
  const parsed = parseNewThreadLink(search, resolve, { locale });
  if (!parsed.ok) {
    return (
      <SidebarInset className="h-dvh min-h-0 overflow-hidden overscroll-y-none">
        <Empty className="flex-1">
          <EmptyHeader className="max-w-md">
            <EmptyTitle>
              <T>Could not open the link</T>
            </EmptyTitle>
            <EmptyDescription>{parsed.error}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </SidebarInset>
    );
  }
  return <NewThreadLinkView key={search} link={parsed.value} />;
}

export const Route = createFileRoute("/_chat/new")({
  component: NewThreadLinkRoute,
});
