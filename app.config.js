const { version } = require('./package.json');

// 0.3.1 -> 301. Android won't install a lower code over a higher one.
const [major, minor, patch] = version.split('.').map((n) => parseInt(n, 10));
const versionCode = major * 10000 + minor * 100 + patch;

module.exports = ({ config }) => ({
  ...config,
  version,
  ios: { ...config.ios, buildNumber: String(versionCode) },
  android: { ...config.android, versionCode },
});
