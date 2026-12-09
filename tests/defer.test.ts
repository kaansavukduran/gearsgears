import { describe, expect, it, vi } from "vitest";
import { whenNearAndIdle } from "../src/three/defer";

describe("whenNearAndIdle", () => {
  it("runs once when no IntersectionObserver exists", () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    whenNearAndIdle({} as Element, fn);
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(250);
    expect(fn).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1000);
    expect(fn).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
  it("cancel stops the pending start", () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const cancel = whenNearAndIdle({} as Element, fn);
    cancel();
    vi.advanceTimersByTime(1000);
    expect(fn).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});
