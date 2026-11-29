export default function NewsletterForm() {
  return (
    <section
      aria-labelledby="newsletter-heading"
      className="grid min-w-0 gap-6 border-b border-brand-muted pb-8 text-left md:grid-cols-2 md:gap-10 lg:gap-16"
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-lavender">
          A note from Maya
        </p>
        <h2 id="newsletter-heading" className="mt-3 max-w-lg font-editorial text-3xl leading-tight sm:text-4xl">
          Good food. Good company. Straight to your inbox.
        </h2>
        <p className="mt-4 max-w-lg text-base leading-relaxed text-lavender">
          Seasonal recipes, weeknight favourites and a little kitchen inspiration,
          delivered to your inbox.
        </p>
      </div>
      {/* No form element until signup is available: Enter cannot submit data. */}
      <div className="min-w-0 self-center" aria-describedby="newsletter-availability">
        <label htmlFor="newsletter-email" className="mb-2 block text-sm font-medium">
          Email address
        </label>
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row">
          <input
            id="newsletter-email"
            name="email"
            type="email"
            autoComplete="email"
            aria-describedby="newsletter-availability"
            className="min-h-12 w-full min-w-0 rounded-md border border-oat bg-canvas px-4 py-3 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-canvas"
          />
          <button
            type="button"
            disabled
            aria-describedby="newsletter-availability"
            className="min-h-12 shrink-0 rounded-md bg-lavender px-5 py-3 text-base font-medium text-brand disabled:cursor-not-allowed"
          >
            Subscribe
          </button>
        </div>
        <label htmlFor="newsletter-consent" className="mt-3 flex min-h-11 cursor-pointer items-start gap-3 py-2 text-sm leading-relaxed text-lavender">
          <input
            id="newsletter-consent"
            name="consent"
            type="checkbox"
            className="mt-1 size-4 shrink-0 accent-lavender focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-canvas"
          />
          <span>I agree to receive recipes and kitchen notes by email from Maya.</span>
        </label>
        <p id="newsletter-availability" className="mt-2 text-sm leading-relaxed text-lavender">
          Newsletter signup is not yet available.
        </p>
        <p id="newsletter-status" aria-live="polite" aria-atomic="true" className="text-sm leading-relaxed text-lavender" />
        <p id="newsletter-error" aria-live="assertive" aria-atomic="true" className="text-sm leading-relaxed text-lavender" />
      </div>
    </section>
  );
}
