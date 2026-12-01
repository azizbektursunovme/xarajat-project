// Preload for running the Linux-pathed Xarajat tests and scripts on Windows/macOS without editing them:
//   node -r tools/win-shim.js telegram/tests/tg.js
// Maps /opt/npm-tools/node_modules/playwright -> a local Playwright and /usr/bin/google-chrome -> a local Chrome.
// Setup once: cd tools && npm i playwright   (or set PLAYWRIGHT_DIR to an existing install)
// Chrome path: set CHROME_PATH if it is not the default Windows location.
const Module = require('module');
const path = require('path');
const fs = require('fs');

const PW = process.env.PLAYWRIGHT_DIR
  || [path.join(__dirname, 'node_modules', 'playwright')].find(p => fs.existsSync(p))
  || require.resolve('playwright');
const CHROME = process.env.CHROME_PATH
  || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe');

const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  if (request === '/opt/npm-tools/node_modules/playwright') request = PW;
  return origResolve.call(this, request, ...rest);
};

const pw = require(PW);
const origLaunch = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = (opts = {}) => {
  if (opts.executablePath === '/usr/bin/google-chrome') opts = { ...opts, executablePath: CHROME };
  return origLaunch(opts);
};
