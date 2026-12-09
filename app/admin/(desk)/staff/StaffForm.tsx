"use client";

import { useActionState } from "react";
import { UserPlus } from "lucide-react";
import { addStaff } from "@/app/admin/actions";

export default function StaffForm() {
  const [state, action, pending] = useActionState(addStaff, null);

  return (
    <form action={action} className="grid gap-2.5 px-4 py-3.5 sm:grid-cols-2">
      <div>
        <label className="label" htmlFor="staff-name">Name</label>
        <input id="staff-name" name="name" className="input h-9" placeholder="Pooja Verma" required minLength={2} />
      </div>
      <div>
        <label className="label" htmlFor="staff-email">Work email</label>
        <input id="staff-email" name="email" type="email" className="input h-9" placeholder="name@shop.in" required />
      </div>
      <div>
        <label className="label" htmlFor="staff-password">Temporary password</label>
        <input id="staff-password" name="password" type="text" className="input h-9" placeholder="8+ characters" minLength={8} required />
      </div>
      <div>
        <label className="label" htmlFor="staff-role">Role</label>
        <div className="flex gap-2">
          <select id="staff-role" name="role" className="select h-9 flex-1">
            <option value="staff">Staff · queue and payments</option>
            <option value="owner">Owner · full access</option>
          </select>
          <button type="submit" disabled={pending} className="btn btn-sm h-9">
            <UserPlus size={13} /> {pending ? "Adding…" : "Add"}
          </button>
        </div>
      </div>
      {state?.error && (
        <p role="alert" className="sm:col-span-2 rounded-md border border-bad/40 bg-bad-dim px-3 py-2 text-[12px] text-red-200">
          {state.error}
        </p>
      )}
      {state && !state.error && (
        <p className="sm:col-span-2 text-[12px] text-accent">Staff member added. Share the temporary password with them.</p>
      )}
    </form>
  );
}
