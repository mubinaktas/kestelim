/** Injectable time source so time-dependent rules (OTP expiry, rate windows) are testable. */
export abstract class Clock {
  abstract now(): Date;
}

export class SystemClock extends Clock {
  now(): Date {
    return new Date();
  }
}
