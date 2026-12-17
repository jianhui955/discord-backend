export interface Channel {
  channel_name: string;
  channel_id: string;
  type: string;
}

/** Discord 伺服器身份组（roles 表） */
export interface DiscordRole {
  id: string;
  guild_id: string;
  name: string;
  color: number;
  position: number;
  hoist: boolean;
  managed: boolean;
  mentionable: boolean;
  icon: string | null;
  unicode_emoji: string | null;
}

export interface Sticker {
  pic_name: string;
  pic_code: string;
  pic_discord_id: string;
}

/**
 * Discord emoji / sticker 图片候选 URL
 * 你的 pic_discord_id 实际是 emoji id：
 *   https://cdn.discordapp.com/emojis/{id}.png?size=64
 * 注意：ID 必须按字符串处理，不能转成 Number（会超过 JS 安全整数丢精度）
 */
export function discordStickerUrlCandidates(discordIdRaw: string): string[] {
  const id = String(discordIdRaw ?? "").trim();
  if (!id) return [];

  if (/^https?:\/\//i.test(id)) {
    return [id];
  }

  return [
    `https://cdn.discordapp.com/emojis/${id}.png?size=64`,
    `https://cdn.discordapp.com/emojis/${id}.webp?size=64`,
    `https://cdn.discordapp.com/emojis/${id}.gif?size=64`,
    `https://media.discordapp.net/emojis/${id}.png?size=64`,
    `https://cdn.discordapp.com/stickers/${id}.png?size=160&passthrough=false`,
    `https://media.discordapp.net/stickers/${id}.gif?size=160`,
  ];
}

/** Discord 缩略图 URL（优先 emoji png） */
export function discordStickerUrl(discordId: string, size = 64): string {
  const id = String(discordId ?? "").trim();
  if (!id) return "";
  if (/^https?:\/\//i.test(id)) return id;
  return `https://cdn.discordapp.com/emojis/${id}.png?size=${size}`;
}


/** 将 DB 中的 channel_ids（jsonb / 数组）规范为 string[] */
export function normalizeChannelIds(raw: unknown): string[] {
  if (raw == null) return [];
  if (Array.isArray(raw)) {
    return raw.map((v) => String(v ?? "").trim()).filter(Boolean);
  }
  if (typeof raw === "string") {
    try {
      return normalizeChannelIds(JSON.parse(raw));
    } catch {
      return raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

/** 身份组颜色（Discord 存整数）→ #rrggbb；0 表示没有颜色 */
export function roleColorHex(color: number | null | undefined): string | null {
  if (!color) return null;
  return `#${color.toString(16).padStart(6, "0")}`;
}

export const CHANNEL_TYPE_LABELS: Record<string, string> = {
  GuildText: "文字",
  GuildVoice: "语音",
  GuildAnnouncement: "公告",
  GuildForum: "论坛",
  GuildCategory: "分类",
  GuildStageVoice: "舞台",
  GuildMedia: "媒体",
  PublicThread: "讨论串",
};

/** 可以发消息的频道类型 */
export const SENDABLE_CHANNEL_TYPES = ["GuildText", "GuildAnnouncement", "GuildVoice"];

/** 纯文本频道名（# 名称），找不到时返回 id */
export function channelLabel(id: string | null | undefined, channels: Channel[]): string {
  if (!id) return "—";
  const c = channels.find((x) => x.channel_id === id);
  return c ? `# ${c.channel_name}` : id;
}
