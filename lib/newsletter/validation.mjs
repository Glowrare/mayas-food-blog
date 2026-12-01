import { z } from 'zod';

const signupSchema = z.strictObject({
  email: z
    .string()
    .max(512)
    .trim()
    .toLowerCase()
    .pipe(z.email().max(254))
    .refine((email) => {
      const [local, domain] = email.split('@');
      return (
        domain !== undefined &&
        local.length <= 64 &&
        domain
          .split('.')
          .every((label) => label.length <= 63 && !label.endsWith('-'))
      );
    }),
  consent: z.literal(true),
});

export function validateSignup(payload) {
  const result = signupSchema.safeParse(payload);
  return result.success ? { email: result.data.email } : null;
}
