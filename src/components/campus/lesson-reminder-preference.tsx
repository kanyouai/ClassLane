import { CampusActionForm } from "@/components/campus/action-form";
import { setLessonReminders } from "@/lib/actions/schedule";

export function LessonReminderPreference({ enabled }: { enabled: boolean }) {
  return (
    <div className="mb-5 space-y-2">
      <p className="text-sm text-muted">In-app lesson reminders · {enabled ? "On" : "Off"}</p>
      <CampusActionForm action={setLessonReminders} label={enabled ? "Turn off reminders" : "Enable reminders"} variant="outline">
        <input type="hidden" name="enabled" value={enabled ? "false" : "true"} />
      </CampusActionForm>
    </div>
  );
}
