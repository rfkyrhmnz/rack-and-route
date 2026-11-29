// libGD installs its own unhandledRejection handler that rethrows and hides the real error.
// Prepend ours so the true reason is printed first.
process.prependListener("unhandledRejection", (e) => {
  const msg = e && (e.stack || e.message) ? e.stack || e.message : String(e);
  console.error("UNHANDLED REJECTION:", String(msg).slice(0, 1500));
  process.exit(1);
});
process.prependListener("uncaughtException", (e) => {
  const msg = e && (e.stack || e.message) ? e.stack || e.message : String(e);
  console.error("UNCAUGHT:", String(msg).slice(0, 1500));
  process.exit(1);
});
