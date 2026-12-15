CREATE TABLE public.wrapped_gifts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), edit_hash text NOT NULL, content jsonb NOT NULL DEFAULT '{}'::jsonb, published boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.wrapped_gifts TO service_role;
REVOKE ALL ON public.wrapped_gifts FROM anon, authenticated;
ALTER TABLE public.wrapped_gifts ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.wrapped_gifts IS 'Private capability-based gifts. Server verifies edit secret for writes and unique gift ID for published reads; no public listing.';