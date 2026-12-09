-- Add optional transport_cost column to sales table
ALTER TABLE public.sales
  ADD COLUMN IF NOT EXISTS transport_cost NUMERIC(12, 2) NOT NULL DEFAULT 0;

NOTIFY pgrst, 'reload schema';
