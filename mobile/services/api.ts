import { normalizeApiError } from "@/errors/normalizeAppError";
import { SubscriptionPlan } from "@/features/subscription/dto/subscription.dto";
import { useSubscriptionStore } from "@/features/subscription/hooks/useSubscriptionStore";
import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

declare module "axios" {
  interface AxiosRequestConfig {
    _retriedAfterReconcile?: boolean;
    _skipReconcile?: boolean;
    _retriedWithNewToken?: boolean;
  }
}

const AUTH_ENDPOINTS = [
  "/auth/login",
  "/auth/register",
  "/auth/google",
  "/auth/apple",
];

// Expo CLI loads it from the .env file of the current mode: .env.local while
// developing, .env.production for EAS and other production builds.
const API_URL = process.env.EXPO_PUBLIC_API_URL;

if (!API_URL) {
  throw new Error(
    "EXPO_PUBLIC_API_URL is not set. Add it to mobile/.env.local (see .env.example).",
  );
}

export const api = axios.create({
  baseURL: API_URL,
});

interface ApiAuthHandlers {
  getToken: () => string | null;
  onUnauthorized: () => Promise<void>;
}

let authHandlers: ApiAuthHandlers | null = null;

// Registered by useAuthStore, so this module doesn't have to import it
// (useAuthStore -> auth.service -> api would be a require cycle).
export function configureApiAuth(handlers: ApiAuthHandlers) {
  authHandlers = handlers;
}

api.interceptors.request.use((config) => {
  const token = authHandlers?.getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// A Premium-gated endpoint (categories, wallets, ...) can 403 even though
// this device genuinely believes it's Premium (RevenueCat SDK), when the
// backend's own mirror of the entitlement hasn't caught up yet — e.g. a
// webhook that never fired. PurchasesSync already reconciles this in the
// background on app load, but as a safety net for the moment right after
// that hasn't happened yet, retry once here: ask the backend to reconcile
// directly against RevenueCat, and replay the original request if it turns
// out we really are Premium. Concurrent 403s share a single reconcile call;
// a failed one (network hiccup, no RevenueCat secret key configured on this
// environment, etc.) falls through to the normal 403 handling.
let reconcilePromise: Promise<boolean> | null = null;

function reconcileSubscription(): Promise<boolean> {
  reconcilePromise ??= api
    .post("/subscriptions/reconcile", null, { _skipReconcile: true })
    .then(({ data }) => {
      const isPremium = data.plan === SubscriptionPlan.PREMIUM;
      useSubscriptionStore.getState().setBackendPremium(isPremium);
      return isPremium;
    })
    .catch(() => false)
    .finally(() => {
      reconcilePromise = null;
    });

  return reconcilePromise;
}

function shouldReconcile(
  error: AxiosError,
  config?: InternalAxiosRequestConfig,
) {
  return (
    error.response?.status === 403 &&
    !!config &&
    !config._retriedAfterReconcile &&
    !config._skipReconcile &&
    useSubscriptionStore.getState().isPremium
  );
}

function isAuthEndpoint(config?: InternalAxiosRequestConfig) {
  return AUTH_ENDPOINTS.some((path) => config?.url?.startsWith(path));
}

/**
 * A 401 for a token the session has replaced since the request was sent:
 * a password change revokes the old token, so requests still in flight with
 * it fail. Such a request is replayed once with the current token instead of
 * logging the user out.
 */
function sentWithReplacedToken(
  error: AxiosError,
  config?: InternalAxiosRequestConfig,
) {
  const token = authHandlers?.getToken();
  return (
    error.response?.status === 401 &&
    !!config &&
    !!token &&
    !config._retriedWithNewToken &&
    config.headers.Authorization !== `Bearer ${token}`
  );
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config;

    if (shouldReconcile(error, config)) {
      config!._retriedAfterReconcile = true;
      if (await reconcileSubscription()) {
        return api(config!);
      }
    }

    if (sentWithReplacedToken(error, config)) {
      config!._retriedWithNewToken = true;
      return api(config!);
    }

    const appError = normalizeApiError(error);

    if (appError.code === "UNAUTHORIZED" && !isAuthEndpoint(config)) {
      await authHandlers?.onUnauthorized();
    }

    return Promise.reject(appError);
  },
);
