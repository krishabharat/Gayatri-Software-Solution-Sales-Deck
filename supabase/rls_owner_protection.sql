-- =====================================================================
-- Sai Gayatri Industries — Owner-Only Row Level Security (RLS)
-- Run this once in Supabase Dashboard -> SQL Editor
-- Restricts all live production tables strictly to bharat.bankupalli@gmail.com
-- =====================================================================

DO $$
DECLARE
  tbl TEXT;
  tables TEXT[] := ARRAY[
    'sales',
    'sale_products',
    'products',
    'customers',
    'suppliers',
    'stock_intakes',
    'stock_intake_settings',
    'order_queries',
    'order_query_products',
    'business_expenses'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = tbl
    ) THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Public full access" ON public.%I;', tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Allow all" ON public.%I;', tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Owner full access" ON public.%I;', tbl);
      EXECUTE format(
        'CREATE POLICY "Owner full access" ON public.%I FOR ALL TO authenticated USING (lower(auth.jwt() ->> ''email'') = ''bharat.bankupalli@gmail.com'') WITH CHECK (lower(auth.jwt() ->> ''email'') = ''bharat.bankupalli@gmail.com'');',
        tbl
      );
    END IF;
  END LOOP;
END $$;
