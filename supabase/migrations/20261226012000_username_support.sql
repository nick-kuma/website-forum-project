-- CP Hub: custom username support
-- Uses the username supplied in Supabase Auth signup metadata and retains a
-- generated fallback for signup clients that do not send username metadata.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_username text;
BEGIN
    -- Prefer the username submitted during signup.
    v_username := nullif(
        btrim(NEW.raw_user_meta_data ->> 'username'),
        ''
    );

    -- Fallback for signup flows that do not supply a username.
    IF v_username IS NULL THEN
        v_username := 'user_' ||
            left(replace(NEW.id::text, '-', ''), 12);
    END IF;

    INSERT INTO public.profiles (id, username)
    VALUES (NEW.id, v_username)
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.is_username_available(p_username text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
    SELECT
        p_username IS NOT NULL
        AND btrim(p_username) ~ '^[A-Za-z0-9_]{3,24}$'
        AND NOT EXISTS (
            SELECT 1
            FROM public.profiles p
            WHERE lower(p.username) = lower(btrim(p_username))
        );
$function$;

REVOKE ALL ON FUNCTION public.is_username_available(text)
    FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_username_available(text)
    TO anon, authenticated;

-- The signup trigger created in the initial migration continues to point to
-- public.handle_new_user(); CREATE OR REPLACE updates that function in place.
