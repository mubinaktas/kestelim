import { FakeClock } from '../auth/testing/in-memory-repositories';
import { APP_TEXTS_TR } from '../common/messages.tr';
import { AppConfigService } from './app-config.service';
import { InMemoryAppConfigRepository } from './testing/in-memory-app-config.repository';

describe('AppConfigService', () => {
  let repo: InMemoryAppConfigRepository;
  let service: AppConfigService;

  beforeEach(() => {
    repo = new InMemoryAppConfigRepository();
    service = new AppConfigService(repo, new FakeClock(new Date('2026-12-07T09:00:00Z')));
  });

  it('returns safe defaults when nothing is configured', async () => {
    await expect(service.get()).resolves.toEqual({
      versions: { android: { min: null, latest: null }, ios: { min: null, latest: null } },
      maintenance: { enabled: false, message: null },
      features: {},
      client: null,
      serverTime: '2026-12-07T09:00:00.000Z',
    });
  });

  it('tells an outdated client to update, per platform', async () => {
    repo.config = [
      { key: 'min_version_android', value: '0.3.0' },
      { key: 'latest_version_android', value: '0.5.0' },
      { key: 'min_version_ios', value: '0.1.0' },
    ];
    const old = await service.get({ platform: 'ANDROID', version: '0.2.9' });
    expect(old.client).toMatchObject({ updateRequired: true, updateAvailable: true });
    const mid = await service.get({ platform: 'ANDROID', version: '0.4.0' });
    expect(mid.client).toMatchObject({ updateRequired: false, updateAvailable: true });
    const ios = await service.get({ platform: 'IOS', version: '0.2.9' });
    expect(ios.client).toMatchObject({ updateRequired: false, updateAvailable: false });
  });

  it('ignores malformed values instead of failing every client', async () => {
    repo.config = [
      { key: 'min_version_android', value: 'yeni' },
      { key: 'maintenance', value: { enabled: 'evet' } },
    ];
    const view = await service.get({ platform: 'ANDROID', version: '0.1.0' });
    expect(view.versions.android.min).toBeNull();
    expect(view.maintenance.enabled).toBe(false);
    expect(view.client?.updateRequired).toBe(false);
  });

  it('shows maintenance with the configured message, or a default Turkish text', async () => {
    repo.config = [{ key: 'maintenance', value: { enabled: true, message: 'Saat 02:00’ye kadar bakım.' } }];
    expect((await service.get()).maintenance).toEqual({ enabled: true, message: 'Saat 02:00’ye kadar bakım.' });
    repo.config = [{ key: 'maintenance', value: { enabled: true } }];
    expect((await service.get()).maintenance).toEqual({ enabled: true, message: APP_TEXTS_TR.maintenanceDefault });
  });

  it('exposes feature flags as a key → enabled map', async () => {
    repo.flags = [
      { key: 'library_booking', enabled: false },
      { key: 'complaints', enabled: true },
    ];
    expect((await service.get()).features).toEqual({ library_booking: false, complaints: true });
  });
});
