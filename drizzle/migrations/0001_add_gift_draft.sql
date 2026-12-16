ALTER TABLE public.wrapped_gifts ADD COLUMN draft jsonb;
COMMENT ON COLUMN public.wrapped_gifts.draft IS 'Work-in-progress editor content, saved automatically and readable only with the edit token.';