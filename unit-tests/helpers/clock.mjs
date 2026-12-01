// Milliseconds since the Unix epoch; this clock never reads or replaces the system clock.
export function createTestClock(initialTime = 0) {
  let currentTime = initialTime;

  return {
    now: () => currentTime,
    advance(milliseconds) {
      currentTime += milliseconds;
      return currentTime;
    },
  };
}
