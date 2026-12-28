import type { PrismaClient } from '../generated/prisma/client';
import { OTHER_TOPIC_SLUG } from './complaint.service';

/** The subjects of the app's form "İstek ve Şikâyet" (REPORT_TOPICS in ReportScreen.kt), so that every report has its place in the panel (K-279). */
export const REPORT_TOPICS: { slug: string; name: string }[] = [
  { slug: 'yol-ve-kaldirim', name: 'Yol ve kaldırım' },
  { slug: 'cop-ve-temizlik', name: 'Çöp ve temizlik' },
  { slug: 'park-ve-bahce', name: 'Park ve bahçe' },
  { slug: 'sokak-hayvanlari', name: 'Sokak hayvanları' },
  { slug: 'zabita', name: 'Zabıta' },
  { slug: 'imar-ve-yapi', name: 'İmar ve yapı' },
  { slug: 'ilaclama', name: 'İlaçlama' },
  { slug: 'oneri', name: 'Öneri' },
  { slug: 'tesekkur', name: 'Teşekkür' },
  { slug: OTHER_TOPIC_SLUG, name: 'Diğer' },
];

/** Adds the missing ones; the unit that answers each is chosen in the panel. */
export async function seedReportTopics(prisma: PrismaClient): Promise<number> {
  const { count } = await prisma.complaintCategory.createMany({
    data: REPORT_TOPICS.map((t, i) => ({ ...t, sortOrder: (i + 1) * 10, slaHours: 72, acceptsSubmissions: true })),
    skipDuplicates: true,
  });
  return count;
}
