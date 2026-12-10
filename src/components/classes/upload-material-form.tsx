"use client";

import { useActionState, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { upload } from "@vercel/blob/client";
import { uploadMaterialAction } from "@/lib/actions/materials";
import { Input, Textarea, Field, FormError } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

function SubmitButton({ busy, label }: { busy: boolean; label?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending || busy}>
      {label ?? (pending || busy ? "Uploading..." : "Upload")}
    </Button>
  );
}

export function UploadMaterialForm({
  classId,
  kind,
  directUpload = false,
}: {
  classId: number;
  kind: "FILE" | "RECORDING";
  directUpload?: boolean;
}) {
  const [state, formAction] = useActionState(uploadMaterialAction, undefined);
  const [isPending, startTransition] = useTransition();
  const [progress, setProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string>();

  // With Vercel Blob enabled, the browser uploads the file directly to storage
  // and only the resulting pathname is sent to the server action.
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    if (!directUpload) return;
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      setUploadError("Choose a file to upload.");
      return;
    }

    setUploadError(undefined);
    setProgress(0);
    try {
      const ext = file.name.includes(".") ? file.name.slice(file.name.lastIndexOf(".")).slice(0, 20) : "";
      const blob = await upload(`materials/${classId}/${crypto.randomUUID()}${ext}`, file, {
        access: "private",
        handleUploadUrl: "/api/uploads",
        contentType: file.type || undefined,
        multipart: file.size > 10 * 1024 * 1024,
        onUploadProgress: ({ percentage }) => setProgress(Math.round(percentage)),
      });
      formData.delete("file");
      formData.set("blobPathname", blob.pathname);
      formData.set("fileName", file.name);
      startTransition(() => formAction(formData));
      form.reset();
    } catch (error) {
      setUploadError((error as Error).message || "Upload failed.");
    } finally {
      setProgress(null);
    }
  }

  const uploading = progress !== null;

  return (
    <form action={formAction} onSubmit={handleSubmit} className="space-y-3">
      <input type="hidden" name="classId" value={classId} />
      <input type="hidden" name="kind" value={kind} />
      <FormError message={uploadError ?? state?.error} />
      {state?.success && !uploadError && <p className="text-sm text-success">{state.success}</p>}
      <Field label="Title" htmlFor={`title-${kind}`}>
        <Input id={`title-${kind}`} name="title" required placeholder={kind === "RECORDING" ? "Lesson 4 recording" : "Chapter 3 worksheet"} />
      </Field>
      <Field label="Description (optional)" htmlFor={`desc-${kind}`}>
        <Textarea id={`desc-${kind}`} name="description" rows={2} />
      </Field>
      <Field label={kind === "RECORDING" ? "Recording file" : "File"} htmlFor={`file-${kind}`}>
        <input
          id={`file-${kind}`}
          name="file"
          type="file"
          required
          accept={kind === "RECORDING" ? "video/*,audio/*" : undefined}
          className="block w-full text-sm text-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary file:px-3 file:py-1.5 file:text-sm file:font-medium"
        />
      </Field>
      <SubmitButton busy={uploading || isPending} label={uploading ? `Uploading ${progress}%` : undefined} />
    </form>
  );
}
