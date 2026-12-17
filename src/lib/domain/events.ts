export interface GameRole {
  id: number;
  name: string;
  role: string | null;
  icon: string | null;
  color: string | null;
}

export interface EventSignup {
  user_id: string;
  game_role_id: number | null;
  username: string;
}

export interface EventGuild {
  id: string;
  event_id: string;
  date: string;
  time: string | null;
  member: EventSignup[];
  /** 竞速活动的上榜登记 */
  speedrun: SpeedrunEntry[];
  reminded: boolean;
  created_at: string | null;
}

export interface GuildEvent {
  id: string;
  title: string;
  content: string;
  channel_id: string | null;
  message_id: string | null;
  speedrun: boolean;
  created_at: string;
  guilds: EventGuild[];
}

export function normalizeEventSignups(raw: unknown): EventSignup[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((entry) => {
      if (typeof entry === "string") {
        const id = entry.trim();
        return id ? { user_id: id, game_role_id: null, username: id } : null;
      }
      if (entry && typeof entry === "object") {
        const row = entry as Record<string, unknown>;
        const userId = String(row.user_id ?? "").trim();
        if (!userId) return null;
        const roleId = row.game_role_id == null ? null : Number(row.game_role_id);
        return {
          user_id: userId,
          game_role_id: Number.isFinite(roleId) ? roleId : null,
          username: String(row.username ?? userId),
        };
      }
      return null;
    })
    .filter((entry): entry is EventSignup => entry != null);
}

export function mapEventGuildRow(row: Record<string, unknown>): EventGuild {
  const remindedRaw = row.reminded;
  const reminded =
    typeof remindedRaw === "boolean"
      ? remindedRaw
      : Number(remindedRaw) !== 0 &&
        remindedRaw !== false &&
        remindedRaw !== "false";

  return {
    id: String(row.id ?? ""),
    event_id: String(row.event_id ?? ""),
    date: String(row.date ?? "").trim(),
    time: row.time == null ? null : String(row.time).trim() || null,
    member: normalizeEventSignups(row.member),
    speedrun: normalizeSpeedrun(row.speedrun_member),
    reminded,
    created_at: row.created_at != null ? String(row.created_at) : null,
  };
}

export function mapGuildEventRow(
  row: Record<string, unknown>,
  guilds: EventGuild[] = [],
): GuildEvent {
  return {
    id: String(row.id ?? ""),
    title: String(row.title ?? "").trim() || "未命名活动",
    content: String(row.content ?? ""),
    channel_id: row.channel_id != null ? String(row.channel_id).trim() || null : null,
    message_id: row.message_id != null ? String(row.message_id).trim() || null : null,
    speedrun: row.speedrun === true || row.speedrun === 1 || row.speedrun === "true",
    created_at: String(row.created_at ?? ""),
    guilds,
  };
}

export function eventSignupCount(guilds: EventGuild[]): number {
  const ids = new Set<string>();
  for (const guild of guilds) {
    for (const member of guild.member) ids.add(member.user_id);
  }
  return ids.size;
}

/** 竞速榜分档（和 bot event.js 的 SPEEDRUN_TIERS 一致） */
export const SPEEDRUN_TIERS: { key: string; label: string }[] = [
  { key: "5", label: "5人已上榜" },
  { key: "10", label: "10人已上榜" },
  { key: "100", label: "黑工" },
  { key: "200", label: "想上榜" },
];

export type SpeedrunEntry = { tier: string; user_id: string; username: string };

/** speedrun_member：新格式是 [{tier,user_id,username}]，旧格式是 { "5": [...] } */
export function normalizeSpeedrun(raw: unknown): SpeedrunEntry[] {
  let value = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  const out: SpeedrunEntry[] = [];
  if (Array.isArray(value)) {
    for (const e of value) {
      if (!e || typeof e !== "object") continue;
      const row = e as Record<string, unknown>;
      const uid = String(row.user_id ?? "");
      if (!uid) continue;
      out.push({ tier: String(row.tier ?? row.key ?? ""), user_id: uid, username: String(row.username ?? uid) });
    }
  } else if (value && typeof value === "object") {
    for (const [tier, list] of Object.entries(value as Record<string, unknown>)) {
      for (const m of normalizeEventSignups(list)) out.push({ tier, user_id: m.user_id, username: m.username });
    }
  }
  return out;
}
