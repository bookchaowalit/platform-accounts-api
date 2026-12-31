// Values that exist only for the browser tests: the stack started here is the only thing that accepts them.
import { hashPassword } from "../lib/password";

export const tlsPort = Number(process.env.E2E_PORT ?? 4173);
export const apiPort = tlsPort + 1;
// A made-up HTTPS name, as the app refuses to serve sign-in from a loopback address.
export const origin = `https://accounts.test:${tlsPort}`;

export const password = "only-for-the-browser-tests";
export const totpSecret = "A".repeat(32);
export const apiToken = "stand-in-for-the-api";
const filler = (byte: number) => Buffer.alloc(32, byte).toString("base64url");

export const webEnv = () => ({
  ACCOUNTS_WEB_PUBLIC_ORIGIN: origin,
  ACCOUNTS_WEB_PREVIEW_ORIGINS: "",
  ACCOUNTS_WEB_SESSION_KEY: filler(1),
  ACCOUNTS_WEB_FIELD_KEY: filler(2),
  ACCOUNTS_WEB_PASSWORD_HASH: hashPassword(password),
  ACCOUNTS_WEB_TOTP_SECRET: totpSecret,
  ACCOUNTS_WEB_OWNER_SUBJECTS: "",
  ACCOUNTS_WEB_OIDC_ISSUER: "",
  ACCOUNTS_WEB_OIDC_CLIENT_ID: "",
  ACCOUNTS_WEB_OIDC_CLIENT_SECRET: "",
  ACCOUNTS_WEB_LOCAL_DEMO: "",
  ACCOUNTS_API_URL: `http://127.0.0.1:${apiPort}`,
  ACCOUNTS_API_TOKEN: apiToken,
  NEXT_TELEMETRY_DISABLED: "1",
});
