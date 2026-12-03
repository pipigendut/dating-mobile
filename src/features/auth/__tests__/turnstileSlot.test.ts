import { TURNSTILE_FAILED, TurnstileSlot } from '../turnstile/turnstileSlot';

describe('TurnstileSlot', () => {
  const setup = () => {
    const slot = new TurnstileSlot('site-key');
    const reset = jest.fn();
    slot.attach(reset);
    return { slot, reset };
  };

  it('hands a solved token to one request, and starts the next check', async () => {
    const { slot, reset } = setup();
    slot.solved('t1');
    await expect(slot.token()).resolves.toBe('t1');
    expect(reset).toHaveBeenCalledTimes(1);

    // The next request waits for the next check.
    const next = slot.token();
    slot.solved('t2');
    await expect(next).resolves.toBe('t2');
    expect(reset).toHaveBeenCalledTimes(2);
  });

  it('drops a token that ran out', async () => {
    const { slot } = setup();
    slot.solved('old');
    slot.expired();
    const pending = slot.token();
    slot.solved('new');
    await expect(pending).resolves.toBe('new');
  });

  it('tells a waiting request when the check failed', async () => {
    const { slot } = setup();
    const pending = slot.token();
    slot.failed();
    await expect(pending).rejects.toThrow(TURNSTILE_FAILED);
  });

  it('gives up after a while', async () => {
    jest.useFakeTimers();
    try {
      const { slot } = setup();
      const pending = slot.token();
      jest.advanceTimersByTime(120_000);
      await expect(pending).rejects.toThrow('did not finish');
      // A late token is kept for the next request.
      slot.solved('late');
      await expect(slot.token()).resolves.toBe('late');
    } finally {
      jest.useRealTimers();
    }
  });

  it('asks for nothing without a site key', async () => {
    await expect(new TurnstileSlot('').token()).resolves.toBeUndefined();
  });
});
