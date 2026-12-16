const { canTransition, getNextStatuses } = require('../src/utils/statusTransitions');

describe('status transitions', () => {
  test('allows the three legal moves', () => {
    expect(canTransition('open', 'investigating')).toBe(true);
    expect(canTransition('investigating', 'resolved')).toBe(true);
    expect(canTransition('resolved', 'open')).toBe(true);
  });

  test('rejects skips, reversals, and same-status changes', () => {
    expect(canTransition('open', 'resolved')).toBe(false);
    expect(canTransition('open', 'open')).toBe(false);
    expect(canTransition('investigating', 'open')).toBe(false);
    expect(canTransition('resolved', 'investigating')).toBe(false);
    expect(canTransition('resolved', 'resolved')).toBe(false);
    expect(canTransition('nope', 'open')).toBe(false);
  });

  test('returns only the next legal status', () => {
    expect(getNextStatuses('open')).toEqual(['investigating']);
    expect(getNextStatuses('investigating')).toEqual(['resolved']);
    expect(getNextStatuses('resolved')).toEqual(['open']);
    expect(getNextStatuses('nope')).toEqual([]);
  });
});
