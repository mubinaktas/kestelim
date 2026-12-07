import { tr } from '@/messages/tr';

/**
 * Staff login skeleton. Authentication (email + strong password + mandatory TOTP 2FA,
 * CLAUDE.md §8.2) is implemented in Faz 1 — until then the form is disabled.
 */
export default function LoginPage() {
  const t = tr.login;
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-6">
      <header>
        <p className="text-sm font-semibold tracking-wide text-forest">{tr.appName}</p>
        <h1 className="mt-1 text-3xl font-semibold">{t.title}</h1>
      </header>

      <form className="flex flex-col gap-4" aria-describedby="login-status">
        <fieldset disabled className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">{t.email}</span>
            <input type="email" name="email" autoComplete="username" className="rounded-lg border border-gray-300 px-3 py-3" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">{t.password}</span>
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              className="rounded-lg border border-gray-300 px-3 py-3"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">{t.totp}</span>
            <input
              inputMode="numeric"
              name="totp"
              autoComplete="one-time-code"
              pattern="\d{6}"
              className="rounded-lg border border-gray-300 px-3 py-3"
            />
          </label>
          <button type="submit" className="rounded-lg bg-forest px-4 py-3 font-semibold text-white disabled:opacity-60">
            {t.submit}
          </button>
        </fieldset>
      </form>

      <p id="login-status" role="status" className="rounded-lg bg-forest-light/50 p-3 text-sm">
        {t.notReady}
      </p>
      <p className="text-xs text-gray-600">{tr.independentNotice}</p>
    </main>
  );
}
