-- Giderler tablosunda silme ve güncelleme izinlerini açıyoruz.
-- Bu komutları Supabase SQL Editor kısmına yapıştırıp çalıştırın.

-- 1. Önce eski/hatalı politikaları temizleyelim (hata verirse sorun yok, önemli değil)
DROP POLICY IF EXISTS "Enable delete for authenticated users" ON expenses;
DROP POLICY IF EXISTS "Enable update for authenticated users" ON expenses;
DROP POLICY IF EXISTS "Delete own expenses" ON expenses;
DROP POLICY IF EXISTS "Update own expenses" ON expenses;

-- 2. SİLME İzni (Giriş yapmış herkes silebilir)
-- Not: Ev bütçesi olduğu için herkesin birbirinin işlemini silebilmesini sağlıyoruz.
CREATE POLICY "Enable delete for authenticated users"
ON expenses
FOR DELETE
TO authenticated
USING (true);

-- 3. GÜNCELLEME İzni (Giriş yapmış herkes düzenleyebilir)
-- Not: Ev bütçesi olduğu için herkesin birbirinin işlemini düzenleyebilmesini sağlıyoruz.
CREATE POLICY "Enable update for authenticated users"
ON expenses
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);
