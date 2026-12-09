-- Migration 0006: Safe public card projection view & privilege hardening

-- Strict public projection exposing ONLY non-private fields of published public/unlisted cards.
CREATE OR REPLACE VIEW public.public_published_cards
WITH (security_invoker = false)
AS
SELECT DISTINCT ON (bc.id)
  bc.id AS card_id,
  bc.slug,
  snap.template_id,
  snap.template_version,
  snap.visibility,
  bc.account_type,
  bc.name,
  snap.content,
  snap.published_at
FROM public.business_cards bc
INNER JOIN public.card_published_snapshots snap
  ON snap.card_id = bc.id
WHERE bc.status = 'published'
  AND bc.visibility IN ('public', 'unlisted')
ORDER BY bc.id, snap.version_number DESC;

REVOKE ALL ON public.public_published_cards FROM PUBLIC;
GRANT SELECT ON public.public_published_cards TO anon, authenticated;
