import { expect, test } from "@playwright/test";
import { issueAdminSession, readAdminSession } from "../src/lib/admin-session";

test("la sesión del panel solo es válida durante el plazo firmado", () => {
  const oldSecret = process.env.ADMIN_SESSION_SECRET;
  process.env.ADMIN_SESSION_SECRET = "a0".repeat(32);
  try {
    const userId = "a1747475-bc1f-402c-8e8d-0d900ac81c00";
    const now = 1_800_000_000_000;
    const { value, expiresAt } = issueAdminSession(userId, now);

    expect(expiresAt - now).toBe(15 * 60_000);
    expect(readAdminSession(value, expiresAt - 1)).toEqual({ userId, expiresAt });
    expect(readAdminSession(value, expiresAt)).toBeNull();
    expect(readAdminSession(undefined, now)).toBeNull();
    expect(readAdminSession(value.replace(String(expiresAt), String(expiresAt + 60_000)), now)).toBeNull();
    expect(readAdminSession(value.replace(userId[0], "b"), now)).toBeNull();
  } finally {
    if (oldSecret === undefined) delete process.env.ADMIN_SESSION_SECRET;
    else process.env.ADMIN_SESSION_SECRET = oldSecret;
  }
});

test("una visita anónima no puede renovar el acceso administrativo", async ({ request }) => {
  const response = await request.post("/admin/actividad", { headers: { "X-Admin-Activity": "1" } });
  expect(response.status()).toBe(401);
  expect(response.headers()["cache-control"]).toContain("no-store");
  expect(response.headers()["set-cookie"]).toBeUndefined();
});
