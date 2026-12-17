import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getChannels, getStickers } from "@/lib/discord-data";
import { mapAnnouncementRow } from "@/lib/domain/announcements";
import { PageHeader } from "@/components/common/page-header";
import { LoadError } from "@/components/common/notice";
import { AnnouncementsManager, SendMessageButton } from "./announcements-manager";

export const metadata: Metadata = { title: "公告" };
export const dynamic = "force-dynamic";

export default async function AnnouncementsPage() {
  const supabase = await createClient();
  const [{ data, error }, channels, stickers] = await Promise.all([
    supabase.from("announcements").select("*").order("created_at", { ascending: false }),
    getChannels(),
    getStickers(),
  ]);

  const announcements = ((data ?? []) as Record<string, unknown>[]).map(mapAnnouncementRow);

  return (
    <>
      <PageHeader
        title="公告"
        description="定时公告：每周固定几天、固定时间（马来西亚时间）由 bot 自动发送。"
        actions={<SendMessageButton channels={channels} stickers={stickers} />}
      />
      <LoadError error={error} tables={["announcements"]} />
      <AnnouncementsManager announcements={announcements} channels={channels} stickers={stickers} />
    </>
  );
}
