import { BrandMark, HillsBackdrop } from '@/components/BrandMark';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { TextField } from '@/components/ui/TextField';
import { tr } from '@/messages/tr';

/**
 * Staff login. Authentication (email + strong password + mandatory TOTP 2FA, CLAUDE.md §8.2)
 * is implemented in Faz 1 — until then the form is shown but disabled, with an honest notice.
 */
export default function LoginPage() {
  const t = tr.login;
  const b = tr.brandPanel;

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative isolate flex flex-col overflow-hidden bg-linear-to-br from-hero-top to-hero-bottom px-6 py-6 text-on-hero sm:px-10 lg:min-h-screen lg:px-12 lg:py-12">
        <HillsBackdrop className="absolute inset-x-0 bottom-0 -z-10 h-40 w-full text-on-hero lg:h-72" />

        <div className="flex items-center gap-3">
          <BrandMark className="size-11" />
          <div className="leading-tight">
            <p className="text-lg font-bold tracking-wide">{tr.brandName}</p>
            <p className="text-sm text-on-hero/85">{tr.brandSubtitle}</p>
          </div>
        </div>

        <div className="mt-10 hidden max-w-lg lg:mt-auto lg:block">
          <h2 className="text-4xl leading-tight font-semibold text-balance">{b.headline}</h2>
          <p className="mt-4 text-lg text-on-hero/85">{b.lead}</p>

          <ul aria-label={b.featuresLabel} className="mt-10 grid gap-5 xl:grid-cols-2">
            {b.features.map((f) => (
              <li key={f.title} className="flex gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-sm bg-on-hero/15">
                  <Icon name={f.icon} className="size-5" />
                </span>
                <span className="flex flex-col">
                  <span className="font-semibold">{f.title}</span>
                  <span className="text-sm text-on-hero/85">{f.text}</span>
                </span>
              </li>
            ))}
          </ul>

          <p className="mt-10 flex items-center gap-2 text-sm text-on-hero/85">
            <Icon name="shield" className="size-5 shrink-0" />
            {b.security}
          </p>
        </div>
      </aside>

      <main className="flex items-center justify-center px-4 py-10 sm:px-6 lg:py-12">
        <div className="w-full max-w-md">
          <header>
            <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
            <p className="mt-2 text-base text-on-surface-variant">{t.subtitle}</p>
          </header>

          <div className="mt-6">
            <Banner id="login-status" tone="info" title={t.notReadyTitle}>
              {t.notReady}
            </Banner>
          </div>

          <form className="mt-6 rounded-lg border border-outline-variant bg-surface-lowest p-6 shadow-sm sm:p-8" aria-describedby="login-status">
            <fieldset disabled className="flex flex-col gap-5">
              <TextField
                id="email"
                label={t.email}
                type="email"
                name="email"
                autoComplete="username"
                placeholder={t.emailPlaceholder}
                required
              />
              <TextField
                id="password"
                label={t.password}
                type="password"
                name="password"
                autoComplete="current-password"
                required
              />
              <TextField
                id="totp"
                label={t.totp}
                hint={t.totpHint}
                name="totp"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                className="tracking-[0.4em]"
                required
              />
              <Button type="submit" fullWidth className="mt-1">
                <Icon name="lock" className="size-5" />
                {t.submit}
              </Button>
            </fieldset>
          </form>

          <p className="mt-6 text-sm text-on-surface-variant">{t.help}</p>
          <p className="mt-4 border-t border-outline-variant pt-4 text-xs leading-relaxed text-on-surface-variant">
            {tr.independentNotice}
          </p>
        </div>
      </main>
    </div>
  );
}
