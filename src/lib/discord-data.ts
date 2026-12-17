import "server-only";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Channel, DiscordRole, Sticker } from "@/lib/domain/discord";

/**
 * channel / roles / sticker 三张同步表的读取。
 * 用 React cache：同一次渲染里多个组件要用时只查一次。
 * Discord ID 一律保持字符串（snowflake 超过 JS 安全整数）。
 */

export const getChannels = cache(async (): Promise<Channel[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("channel")
    .select("channel_name, channel_id, type")
    .order("channel_name", { ascending: true });
  return (data ?? []).map((c) => ({
    channel_name: String(c.channel_name ?? ""),
    channel_id: String(c.channel_id ?? "").trim(),
    type: String(c.type ?? ""),
  }));
});

export const getRoles = cache(async (): Promise<DiscordRole[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("roles")
    .select("id, guild_id, name, color, position, hoist, managed, mentionable, icon, unicode_emoji")
    .order("position", { ascending: false });
  return ((data ?? []) as DiscordRole[]).map((r) => ({ ...r, id: String(r.id) }));
});

export const getStickers = cache(async (): Promise<Sticker[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("sticker")
    .select("pic_name, pic_code, pic_discord_id")
    .order("pic_name", { ascending: true });
  return ((data ?? []) as Sticker[]).map((s) => ({
    pic_name: String(s.pic_name ?? ""),
    pic_code: String(s.pic_code ?? ""),
    pic_discord_id: String(s.pic_discord_id ?? "").trim(),
  }));
});
