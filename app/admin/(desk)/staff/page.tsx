import { requireShop } from "@/lib/auth";
import { listStaff } from "@/lib/queries";
import { toggleStaff } from "@/app/admin/actions";
import { PageHead, Panel } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/ConfirmButton";
import StaffForm from "./StaffForm";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const user = await requireShop();
  const staff = listStaff(user.shop_id);
  const isOwner = user.role === "owner";

  return (
    <div>
      <PageHead eyebrow="Employee roles" title="Who is on the desk">
        <span className="text-[11.5px] text-faint">{staff.length} accounts · this shop only</span>
      </PageHead>

      <Panel title="Team">
        <div className="overflow-x-auto">
          <table className="data-table min-w-[560px]">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Added</th><th className="text-right">Access</th></tr>
            </thead>
            <tbody>
              {staff.map((s) => (
                <tr key={s.id} className="row-hover">
                  <td className="font-medium">
                    {s.name}
                    {s.id === user.id && <span className="ml-2 text-[10.5px] text-faint">you</span>}
                  </td>
                  <td className="text-[12.5px] text-muted">{s.email}</td>
                  <td className="capitalize text-[12.5px]">{s.role}</td>
                  <td className="num text-[12px] text-faint">
                    {new Date(s.created_at.replace(" ", "T") + "Z").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                  </td>
                  <td className="text-right">
                    {s.active ? (
                      <span className="badge badge-good">Active</span>
                    ) : (
                      <span className="badge badge-muted">Disabled</span>
                    )}
                    {isOwner && s.id !== user.id && (
                      <form action={toggleStaff} className="ml-2 inline">
                        <input type="hidden" name="staffId" value={s.id} />
                        <SubmitButton className="btn btn-sm btn-ghost h-7 min-h-0">{s.active ? "Disable" : "Enable"}</SubmitButton>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {isOwner ? (
        <Panel title="Add a staff login" className="mt-3">
          <StaffForm />
        </Panel>
      ) : (
        <p className="mt-3 rounded-md border border-line bg-surface px-4 py-3 text-[12px] text-faint">
          Only the shop owner can add or disable staff accounts.
        </p>
      )}

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Panel title="What staff can do">
          <ul className="space-y-1.5 px-4 py-3.5 text-[12px] text-muted">
            <li>· See the live queue, orders, payments, customers and reports</li>
            <li>· Advance orders, mark payments received, assign printers</li>
            <li>· Print the QR poster</li>
          </ul>
        </Panel>
        <Panel title="What only the owner can do">
          <ul className="space-y-1.5 px-4 py-3.5 text-[12px] text-muted">
            <li>· Change service prices</li>
            <li>· Add and disable staff accounts</li>
            <li>· Change printer settings and defaults</li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}
