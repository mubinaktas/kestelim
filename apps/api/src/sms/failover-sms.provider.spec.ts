import { FailoverSmsProvider } from './failover-sms.provider';
import { SmsMessage, SmsProvider, SmsUnavailableError } from './sms-provider';

class StubProvider extends SmsProvider {
  readonly sent: SmsMessage[] = [];
  constructor(
    readonly name: string,
    private readonly ok: boolean,
  ) {
    super();
  }
  send(m: SmsMessage): Promise<void> {
    if (!this.ok) return Promise.reject(new Error(`${this.name} down`));
    this.sent.push(m);
    return Promise.resolve();
  }
}

const MSG: SmsMessage = { to: '+905321234567', body: 'hello' };

describe('FailoverSmsProvider', () => {
  it('uses the primary provider when it works', async () => {
    const a = new StubProvider('a', true);
    const b = new StubProvider('b', true);
    await new FailoverSmsProvider([a, b]).send(MSG);
    expect(a.sent).toHaveLength(1);
    expect(b.sent).toHaveLength(0);
  });

  it('falls back to the secondary provider when the primary fails', async () => {
    const a = new StubProvider('a', false);
    const b = new StubProvider('b', true);
    await new FailoverSmsProvider([a, b]).send(MSG);
    expect(b.sent).toEqual([MSG]);
  });

  it('throws SmsUnavailableError when every provider fails', async () => {
    const p = new FailoverSmsProvider([new StubProvider('a', false), new StubProvider('b', false)]);
    await expect(p.send(MSG)).rejects.toBeInstanceOf(SmsUnavailableError);
  });
});
