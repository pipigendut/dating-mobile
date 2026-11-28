import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { useCountdown } from '../useCountdown';

/** Renders the hook and returns a getter for its latest value. */
function mount(until: string | null) {
  let current = -1;
  function Harness() {
    current = useCountdown(until);
    return null;
  }
  act(() => {
    TestRenderer.create(<Harness />);
  });
  return () => current;
}

describe('useCountdown', () => {
  beforeEach(() => jest.useFakeTimers({ now: new Date('2026-01-01T00:00:00Z') }));
  afterEach(() => jest.useRealTimers());

  it('counts down to zero and stays there', () => {
    const seconds = mount('2026-01-01T00:00:03Z');
    expect(seconds()).toBe(3);
    act(() => jest.advanceTimersByTime(2000));
    expect(seconds()).toBe(1);
    act(() => jest.advanceTimersByTime(5000));
    expect(seconds()).toBe(0);
  });

  it('is zero without a time', () => {
    expect(mount(null)()).toBe(0);
  });
});
