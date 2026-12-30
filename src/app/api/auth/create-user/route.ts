import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Service role key belum dikonfigurasi." }, { status: 500 });
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const email: string = String(body.email || "").trim().toLowerCase();
  const password: string = String(body.password || "12341234");
  const full_name: string = String(body.full_name || "").trim();
  const role: string = body.role;
  const username: string | null = body.username ? String(body.username).trim() : null;
  const siteIds: string[] = Array.isArray(body.siteIds) ? body.siteIds : [];

  if (!email || !full_name || !["admin", "spv", "user"].includes(role)) {
    return NextResponse.json({ error: "Data akun tidak lengkap." }, { status: 400 });
  }
  if (role === "user" && siteIds.length !== 1) {
    return NextResponse.json({ error: "User wajib memilih tepat 1 site." }, { status: 400 });
  }
  if (role === "spv" && siteIds.length < 1) {
    return NextResponse.json({ error: "SPV wajib memilih minimal 1 site." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: created, error: authError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name },
  });
  if (authError) return NextResponse.json({ error: authError.message }, { status: 400 });

  const newId = created.user.id;
  const { error: profileError } = await admin.from("profiles").insert({
    id: newId,
    username,
    email,
    full_name,
    role,
  });
  if (profileError) {
    await admin.auth.admin.deleteUser(newId);
    return NextResponse.json({ error: profileError.message }, { status: 400 });
  }
  if (role !== "admin" && siteIds.length) {
    const { error: mapError } = await admin.from("user_sites").insert(
      siteIds.map((site_id) => ({ user_id: newId, site_id }))
    );
    if (mapError) return NextResponse.json({ error: mapError.message }, { status: 400 });
  }
  return NextResponse.json({ id: newId });
}
