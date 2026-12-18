import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

/**
 * Resolves the personal access token a run uses. An explicit ATTRICAT_TOKEN
 * always wins. Otherwise, on a development server that exposes sample
 * accounts (ATTRICAT_SAMPLE_ACCOUNTS), the generator signs in as the sample
 * owner and creates a short-lived token with exactly `permissions`. The token
 * is cached per server under the git-ignored state directory and reused while
 * it still works and carries the same permissions.
 */
export const resolveToken = async ({ server, permissions, cachePath, log }) => {
  const explicit = `${process.env.ATTRICAT_TOKEN ?? ""}`.trim();
  if (explicit) return explicit;
  const wanted = [...permissions].sort();
  if (existsSync(cachePath)) {
    const cached = JSON.parse(await readFile(cachePath, "utf8"));
    const same = JSON.stringify(cached.permissions) === JSON.stringify(wanted);
    if (same && cached.server === server && Date.parse(cached.expires_at) > Date.now() + 3600000) {
      const probe = await fetch(`${server}/directory`, { headers: { authorization: `Bearer ${cached.secret}` } });
      if (probe.ok) return cached.secret;
    }
  }
  const samples = await fetch(`${server}/auth/sample-logins`).then((response) => (response.ok ? response.json() : null));
  const owner = samples?.accounts?.find((account) => account.role === "owner");
  if (!owner)
    throw new Error(
      "Set ATTRICAT_TOKEN to a personal access token. The server does not expose sample accounts, so the generator cannot sign in by itself.",
    );
  const login = await fetch(`${server}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ login_identifier: samples.login_identifier, email: owner.email, password: samples.password }),
  });
  if (!login.ok) throw new Error(`Sample owner sign-in failed (${login.status})`);
  const cookies = Object.fromEntries(
    login.headers.getSetCookie().map((cookie) => cookie.split(";")[0].split("=")),
  );
  if (!cookies.attricat_session || !cookies.attricat_csrf) throw new Error("Sample owner sign-in returned no session");
  const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
  const created = await fetch(`${server}/personal-access-tokens`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: `attricat_session=${cookies.attricat_session}; attricat_csrf=${cookies.attricat_csrf}`,
      "x-attricat-csrf": cookies.attricat_csrf,
    },
    body: JSON.stringify({ label: "fixture-generator", permissions: wanted, expires_at: expiresAt }),
  });
  const body = await created.json().catch(() => null);
  if (!created.ok || !body?.secret)
    throw new Error(`Creating a generator token failed (${created.status}): ${body?.error?.message ?? "no secret returned"}`);
  await mkdir(dirname(cachePath), { recursive: true });
  await writeFile(cachePath, `${JSON.stringify({ server, permissions: wanted, expires_at: expiresAt, secret: body.secret }, null, 2)}\n`, { mode: 0o600 });
  log(`signed in as sample owner ${owner.email} and created a fixture-generator token`);
  return body.secret;
};
