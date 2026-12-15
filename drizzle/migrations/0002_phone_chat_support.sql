CREATE OR REPLACE FUNCTION public.list_my_conversations(_limit integer DEFAULT 100)
RETURNS TABLE (
  id uuid,
  is_group boolean,
  group_name text,
  group_image_url text,
  updated_at timestamptz,
  is_pinned boolean,
  is_muted boolean,
  last_message_id uuid,
  last_message_text text,
  last_message_type text,
  last_message_sender_id uuid,
  last_message_at timestamptz,
  unread_count integer
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT
    c.id,
    COALESCE(c.is_group, false),
    c.group_name,
    c.group_image_url,
    c.updated_at,
    me.is_pinned,
    me.is_muted,
    lm.id,
    lm.message_text,
    lm.message_type,
    lm.sender_id,
    lm.created_at,
    (
      SELECT count(*)::integer
      FROM public.messages m
      WHERE m.conversation_id = c.id
        AND m.is_read = false
        AND m.deleted_at IS NULL
        AND m.sender_id <> auth.uid()
        AND NOT EXISTS (
          SELECT 1 FROM public.blocked_users b
          WHERE b.blocker_id = auth.uid() AND b.blocked_id = m.sender_id
        )
    )
  FROM public.conversation_participants me
  JOIN public.conversations c ON c.id = me.conversation_id
  LEFT JOIN LATERAL (
    SELECT m.id, m.message_text, m.message_type, m.sender_id, m.created_at
    FROM public.messages m
    WHERE m.conversation_id = c.id
      AND m.deleted_at IS NULL
      AND NOT EXISTS (
        SELECT 1 FROM public.deleted_messages d
        WHERE d.message_id = m.id AND d.user_id = auth.uid()
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.blocked_users b
        WHERE b.blocker_id = auth.uid() AND b.blocked_id = m.sender_id
      )
    ORDER BY m.created_at DESC, m.id DESC
    LIMIT 1
  ) lm ON true
  WHERE me.user_id = auth.uid()
    AND me.is_archived = false
  ORDER BY me.is_pinned DESC, COALESCE(lm.created_at, c.updated_at) DESC, c.id
  LIMIT LEAST(GREATEST(_limit, 1), 200);
$$;

REVOKE ALL ON FUNCTION public.list_my_conversations(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_my_conversations(integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.mark_conversation_read(_conversation_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  _changed integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_conversation_member(auth.uid(), _conversation_id) THEN
    RAISE EXCEPTION 'Not a member of this conversation' USING ERRCODE = '42501';
  END IF;
  UPDATE public.messages
  SET is_read = true
  WHERE conversation_id = _conversation_id
    AND is_read = false
    AND sender_id <> auth.uid();
  GET DIAGNOSTICS _changed = ROW_COUNT;
  RETURN _changed;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_conversation_read(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_conversation_read(uuid) TO authenticated;

-- Rings each member of the conversations whose messages changed. Carries no data: the app refetches.
CREATE OR REPLACE FUNCTION public.ring_message_participants()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  _member record;
BEGIN
  FOR _member IN
    SELECT DISTINCT cp.user_id
    FROM changed ch
    JOIN public.conversation_participants cp ON cp.conversation_id = ch.conversation_id
  LOOP
    BEGIN
      PERFORM realtime.send('{}'::jsonb, 'messages_changed', 'user:' || _member.user_id::text, true);
    EXCEPTION WHEN OTHERS THEN
      -- A missed ring must never stop a message from being saved.
      NULL;
    END;
  END LOOP;
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.ring_message_participants() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_ring_messages_insert
AFTER INSERT ON public.messages
REFERENCING NEW TABLE AS changed
FOR EACH STATEMENT EXECUTE FUNCTION public.ring_message_participants();

CREATE TRIGGER trg_ring_messages_update
AFTER UPDATE ON public.messages
REFERENCING NEW TABLE AS changed
FOR EACH STATEMENT EXECUTE FUNCTION public.ring_message_participants();

CREATE TRIGGER trg_ring_messages_delete
AFTER DELETE ON public.messages
REFERENCING OLD TABLE AS changed
FOR EACH STATEMENT EXECUTE FUNCTION public.ring_message_participants();