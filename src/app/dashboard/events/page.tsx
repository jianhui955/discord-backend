import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getChannels } from "@/lib/discord-data";
import { getSettingString } from "@/lib/bot-settings-server";
import {
  mapEventGuildRow,
  mapGuildEventRow,
  type EventGuild,
  type GameRole,
} from "@/lib/domain/events";
import { PageHeader } from "@/components/common/page-header";
import { LoadError } from "@/components/common/notice";
import { EventsManager, PublishEventButton } from "./events-manager";

export const metadata: Metadata = { title: "活动" };
export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const supabase = await createClient();
  const [events, guilds, roles, channels, createChannel, repostChannel] = await Promise.all([
    supabase.from("event").select("*").order("created_at", { ascending: false }).limit(200),
    supabase.from("event_guild").select("*").order("id", { ascending: false }),
    supabase.from("game_role").select("id, name, role, icon, color").order("id"),
    getChannels(),
    getSettingString("create_event_channel_id"),
    getSettingString("navigation_channel_id"),
  ]);

  const byEvent = new Map<string, EventGuild[]>();
  for (const row of (guilds.data ?? []) as Record<string, unknown>[]) {
    const g = mapEventGuildRow(row);
    byEvent.set(g.event_id, [...(byEvent.get(g.event_id) ?? []), g]);
  }
  const list = ((events.data ?? []) as Record<string, unknown>[]).map((row) => {
    const e = mapGuildEventRow(row);
    return { ...e, guilds: byEvent.get(e.id) ?? [] };
  });

  const gameRoles: GameRole[] = ((roles.data ?? []) as Record<string, unknown>[]).map((r) => ({
    id: Number(r.id),
    name: String(r.name ?? ""),
    role: r.role != null ? String(r.role) : null,
    icon: r.icon != null ? String(r.icon) : null,
    color: r.color != null ? String(r.color) : null,
  }));

  return (
    <>
      <PageHeader
        title="活动"
        description="活动由 bot 发到 Discord，成员点按钮按职业报名。这里可以发布新活动、重发、查看报名名单。"
        actions={<PublishEventButton channels={channels} defaultChannelId={createChannel} />}
      />
      <LoadError error={events.error ?? guilds.error ?? roles.error} tables={["event", "event_guild", "game_role"]} />
      <EventsManager events={list} channels={channels} gameRoles={gameRoles} repostChannelId={repostChannel} />
    </>
  );
}
