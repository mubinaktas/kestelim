/**
 * Imported first by one-off scripts: they boot the AppModule but must not start the recurring
 * job scheduler (K-054). Must run before AppModule is imported (env is read at import).
 */
process.env.JOBS_ENABLED = 'false';
