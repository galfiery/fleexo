// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require("expo/metro-config");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Zustand v5 ships an ESM build (zustand/esm/*.mjs) whose `devtools`
// middleware reads `import.meta.env.MODE`. When Metro resolves a package's
// "exports" map for the web platform, it matches the "import" condition for
// any `import ... from "zustand/middleware"` statement, which points at that
// ESM file. Metro's web output is a plain <script> (not `type="module"`), so
// the literal `import.meta` in the bundle throws:
//   "Uncaught SyntaxError: Cannot use 'import.meta' outside a module"
// Native builds don't hit this because the "react-native" export condition
// (which points at the CJS build) is checked first there.
// Fix: force zustand's CJS build (no `import.meta`) to be resolved on web too.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (
    platform === "web" &&
    (moduleName === "zustand" || moduleName.startsWith("zustand/"))
  ) {
    return context.resolveRequest(
      { ...context, isESMImport: false },
      moduleName,
      platform,
    );
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
