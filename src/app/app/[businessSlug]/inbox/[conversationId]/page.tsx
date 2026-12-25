import { InboxClient } from "@/components/inbox/InboxClient";

export default async function BusinessInboxConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = await params;
  return <InboxClient initialConversationId={conversationId} />;
}
