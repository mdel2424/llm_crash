/* Optional local browser override for the unmodified skill smoke harness. */
if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) {
  const { chromium } = require("playwright");
  const launch = chromium.launch.bind(chromium);
  chromium.launch = (options = {}) =>
    launch({
      ...options,
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    });
}
