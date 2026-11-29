// Synthetic inputs only; these fixtures do not define validation or normalization rules.
export const validEmails = ['reader@example.com', 'weeknight@example.org'];
export const mixedCaseEmails = ['Reader@EXAMPLE.COM', 'Weeknight@Example.ORG'];
export const whitespaceEmails = [' reader@example.com ', '\tweeknight@example.org\n'];
export const plusEmails = ['reader+weekly@example.com', 'weeknight+recipes@example.org'];
export const emptyEmails = ['', ' ', '\t\n'];
export const malformedEmails = ['reader.example.com', '@example.com', 'reader@', 'reader@@example.com'];
export const nonStringEmails = [null, undefined, 42, false, [], {}];
export const invalidConsents = [null, undefined, 'true', 'false', 1, 0, [], {}];

// Object spread preserves deliberately supplied undefined, false, and non-string values.
export function makeNewsletterPayload(overrides = {}) {
  return { email: 'reader@example.com', consent: true, ...overrides };
}

export const missingEmailPayload = { consent: true };
export const missingConsentPayload = { email: 'reader@example.com' };
export const falseConsentPayload = makeNewsletterPayload({ consent: false });

// Use distinct starting indices for separate batches that need non-overlapping addresses.
export function makeUniqueEmails(count, startIndex = 0) {
  return Array.from({ length: count }, (_, index) => `reader-${startIndex + index}@example.com`);
}

// The caller chooses a length; no future production limit is assumed here.
export function makeOversizedInput(length = 100_000) {
  return 'x'.repeat(length);
}
