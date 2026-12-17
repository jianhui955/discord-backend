import type { Metadata } from "next";
import { Hash, RefreshCw, Shield, Smile } from "lucide-react";
import { getChannels, getRoles, getStickers } from "@/lib/discord-data";
import { CHANNEL_TYPE_LABELS } from "@/lib/domain/discord";
import { PageHeader, EmptyState } from "@/components/common/page-header";
import { JobButton } from "@/components/common/job-button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChannelName, RoleDot } from "@/components/forms/discord-pickers";
import { runSimpleJob } from "@/app/dashboard/jobs/actions";
import { StickerGrid } from "./sticker-grid";

export const metadata: Metadata = { title: "身份组 · 频道 · 表情" };
export const dynamic = "force-dynamic";

export default async function DiscordDataPage() {
  const [roles, channels, stickers] = await Promise.all([getRoles(), getChannels(), getStickers()]);
  const byType = new Map<string, number>();
  for (const c of channels) byType.set(c.type, (byType.get(c.type) ?? 0) + 1);

  return (
    <>
      <PageHeader
        title="身份组 · 频道 · 表情"
        description="从 Discord 同步下来的数据，后台各处的频道 / 身份组选择器和表情都来自这里。"
        actions={
          <JobButton action={runSimpleJob} input={{ type: "sync_all" }} jobType="sync_all">
            <RefreshCw /> 全部同步
          </JobButton>
        }
      />
      <Tabs defaultValue="roles" className="gap-4">
        <TabsList>
          <TabsTrigger value="roles">
            <Shield /> 身份组 <span className="text-muted-foreground">{roles.length}</span>
          </TabsTrigger>
          <TabsTrigger value="channels">
            <Hash /> 频道 <span className="text-muted-foreground">{channels.length}</span>
          </TabsTrigger>
          <TabsTrigger value="stickers">
            <Smile /> 表情 <span className="text-muted-foreground">{stickers.length}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="roles" className="space-y-3">
          <div className="flex justify-end">
            <JobButton action={runSimpleJob} input={{ type: "sync_roles" }} jobType="sync_roles" variant="outline" size="sm">
              <RefreshCw /> 同步身份组
            </JobButton>
          </div>
          <Card className="gap-0 overflow-hidden py-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>名称</TableHead>
                  <TableHead>属性</TableHead>
                  <TableHead className="hidden md:table-cell">ID</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roles.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3}>
                      <EmptyState icon={Shield} title="还没有身份组数据" description="点「同步身份组」从 Discord 拉取" />
                    </TableCell>
                  </TableRow>
                ) : (
                  roles.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>
                        <span className="inline-flex items-center gap-2 font-medium">
                          <RoleDot color={r.color} />
                          {r.unicode_emoji}
                          {r.name}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {r.hoist ? <Badge variant="secondary">单独显示</Badge> : null}
                          {r.mentionable ? <Badge variant="secondary">可 @</Badge> : null}
                          {r.managed ? <Badge variant="outline">机器人管理</Badge> : null}
                        </div>
                      </TableCell>
                      <TableCell className="hidden font-mono text-xs text-muted-foreground md:table-cell">{r.id}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="channels" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[...byType.entries()].map(([t, n]) => (
                <Badge key={t} variant="outline">
                  {CHANNEL_TYPE_LABELS[t] ?? t} {n}
                </Badge>
              ))}
            </div>
            <JobButton action={runSimpleJob} input={{ type: "sync_channels" }} jobType="sync_channels" variant="outline" size="sm">
              <RefreshCw /> 同步频道
            </JobButton>
          </div>
          <Card className="gap-0 overflow-hidden py-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>频道</TableHead>
                  <TableHead>类型</TableHead>
                  <TableHead className="hidden md:table-cell">ID</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {channels.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3}>
                      <EmptyState icon={Hash} title="还没有频道数据" description="点「同步频道」从 Discord 拉取" />
                    </TableCell>
                  </TableRow>
                ) : (
                  channels.map((c) => (
                    <TableRow key={c.channel_id}>
                      <TableCell className="font-medium">
                        <ChannelName id={c.channel_id} channels={channels} />
                      </TableCell>
                      <TableCell className="text-muted-foreground">{CHANNEL_TYPE_LABELS[c.type] ?? c.type}</TableCell>
                      <TableCell className="hidden font-mono text-xs text-muted-foreground md:table-cell">{c.channel_id}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="stickers" className="space-y-3">
          <div className="flex justify-end">
            <JobButton action={runSimpleJob} input={{ type: "sync_stickers" }} jobType="sync_stickers" variant="outline" size="sm">
              <RefreshCw /> 同步表情
            </JobButton>
          </div>
          <StickerGrid stickers={stickers} />
        </TabsContent>
      </Tabs>
    </>
  );
}
