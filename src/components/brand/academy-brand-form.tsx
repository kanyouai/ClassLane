"use client";

import { useState } from "react";
import { CampusActionForm } from "@/components/campus/action-form";
import { Field, Input } from "@/components/ui/form";
import { saveAcademyBrand } from "@/lib/actions/branding";

type BrandFormValues = {
  name: string;
  primary: string;
  accent: string;
  hasLogo: boolean;
};

export function AcademyBrandForm(values: BrandFormValues) {
  return (
    <CampusActionForm action={saveAcademyBrand} label="Save branding">
      <AcademyBrandFields key={JSON.stringify(values)} {...values} />
    </CampusActionForm>
  );
}

function AcademyBrandFields({ name, primary, accent, hasLogo }: BrandFormValues) {
  const [academyName, setAcademyName] = useState(name);
  const [primaryColour, setPrimaryColour] = useState(primary);
  const [accentColour, setAccentColour] = useState(accent);

  return (
    <>
      <Field label="Academy name" htmlFor="brand-name">
        <Input id="brand-name" name="name" maxLength={64} value={academyName} onChange={(event) => setAcademyName(event.target.value)} placeholder="Your academy" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Primary colour" htmlFor="brand-primary">
          <Input type="color" id="brand-primary" name="primary" value={primaryColour} onChange={(event) => setPrimaryColour(event.target.value)} className="cursor-pointer p-1" />
        </Field>
        <Field label="Accent colour" htmlFor="brand-accent">
          <Input type="color" id="brand-accent" name="accent" value={accentColour} onChange={(event) => setAccentColour(event.target.value)} className="cursor-pointer p-1" />
        </Field>
      </div>
      <Field label="Academy logo" htmlFor="brand-logo" hint="Static PNG, JPEG, or WebP up to 2 MB.">
        <Input type="file" id="brand-logo" name="logo" accept="image/png,image/jpeg,image/webp" className="py-1" />
      </Field>
      {hasLogo && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="removeLogo" className="accent-primary" /> Remove current logo
        </label>
      )}
    </>
  );
}
