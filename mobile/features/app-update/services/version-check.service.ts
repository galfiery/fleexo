import Constants from "expo-constants";

/**
 * Matches the Play Store's embedded data blob (e.g. [[["1.4.0"]]]) that
 * carries the current listing version, and a legacy "Current Version"
 * label as a fallback for older markup. Both are unofficial and can break
 * if Google changes the page — callers must treat a null result as
 * "couldn't determine, don't prompt" rather than an error.
 */
const PLAY_STORE_VERSION_PATTERNS = [
  /\[\[\["([\d.-]+?)"\]\]/,
  /Current Version.+?>([\d.-]+)<\/span>/,
];

async function fetchAndroidStoreVersion(): Promise<string | null> {
  const packageName = Constants.expoConfig?.android?.package;
  if (!packageName) return null;

  const url = `https://play.google.com/store/apps/details?id=${packageName}&hl=en&gl=US`;
  const response = await fetch(url, {
    headers: { "sec-fetch-site": "same-origin" },
  });
  const html = await response.text();

  for (const pattern of PLAY_STORE_VERSION_PATTERNS) {
    const match = html.match(pattern);
    if (match?.[1]) return match[1].trim();
  }
  return null;
}

async function fetchIosStoreVersion(): Promise<string | null> {
  const bundleId = Constants.expoConfig?.ios?.bundleIdentifier;
  if (!bundleId) return null;

  // The date query param busts CDN caching of the lookup response.
  const url = `https://itunes.apple.com/lookup?bundleId=${bundleId}&date=${Date.now()}`;
  const response = await fetch(url);
  const json = await response.json();
  return json?.results?.[0]?.version ?? null;
}

export async function fetchStoreVersion(
  platform: "android" | "ios",
): Promise<string | null> {
  return platform === "ios"
    ? fetchIosStoreVersion()
    : fetchAndroidStoreVersion();
}

export function isNewerVersion(remote: string, local: string): boolean {
  const toParts = (v: string) => v.split(".").map((n) => parseInt(n, 10) || 0);
  const remoteParts = toParts(remote);
  const localParts = toParts(local);
  const length = Math.max(remoteParts.length, localParts.length);

  for (let i = 0; i < length; i++) {
    const r = remoteParts[i] ?? 0;
    const l = localParts[i] ?? 0;
    if (r !== l) return r > l;
  }
  return false;
}
