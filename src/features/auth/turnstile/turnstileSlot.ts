/**
 * Cloudflare Turnstile tokens for the requests the server guards against
 * scripts: looking up an email, signing in with a password and emailing a code. The widget
 * (TurnstileWidget) solves a check in the background and leaves its token
 * here; a request takes it, which starts the next check. Each token works once.
 */

/** Empty: Turnstile is not set up and requests go without a token. */
export const TURNSTILE_SITE_KEY = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY ?? '';

/** How long a request waits for a check, which may ask the user to tap. */
const WAIT_MS = 120_000;

export const TURNSTILE_FAILED = 'The security check could not load. Check your connection and try again.';
const TURNSTILE_TIMEOUT = 'The security check did not finish. Try again.';

interface Waiter {
  resolve: (token: string) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

export class TurnstileSlot {
  private ready: string | null = null;
  private waiting: Waiter[] = [];
  private resetWidget: (() => void) | null = null;

  constructor(private readonly siteKey: string = TURNSTILE_SITE_KEY) {}

  /** The widget on screen; reset starts a new check. */
  attach(reset: () => void) {
    this.resetWidget = reset;
  }

  detach() {
    this.resetWidget = null;
    this.ready = null;
    this.failAll(TURNSTILE_FAILED);
  }

  /** The widget solved a check. */
  solved(token: string) {
    const waiter = this.waiting.shift();
    if (!waiter) {
      this.ready = token;
      return;
    }
    clearTimeout(waiter.timer);
    waiter.resolve(token);
    this.resetWidget?.();
  }

  /** The token waiting here ran out (after 5 minutes); the widget solves a new one. */
  expired() {
    this.ready = null;
  }

  /** The widget could not solve a check; it keeps retrying on its own. */
  failed() {
    this.failAll(TURNSTILE_FAILED);
  }

  /**
   * A token for one request, or undefined when Turnstile is not set up.
   * Rejects with a message for the user when no check is solved in time.
   */
  token(): Promise<string | undefined> {
    if (!this.siteKey) return Promise.resolve(undefined);
    if (this.ready) {
      const token = this.ready;
      this.ready = null;
      this.resetWidget?.();
      return Promise.resolve(token);
    }
    return new Promise<string>((resolve, reject) => {
      const waiter: Waiter = {
        resolve,
        reject,
        timer: setTimeout(() => {
          this.waiting = this.waiting.filter((w) => w !== waiter);
          reject(new Error(TURNSTILE_TIMEOUT));
        }, WAIT_MS),
      };
      this.waiting.push(waiter);
    });
  }

  private failAll(message: string) {
    const waiting = this.waiting;
    this.waiting = [];
    for (const w of waiting) {
      clearTimeout(w.timer);
      w.reject(new Error(message));
    }
  }
}
