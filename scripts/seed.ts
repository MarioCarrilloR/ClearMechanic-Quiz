/**
 * Seed script — creates the Master user (Super Admin).
 *
 * The master user is the ONLY account that authenticates with
 * email + password. Everyone else signs in with Google OAuth.
 *
 * Usage:  npm run seed
 *
 * Reads MASTER_USER_EMAIL / MASTER_USER_PASSWORD and the Supabase
 * service-role key from the environment (.env.local).
 */
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import ws from "ws";

// Node < 22 has no global WebSocket; supabase-js's realtime bundle needs one.
if (!(globalThis as { WebSocket?: unknown }).WebSocket) {
  (globalThis as { WebSocket?: unknown }).WebSocket = ws;
}

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.MASTER_USER_EMAIL;
const password = process.env.MASTER_USER_PASSWORD;

if (!url || !serviceKey || !email || !password) {
  console.error(
    "Missing env vars. Need NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, MASTER_USER_EMAIL, MASTER_USER_PASSWORD."
  );
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function findUserByEmail(targetEmail: string) {
  // Paginate through auth users to find an existing account.
  let page = 1;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const found = data.users.find((u) => u.email?.toLowerCase() === targetEmail.toLowerCase());
    if (found) return found;
    if (data.users.length < 200) return null;
    page += 1;
  }
}

async function main() {
  console.log(`Seeding master user: ${email}`);

  let userId: string;
  const existing = await findUserByEmail(email!);

  if (existing) {
    console.log("Auth user already exists — updating password & confirming email.");
    const { error } = await admin.auth.admin.updateUserById(existing.id, {
      password,
      email_confirm: true,
    });
    if (error) throw error;
    userId = existing.id;
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error) throw error;
    userId = data.user.id;
    console.log("Auth user created.");
  }

  // Upsert the application profile with role = master.
  const { error: upsertError } = await admin.from("users").upsert(
    {
      id: userId,
      email: email!,
      first_name: "Master",
      last_name: "Admin",
      role: "master",
      revoked: false,
    },
    { onConflict: "id" }
  );
  if (upsertError) throw upsertError;

  console.log("✅ Master user ready. Role = master.");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
