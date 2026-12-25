-- CP Hub: general discussions
-- Adds general (non-problem) discussions and the RPCs used to create both
-- problem-specific and general discussion threads.

ALTER TABLE public.discussions
    ALTER COLUMN problem_id DROP NOT NULL;

ALTER TABLE public.discussions
    ADD COLUMN type text NOT NULL DEFAULT 'problem'::text,
    ADD COLUMN title text NOT NULL DEFAULT 'Untitled discussion'::text;

ALTER TABLE public.discussions
    ADD CONSTRAINT discussions_type_problem_consistency CHECK (
        type = 'problem'::text AND problem_id IS NOT NULL
        OR type = 'general'::text AND problem_id IS NULL
    );

CREATE OR REPLACE FUNCTION public.create_discussion(
    p_type text,
    p_title text,
    p_content text,
    p_problem_id uuid DEFAULT NULL::uuid,
    p_code text DEFAULT NULL::text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_user_id uuid;
    v_discussion_id uuid;
BEGIN
    v_user_id := (SELECT auth.uid());

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'You must be logged in to create a discussion.';
    END IF;

    IF p_type NOT IN ('problem', 'general') THEN
        RAISE EXCEPTION 'Invalid discussion type.';
    END IF;

    IF p_title IS NULL OR btrim(p_title) = '' THEN
        RAISE EXCEPTION 'Discussion title cannot be empty.';
    END IF;

    IF p_content IS NULL OR btrim(p_content) = '' THEN
        RAISE EXCEPTION 'Discussion content cannot be empty.';
    END IF;

    IF p_type = 'problem' AND p_problem_id IS NULL THEN
        RAISE EXCEPTION 'Problem discussions require a problem.';
    END IF;

    IF p_type = 'general' AND p_problem_id IS NOT NULL THEN
        RAISE EXCEPTION 'General discussions cannot have a problem.';
    END IF;

    INSERT INTO public.discussions (
        type,
        title,
        problem_id,
        author_id
    )
    VALUES (
        p_type,
        btrim(p_title),
        p_problem_id,
        v_user_id
    )
    RETURNING id INTO v_discussion_id;

    INSERT INTO public.posts (
        discussion_id,
        author_id,
        post_type,
        content,
        code
    )
    VALUES (
        v_discussion_id,
        v_user_id,
        'question',
        btrim(p_content),
        nullif(p_code, '')
    );

    RETURN v_discussion_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.create_problem_discussion(
    p_url text,
    p_problem_name text,
    p_title text,
    p_content text,
    p_problem_code text DEFAULT NULL::text,
    p_rating integer DEFAULT NULL::integer,
    p_custom_source_name text DEFAULT NULL::text,
    p_code text DEFAULT NULL::text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_problem_id uuid;
BEGIN
    -- Create the problem and resolve its source.
    v_problem_id := public.create_problem(
        p_url,
        p_problem_name,
        p_problem_code,
        p_rating,
        p_custom_source_name
    );

    -- Create the discussion and its initial question post.
    RETURN public.create_discussion(
        'problem',
        p_title,
        p_content,
        v_problem_id,
        p_code
    );
END;
$function$;

REVOKE ALL ON FUNCTION public.create_discussion(text, text, text, uuid, text)
    FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_discussion(text, text, text, uuid, text)
    TO authenticated;

REVOKE ALL ON FUNCTION public.create_problem_discussion(text, text, text, text, text, integer, text, text)
    FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_problem_discussion(text, text, text, text, text, integer, text, text)
    TO authenticated;
