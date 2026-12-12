import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import {
  generateUserApiKey,
  listUserApiKeys,
  revokeUserApiKey,
} from "@/lib/services/auth/api-keys";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const keys = await listUserApiKeys(supabase, user.id);
    return NextResponse.json({ success: true, keys });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let name = "ChatGPT Custom Action";
    try {
      const body = await request.json();
      if (body?.name && typeof body.name === "string") {
        name = body.name.trim() || name;
      }
    } catch {
      // Empty body is allowed, use default name
    }

    const newKey = await generateUserApiKey(supabase, user.id, name);
    return NextResponse.json({ success: true, key: newKey });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    let keyId = searchParams.get("id");

    if (!keyId) {
      try {
        const body = await request.json();
        keyId = body?.id;
      } catch {
        // Ignored
      }
    }

    if (!keyId) {
      return NextResponse.json({ error: "Key ID is required" }, { status: 400 });
    }

    await revokeUserApiKey(supabase, user.id, keyId);
    return NextResponse.json({ success: true, message: "API key revoked" });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
