/**
 * Realtime 频道名加随机后缀。
 * supabase-js 遇到同名频道会返回已订阅的那个，再加 .on() 会抛
 * "cannot add postgres_changes callbacks after subscribe()"。
 * 同一个订阅可能在多处同时使用（例如顶栏和任务页都看 bot 心跳），所以每次都取唯一名字。
 */
export function uniqueChannelName(base: string) {
  return `${base}:${Math.random().toString(36).slice(2, 10)}`;
}
