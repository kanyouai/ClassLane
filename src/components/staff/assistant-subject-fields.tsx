export function AssistantSubjectFields({
  subjects,
  selected = [],
}: {
  subjects: string[];
  selected?: string[];
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">Subjects</legend>
      {subjects.length === 0 ? (
        <p className="text-xs text-muted">Create a class to make its subject available here.</p>
      ) : (
        <>
          <p className="text-xs text-muted">The assistant can access current and future classes in the selected subjects.</p>
          <div className="max-h-48 space-y-1 overflow-y-auto">
            {subjects.map((subject) => (
              <label key={subject} className="flex items-start gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-background">
                <input
                  type="checkbox"
                  name="subjects"
                  value={subject}
                  defaultChecked={selected.includes(subject)}
                  className="mt-0.5 size-4 shrink-0 accent-primary"
                />
                <span className="wrap-anywhere">{subject}</span>
              </label>
            ))}
          </div>
        </>
      )}
    </fieldset>
  );
}
