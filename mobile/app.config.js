const { existsSync } = require("fs");
const { join } = require("path");

// Firebase config files aren't in the repo: locally they sit next to this file,
// on EAS they come from file environment variables with these names.
function googleFile(variable, name) {
  if (process.env[variable]) return process.env[variable];
  return existsSync(join(__dirname, name)) ? `./${name}` : undefined;
}

module.exports = ({ config }) => ({
  ...config,
  ios: {
    ...config.ios,
    googleServicesFile: googleFile(
      "GOOGLE_SERVICE_INFO_PLIST",
      "GoogleService-Info.plist",
    ),
  },
  android: {
    ...config.android,
    googleServicesFile: googleFile(
      "GOOGLE_SERVICES_JSON",
      "google-services.json",
    ),
  },
});
