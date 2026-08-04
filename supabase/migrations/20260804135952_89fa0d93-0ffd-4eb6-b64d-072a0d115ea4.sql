CREATE OR REPLACE FUNCTION public.generate_share_token()
RETURNS text
LANGUAGE sql
VOLATILE
SET search_path = public
AS $$
  SELECT substr(md5(gen_random_uuid()::text || clock_timestamp()::text), 1, 12);
$$;

CREATE TABLE public.lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  share_token text UNIQUE NOT NULL DEFAULT public.generate_share_token(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.list_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  list_id uuid NOT NULL REFERENCES public.lists(id) ON DELETE CASCADE,
  url text NOT NULL,
  store_domain text,
  title text,
  image_url text,
  price numeric,
  currency text,
  "position" int NOT NULL DEFAULT 0,
  fetch_status text NOT NULL DEFAULT 'ok',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX list_items_list_id_idx ON public.list_items(list_id);
CREATE INDEX lists_owner_id_idx ON public.lists(owner_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.lists TO authenticated;
GRANT ALL ON public.lists TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.list_items TO authenticated;
GRANT ALL ON public.list_items TO service_role;

ALTER TABLE public.lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.list_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners manage their lists" ON public.lists
  FOR ALL TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners manage their list items" ON public.list_items
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.lists l WHERE l.id = list_items.list_id AND l.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.lists l WHERE l.id = list_items.list_id AND l.owner_id = auth.uid()));

CREATE OR REPLACE FUNCTION public.get_shared_list(_share_token text)
RETURNS TABLE (id uuid, name text, share_token text, created_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT l.id, l.name, l.share_token, l.created_at
  FROM public.lists l
  WHERE l.share_token = _share_token;
$$;

CREATE OR REPLACE FUNCTION public.get_shared_list_items(_share_token text)
RETURNS TABLE (
  id uuid, list_id uuid, url text, store_domain text, title text,
  image_url text, price numeric, currency text, item_position int,
  fetch_status text, created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT i.id, i.list_id, i.url, i.store_domain, i.title, i.image_url,
         i.price, i.currency, i."position", i.fetch_status, i.created_at
  FROM public.list_items i
  JOIN public.lists l ON l.id = i.list_id
  WHERE l.share_token = _share_token
  ORDER BY i."position" ASC, i.created_at ASC;
$$;

GRANT EXECUTE ON FUNCTION public.get_shared_list(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_shared_list_items(text) TO anon, authenticated;