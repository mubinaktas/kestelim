# Sorgu İncelemesi (EXPLAIN) ve Dizinler — K-111

> CLAUDE.md §11 ("kritik sorgularda indeks, yavaş sorgu izleme"). **Bu sayfadaki her süre ölçülmüştür**; ortam aşağıda.
> Üretim kapasitesini göstermez, hangi sorgunun veriyle **doğrusal büyüdüğünü** gösterir.

## 1. Yöntem
1. **Veri:** `infra/perf/seed-volume.sql` — hedef ölçekte yaklaşık bir yıl (`[HACİM]` işaretli, sentetik; yalnızca adında
   `perf|test` geçen atılabilir veritabanına yazar). Sonuç: 30 000 vatandaş, 600 000 yenileme jetonu satırı, 346 560 slot,
   208 010 randevu, 50 000 şikayet (%8'i açık) + 200 000 zaman çizelgesi olayı, 88 187 kütüphane rezervasyonu, 200 000 denetim
   kaydı, 2 000 duyuru.
2. **Gerçek SQL:** API (`node dist/main.js`) bu veritabanına bağlandı; vatandaş, birim müdürü ve yönetici jetonlarıyla 34 sık uç
   (ana sayfa, eczane, slotlar, kütüphane, Randevularım, Bildirimlerim, KVKK dışa aktarma, panel gelen kutusu + süzgeçler + arama,
   günlük randevu listesi, pano, aylık raporlar, denetim kaydı…) 5'er kez çağrıldı; zamanlanmış işler (hatırlatma, SLA, saklama,
   kütüphane serbest bırakma) açıktı. Prisma'nın ürettiği sorgular `pg_stat_statements` ile toplandı.
3. **Plan:** `auto_explain` (`log_analyze`, ≥ 3 ms) gerçek parametrelerle planları yazdı; ağır sorgular `EXPLAIN ANALYZE` ile
   3'er kez koşturulup en iyi süre alındı (ölçüm yükü dahil). Aday dizin önce perf veritabanında denendi, kazanç ve kullanıldığı
   plandan doğrulandıktan sonra migration'a girdi.
4. **Ortam:** geliştirme kabı (4 vCPU), PostgreSQL 16 varsayılan ayarlar, sıcak önbellek, tarih 2026-12-18.

## 2. Sonuç

| Sorgu (uç) | Önce | Sonra | Ne yapıldı |
|---|---|---|---|
| Panel gelen kutusu araması: `tracking_no = q OR title ILIKE '%q%'` (`GET /admin/complaints?q=`) | 24,7 ms, tam tarama | **0,15 ms** | `complaints_title_trgm_idx` (GIN, `pg_trgm`) |
| Birim günlük randevu listesi (`GET /admin/units/{id}/appointments?date=`) | ~10 ms; birimin **tüm geçmiş** randevuları okunuyordu (10 525 satır) | **0,76 ms** | Sorguya `slot.service.unitId` eklendi: günün slotları `UNIQUE(service_id, starts_at)` ile, yalnız birimin hizmetlerinden |
| Pano: bugünkü randevuların durum sayımı (`GET /admin/dashboard/summary`) | 17,1 ms, randevularda paralel tam tarama | **3,6 ms** | `appointments (slot_id, status)` (eski `(slot_id)` yerine; önek aynı) |
| Pano: memnuniyet ortalaması (son dönem) | 10,1 ms, tam tarama | **2,4 ms** | Kısmi `complaints_resolved_at_rated_idx (resolved_at) WHERE satisfaction_score IS NOT NULL` |
| Gelen kutusu varsayılan sıra (yönetici, tüm birimler; `ORDER BY sla_due_at, id LIMIT 25`) | 9,2 ms, tümü sıralanıyordu | **0,9 ms** | `complaints (sla_due_at, id)` |
| Şikayet dönem raporu (ay içindeki kayıtlar) | 12,2 ms, tam tarama | **7,6 ms** | `complaints (created_at)` |

Vatandaş tarafındaki uçların hiçbiri 3 ms eşiğini aşmadı (ana sayfa, eczane, pazar, duyuru, slot listesi, Randevularım,
Bildirimlerim, takip no ile şikayet, kütüphane doluluğu): mevcut dizinler yeterli.

## 3. Bilinçli olarak dokunulmayanlar
- **Aylık randevu raporu** (`GET /admin/appointment-reports/summary?period=month`): üç gruplama sorgusu ~57–62 ms
  (EXPLAIN ANALYZE yüküyle). Bir ayda ~29 000 slot / ~17 000 randevu birleştiriliyor; hash join + tam tarama bu iş için doğru
  plan, dizin denendi (kapsayan dizin) ve kazanç olmadı. Ayda birkaç kez açılan bir yönetici ekranı. Veri birkaç yıla çıkınca
  çözüm dizin değil, gün bazlı **ön toplama** tablosudur (Faz 5+).
- **Hatırlatma işi** (`UPDATE … RETURNING`): ilk koşuda 593 satırı işaretlerken 143 ms (aramanın kendisi 43 ms, gerisi yazma);
  normal koşuda birkaç satır. Plan doğru (slot `starts_at` → randevu `slot_id`).
- `users WHERE id IN (…325 kimlik…)` 3,9 ms: planlayıcının tercihi, sorun değil.
- Küçük tablolardaki `ILIKE` aramaları (POI, etkinlik, esnaf rehberi): yüzlerce satır; dizin gereksiz.

## 4. Üretimde
- Migration `20261218170000_query_indexes` `CREATE EXTENSION IF NOT EXISTS pg_trgm` içerir. `pg_trgm` güvenilir (trusted)
  eklentidir, veritabanı sahibi oluşturabilir; yönetilen PostgreSQL sağlayıcılarının hepsinde bulunur — barındırma seçiminde
  kontrol listesine eklendi.
- Dizinler işlem içinde, `CONCURRENTLY` olmadan oluşturulur (Prisma migration'ı işlemde çalışır): ilk kurulumda tablolar
  küçük olduğundan kilit saniyenin altında. Büyük tabloya sonradan dizin eklenecekse RUNBOOK'taki bakım penceresiyle
  ya da elle `CREATE INDEX CONCURRENTLY` + boş migration ile yapılır.
- Kısmi dizin Prisma şemasında ifade edilemez; Prisma kısmi dizinleri yok saydığı için sapma denetimi (`migrate diff`) temiz
  kalır. Var olduğunu `src/prisma/query-indexes.int.spec.ts` korur.
- Sürekli izleme: üretimde `pg_stat_statements` açılmalı (Prometheus `postgres_exporter` ile, K-102); bu inceleme yılda bir ya da
  veri iki katına çıktığında tekrarlanır.

## 5. Tekrar etmek
```bash
createdb kestelim_perf_test && DATABASE_URL=…/kestelim_perf_test npx prisma migrate deploy
psql …/kestelim_perf_test -f infra/perf/seed-volume.sql      # ~40 sn
# postgresql.conf: shared_preload_libraries = 'pg_stat_statements'; veritabanında:
#   ALTER DATABASE kestelim_perf_test SET session_preload_libraries = 'auto_explain';
#   ALTER DATABASE kestelim_perf_test SET auto_explain.log_min_duration = 3; … SET auto_explain.log_analyze = on;
# API'yi bu veritabanıyla başlat, uçları çağır, sonra:
psql …/kestelim_perf_test -c "SELECT calls, mean_exec_time, left(query, 200) FROM pg_stat_statements ORDER BY mean_exec_time DESC LIMIT 30"
```
