import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { requireUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { CreateStaffForm } from "@/components/staff/create-staff-form";
import { createAdminAction } from "@/lib/actions/staff";
import { CampusActionForm } from "@/components/campus/action-form";
import { changeAccountStatusAction, resetCampusPasswordAction } from "@/lib/actions/campus";
import { ROLE_LABEL } from "@/lib/roles";
import { getCampusTimeZone } from "@/lib/campus-settings";
import { saveCampusTimeZone } from "@/lib/actions/schedule";
import { Field, Input } from "@/components/ui/form";
import { defaultAccent, defaultPrimary, getAcademyBrand } from "@/lib/academy-brand";
import { saveAcademyBrand } from "@/lib/actions/branding";
import { LogoWordmark } from "@/components/brand/logo";
import { AcademyBrandForm } from "@/components/brand/academy-brand-form";

export default async function SettingsPage() {
  const user = await requireUser(["ADMIN"]);
  const [timeZone, brand, accounts] = await Promise.all([
    getCampusTimeZone(),
    getAcademyBrand(),
    prisma.user.findMany({
      where: { role: { in: ["ADMIN", "TUTOR", "STUDENT", "PARENT"] } },
      select: { id: true, name: true, email: true, role: true, status: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  return (
    <div>
      <PageHeader title="Settings" description="Platform and account settings." />
      <div className="grid gap-4 md:grid-cols-2 max-w-2xl">
        <Card className="md:col-span-2">
          <CardContent>
            <h2 className="mb-2 font-semibold">Academy branding</h2>
            <p className="mb-4 text-sm text-muted">Set the name, logo, and colours people see when they sign in and use ClassLane.</p>
            <div className="mb-4 rounded-lg border border-border bg-background p-3">
              <LogoWordmark />
            </div>
            <AcademyBrandForm
              name={brand.name ?? ""}
              primary={brand.primary ?? defaultPrimary}
              accent={brand.accent ?? defaultAccent}
              hasLogo={Boolean(brand.logoUrl)}
            />
            <div className="mt-3">
              <CampusActionForm action={saveAcademyBrand} label="Restore ClassLane defaults" variant="outline">
                <input type="hidden" name="brandAction" value="reset" />
              </CampusActionForm>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <h3 className="text-sm font-semibold mb-2">Account</h3>
            <p className="text-sm text-muted mb-3">{user.name} · {user.email}</p>
            <Link href="/change-password" className="text-sm text-primary hover:underline">
              Change password
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <h3 className="text-sm font-semibold mb-2">Timetable settings</h3>
            <CampusActionForm action={saveCampusTimeZone} label="Save time zone">
              <Field label="Academy time zone" htmlFor="academy-time-zone" hint="Already scheduled lessons keep their original instant.">
                <Input id="academy-time-zone" name="timeZone" list="academy-zones" defaultValue={timeZone} placeholder="Asia/Kuala_Lumpur" required />
              </Field>
              <datalist id="academy-zones">
                {["UTC", ...Intl.supportedValuesOf("timeZone")].map((zone) => <option key={zone} value={zone} />)}
              </datalist>
            </CampusActionForm>
          </CardContent>
        </Card>
        <Card className="md:row-span-2">
          <CardContent>
            <h3 className="text-sm font-semibold mb-2">Account access</h3>
            <ul className="mb-4 divide-y divide-border">
              {accounts.map((a) => (
                <li key={a.id} className="py-2 space-y-1">
                  <p className="font-medium text-sm">{a.name}</p>
                  <p className="text-sm text-muted wrap-anywhere">{ROLE_LABEL[a.role]} · {a.email} · {a.status === "ACTIVE" ? "Active" : "Suspended"}</p>
                  {a.id !== user.id && (
                    <div className="flex flex-wrap items-start gap-2">
                      <CampusActionForm
                        action={changeAccountStatusAction.bind(null, a.id)}
                        label={`${a.status === "ACTIVE" ? "Suspend" : "Reactivate"} ${a.name}`} variant="outline"
                      >
                        <input type="hidden" name="status" value={a.status === "ACTIVE" ? "INACTIVE" : "ACTIVE"} />
                      </CampusActionForm>
                      {a.status === "ACTIVE" && (
                        <details>
                          <summary className="cursor-pointer text-sm text-muted">Password reset</summary>
                          <CampusActionForm action={resetCampusPasswordAction.bind(null, a.id)} label="Issue temporary password" variant="outline" />
                        </details>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <h4 className="text-sm font-semibold mb-2">Add admin</h4>
            <CreateStaffForm action={createAdminAction} submitLabel="Create admin" />
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <h3 className="text-sm font-semibold mb-2">ClassLane by KanyouAI</h3>
            <p className="text-sm text-muted">
              School operations for tutoring centres and small academies.
            </p>
            <Link href="/payments" className="mt-2 inline-block text-sm text-primary hover:underline">Optional fee records</Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
