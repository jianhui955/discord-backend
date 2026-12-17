/**
 * bot_settings 的后台展示元数据。
 *
 * 默认值不在这里：bot 启动时会把代码里的默认值写进 bot_settings.default_value，
 * 后台直接读，避免两边各存一份。key 必须和 yanyun-code-bot 里 settings.define(...) 的一致。
 */
export type SettingKind =
  | "channel"
  | "channels"
  | "role"
  | "text"
  | "snowflake"
  | "bool"
  | "prompt";

export type SettingGroup = "channels" | "roles" | "features" | "ai" | "advanced";

export type SettingDef = {
  key: string;
  label: string;
  help?: string;
  kind: SettingKind;
  group: SettingGroup;
  /** 频道选择器可选的频道类型（channel 表的 type） */
  channelTypes?: string[];
  /** 改了要重启 bot 才生效 */
  restart?: boolean;
};

export const SETTING_GROUPS: Record<SettingGroup, { title: string; description: string }> = {
  channels: { title: "频道", description: "bot 在哪些频道工作、往哪里发消息" },
  roles: { title: "身份组", description: "bot 会 tag 或发放的身份组" },
  features: { title: "功能", description: "/ask、兑换码转发等功能的开关与范围" },
  ai: { title: "AI 提示词", description: "人设与总结提示词" },
  advanced: { title: "高级", description: "改错可能导致 bot 无法工作，请谨慎修改" },
};

export const SETTING_DEFS: SettingDef[] = [
  // 频道
  { key: "code_channel_id", label: "兑换码频道", kind: "channel", group: "channels", help: "在这里发兑换码，bot 会自动查重并回复；兑换码相关斜杠指令也只能在这里用" },
  { key: "bot_channel_id", label: "Bot 指令频道", kind: "channel", group: "channels", help: "/agent、/sync-* 等指令只能在这里用" },
  { key: "create_event_channel_id", label: "活动发布频道", kind: "channel", group: "channels", help: "/create-event 发布活动的位置" },
  { key: "navigation_channel_id", label: "活动重发频道", kind: "channel", group: "channels", help: "/repost 重发活动的位置" },
  { key: "racing_partner_channel_id", label: "竞速伙伴通知频道", kind: "channel", group: "channels" },
  { key: "forum_channel_id", label: "被监听的论坛", kind: "channel", group: "channels", channelTypes: ["GuildForum"], help: "论坛里发新帖时，bot 会转发通告" },
  { key: "forum_announce_channel_id", label: "论坛通告转发到", kind: "channel", group: "channels" },

  // 身份组
  { key: "member_role_id", label: "成员身份组", kind: "role", group: "roles", help: "公告内容里的 {{role_id}} 会替换成 tag 这个身份组" },
  { key: "event_participant_role_id", label: "活动参与者身份组", kind: "role", group: "roles", help: "报名活动时自动发放、退出时收回" },

  // 功能
  { key: "ask_restrict", label: "限制 /ask 的使用频道", kind: "bool", group: "features", help: "关闭时所有频道都能用 /ask" },
  { key: "ask_channel_ids", label: "/ask 可用频道", kind: "channels", group: "features", help: "开启上面的限制后才生效" },
  { key: "code_extra_guild_id", label: "兑换码额外投放：服务器 ID", kind: "snowflake", group: "features", help: "自动抓到新兑换码时，额外发到另一个服务器。留空则不发" },
  { key: "code_extra_channel_id", label: "兑换码额外投放：频道 ID", kind: "snowflake", group: "features" },
  { key: "code_reply_emoji", label: "兑换码回复表情", kind: "text", group: "features", help: "例如 <:name:123456>" },

  // AI
  { key: "ai_persona", label: "白云人设（全局）", kind: "prompt", group: "ai", help: "/ask、被点名回复、陪聊默认使用的系统提示词。频道可在「对话设置」里单独覆盖" },
  { key: "summary_prompt", label: "频道总结提示词", kind: "prompt", group: "ai", help: "/summary 总结整个频道时使用" },
  { key: "focused_summary_prompt", label: "单则总结提示词", kind: "prompt", group: "ai", help: "「总结这条」和 /summary text: 使用" },

  // 高级
  { key: "guild_id", label: "服务器 ID", kind: "snowflake", group: "advanced", restart: true, help: "斜杠指令注册到这个服务器" },
];

export const SETTING_DEF_BY_KEY = new Map(SETTING_DEFS.map((d) => [d.key, d]));

export type BotSettingRow = {
  key: string;
  value: unknown;
  default_value: unknown;
  updated_at: string;
  updated_by: string | null;
};

/** 实际生效的值：value 为 null 时跟随默认值 */
export function effectiveValue(row: Pick<BotSettingRow, "value" | "default_value"> | undefined) {
  if (!row) return undefined;
  return row.value ?? row.default_value;
}
