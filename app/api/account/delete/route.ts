import { NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";

export async function POST() {
  const supabase = createClient();
  if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const service = createServiceClient();
  if (!service) return NextResponse.json({ ok: false }, { status: 503 });

  // remove couple data owned by this user, then delete the auth user
  const { error: rpcErr } = await service.rpc("delete_couple_data", { p_user_id: user.id });
  if (rpcErr) return NextResponse.json({ ok: false, error: rpcErr.message }, { status: 500 });

  const { error } = await service.auth.admin.deleteUser(user.id);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
