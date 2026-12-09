"use client";

import { useActionState } from "react";
import { Loader2, LockKeyhole } from "lucide-react";
import { signIn } from "./actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState(signIn, null);

  return (
    <form action={action} className="mt-6 space-y-3">
      <div>
        <label className="label" htmlFor="email">Work email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" defaultValue="admin@printdesk.in" placeholder="you@shop.in" />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" defaultValue="printdesk123" placeholder="••••••••" />
      </div>

      {state?.error && (
        <p role="alert" className="rounded-md border border-bad/40 bg-bad-dim px-3 py-2 text-[13px] text-red-200">{state.error}</p>
      )}

      <button type="submit" disabled={pending} className="btn btn-primary h-11 w-full">
        {pending ? <><Loader2 size={15} className="animate-spin" /> Signing in…</> : "Sign in to the desk"}
      </button>

      <p className="flex items-center gap-1.5 text-[11px] text-faint">
        <LockKeyhole size={11} /> Shop-scoped session · files stay in this shop
      </p>
    </form>
  );
}
