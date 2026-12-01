"use client";

import { useActionState } from "react";
import { login, signup } from "./actions";
import { FormMessage, SubmitButton } from "@/components/forms";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <label className="block"><span className="field-label">Email</span>
        <input name="email" type="email" required autoComplete="email" className="input" />
      </label>
      <label className="block"><span className="field-label">Password</span>
        <input name="password" type="password" required autoComplete="current-password" className="input" />
      </label>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-navy w-full" pendingText="Signing in…">Sign in</SubmitButton>
    </form>
  );
}

export function SignupForm({ next }: { next?: string }) {
  const [state, action] = useActionState(signup, undefined);
  return (
    <form action={action} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <label className="block"><span className="field-label">Your full name</span>
        <input name="name" required autoComplete="name" className="input" />
      </label>
      <label className="block"><span className="field-label">Email</span>
        <input name="email" type="email" required autoComplete="email" className="input" />
      </label>
      <label className="block"><span className="field-label">Password</span>
        <input name="password" type="password" required minLength={10} autoComplete="new-password" className="input" />
        <span className="field-hint block">At least 10 characters.</span>
      </label>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-navy w-full" pendingText="Creating your account…">Create account</SubmitButton>
    </form>
  );
}
