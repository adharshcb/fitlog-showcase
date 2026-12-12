import crypto from "crypto";
import { SupabaseClient } from "@supabase/supabase-js";

export interface UserApiKeyRecord {
  id: string;
  user_id: string;
  name: string;
  key_prefix: string;
  last_used_at: string | null;
  created_at: string;
  is_active: boolean;
}

export interface GeneratedApiKey {
  id: string;
  name: string;
  key_prefix: string;
  raw_key: string;
  created_at: string;
}

/**
 * Computes SHA-256 hash for secure storage and comparison.
 */
export function hashApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey.trim()).digest("hex");
}

/**
 * Generates a new cryptographically secure API key for a user.
 * The raw key is returned ONLY once upon creation.
 */
export async function generateUserApiKey(
  supabase: SupabaseClient,
  userId: string,
  name: string = "ChatGPT Custom Action"
): Promise<GeneratedApiKey> {
  const randomBytes = crypto.randomBytes(24).toString("hex");
  const rawKey = `fit_usr_${randomBytes}`;
  const keyPrefix = `${rawKey.slice(0, 14)}...`;
  const keyHash = hashApiKey(rawKey);

  const { data, error } = await supabase
    .from("user_api_keys")
    .insert({
      user_id: userId,
      name: name.trim() || "ChatGPT Custom Action",
      key_prefix: keyPrefix,
      key_hash: keyHash,
      is_active: true,
    })
    .select("id, name, key_prefix, created_at")
    .single();

  if (error || !data) {
    throw new Error(`Failed to create API key: ${error?.message || "Unknown error"}`);
  }

  return {
    id: data.id,
    name: data.name,
    key_prefix: data.key_prefix,
    raw_key: rawKey,
    created_at: data.created_at,
  };
}

/**
 * Validates a raw API key against hashed entries in database.
 * Updates last_used_at if valid.
 */
export async function validateApiKey(
  adminSupabase: SupabaseClient,
  rawKey: string
): Promise<string | null> {
  if (!rawKey || !rawKey.startsWith("fit_usr_")) {
    return null;
  }

  const keyHash = hashApiKey(rawKey);

  const { data, error } = await adminSupabase
    .from("user_api_keys")
    .select("id, user_id, is_active")
    .eq("key_hash", keyHash)
    .eq("is_active", true)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  // Update last_used_at asynchronously (do not block)
  adminSupabase
    .from("user_api_keys")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", data.id)
    .then();

  return data.user_id;
}

/**
 * List all API keys for a specific user (prefixes only).
 */
export async function listUserApiKeys(
  supabase: SupabaseClient,
  userId: string
): Promise<UserApiKeyRecord[]> {
  const { data, error } = await supabase
    .from("user_api_keys")
    .select("id, user_id, name, key_prefix, last_used_at, created_at, is_active")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to list API keys: ${error.message}`);
  }

  return data || [];
}

/**
 * Revokes (deletes) an API key for a user.
 */
export async function revokeUserApiKey(
  supabase: SupabaseClient,
  userId: string,
  keyId: string
): Promise<boolean> {
  const { error } = await supabase
    .from("user_api_keys")
    .delete()
    .eq("id", keyId)
    .eq("user_id", userId);

  if (error) {
    throw new Error(`Failed to revoke API key: ${error.message}`);
  }

  return true;
}
