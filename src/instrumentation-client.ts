if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  void import('@sentry/nextjs').then(({ init }) => {
    init({ dsn: process.env.NEXT_PUBLIC_SENTRY_DSN, maxBreadcrumbs: 0 });
  });
}
