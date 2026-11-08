const fs = require('fs');
const path = require('path');

// google-services.json (from the shared Firebase project nudge-e8f56, with the com.jaykiran.leaf and
// com.jaykiran.leaf.dev Android apps) is picked up automatically once it is dropped in the project root.
// Native Google sign-in itself only needs EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID + the SHA-1s in the console.
const GOOGLE_SERVICES = path.join(__dirname, 'google-services.json');

// APP_VARIANT=dev builds a side-by-side "(Dev)" app that loads JS live from Metro,
// so it never conflicts with the EAS-signed release install on the same phone.
module.exports = ({ config }) => {
  const android = { ...config.android };
  if (fs.existsSync(GOOGLE_SERVICES)) android.googleServicesFile = './google-services.json';
  if (process.env.APP_VARIANT !== 'dev') return { ...config, android };
  const id = `${config.android.package}.dev`;
  return {
    ...config,
    name: `${config.name} (Dev)`,
    android: { ...android, package: id },
    ios: { ...config.ios, bundleIdentifier: id },
  };
};
