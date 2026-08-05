ALTER TABLE public.lists
  ADD COLUMN planning_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN budget_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN budget numeric,
  ADD COLUMN budget_currency text;

CREATE TABLE public.checklist_items (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  list_id uuid NOT NULL REFERENCES public.lists(id) ON DELETE CASCADE,
  description text NOT NULL,
  linked_item_id uuid UNIQUE REFERENCES public.list_items(id) ON DELETE SET NULL,
  "position" integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.checklist_items TO authenticated;
GRANT ALL ON public.checklist_items TO service_role;

ALTER TABLE public.checklist_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners manage their checklist items"
ON public.checklist_items FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.lists l WHERE l.id = checklist_items.list_id AND l.owner_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.lists l WHERE l.id = checklist_items.list_id AND l.owner_id = auth.uid()));

CREATE INDEX checklist_items_list_id_idx ON public.checklist_items(list_id);

DROP FUNCTION IF EXISTS public.get_shared_list(text);

CREATE FUNCTION public.get_shared_list(_share_token text)
RETURNS TABLE(id uuid, name text, share_token text, created_at timestamp with time zone, planning_enabled boolean, budget_enabled boolean, budget numeric, budget_currency text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT l.id, l.name, l.share_token, l.created_at, l.planning_enabled, l.budget_enabled, l.budget, l.budget_currency
  FROM public.lists l
  WHERE l.share_token = _share_token;
$function$;

CREATE OR REPLACE FUNCTION public.get_shared_checklist_items(_share_token text)
RETURNS TABLE(id uuid, list_id uuid, description text, linked_item_id uuid, item_position integer, created_at timestamp with time zone)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT c.id, c.list_id, c.description, c.linked_item_id, c."position", c.created_at
  FROM public.checklist_items c
  JOIN public.lists l ON l.id = c.list_id
  WHERE l.share_token = _share_token
  ORDER BY c."position" ASC, c.created_at ASC;
$function$;