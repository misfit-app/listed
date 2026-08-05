CREATE TABLE public.feedback (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  email text,
  type text NOT NULL DEFAULT 'other',
  message text NOT NULL,
  page_context text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT INSERT ON public.feedback TO anon;
GRANT INSERT ON public.feedback TO authenticated;
GRANT ALL ON public.feedback TO service_role;

ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit feedback"
ON public.feedback FOR INSERT
TO anon, authenticated
WITH CHECK (
  type IN ('bug','feature_request','other')
  AND char_length(message) BETWEEN 1 AND 5000
  AND (email IS NULL OR char_length(email) <= 255)
  AND (page_context IS NULL OR char_length(page_context) <= 500)
  AND (user_id IS NULL OR user_id = auth.uid())
);