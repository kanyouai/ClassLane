import { PageHeader } from "@/components/ui/page-header";
import { AiChat } from "@/components/ai/ai-chat";
import { AI_EXAMPLES } from "@/lib/ai-examples";

export default function AdminAiPage() {
  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col">
      <PageHeader title="ClassLane AI" description="Ask about students, files, payments, and mistakes across the platform." />
      <div className="flex-1 min-h-0 border border-border rounded-xl bg-surface">
        <AiChat examples={AI_EXAMPLES.ADMIN} />
      </div>
    </div>
  );
}
