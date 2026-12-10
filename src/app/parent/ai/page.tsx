import { PageHeader } from "@/components/ui/page-header";
import { AiChat } from "@/components/ai/ai-chat";
import { AI_EXAMPLES } from "@/lib/ai-examples";

export default function ParentAiPage() {
  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col">
      <PageHeader title="ClassLane AI" description="Ask about your child's progress and balance." />
      <div className="flex-1 min-h-0 border border-border rounded-xl bg-surface">
        <AiChat examples={AI_EXAMPLES.PARENT} />
      </div>
    </div>
  );
}
