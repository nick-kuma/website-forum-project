-- CP Hub: baseline schema
-- Reconstructed from the live Supabase schema snapshot.
-- This migration is intended for a NEW database. Do not execute it against
-- the existing production database; reconcile that database's migration
-- history only after reviewing these files.

-- -----------------------------------------------------------------------------
-- Tables
-- -----------------------------------------------------------------------------

CREATE TABLE public.profiles (
    id uuid NOT NULL,
    username text NOT NULL,
    avatar_url text,
    role text NOT NULL DEFAULT 'member'::text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT profiles_pkey PRIMARY KEY (id),
    CONSTRAINT profiles_id_fkey FOREIGN KEY (id)
        REFERENCES auth.users(id) ON DELETE CASCADE,
    CONSTRAINT profiles_role_check
        CHECK (role = ANY (ARRAY['member'::text, 'admin'::text])),
    CONSTRAINT profiles_username_check
        CHECK (username ~ '^[A-Za-z0-9_]{3,24}$'::text)
);

CREATE UNIQUE INDEX profiles_username_lower_uidx
    ON public.profiles USING btree (lower(username));

CREATE TABLE public.problem_sources (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    name text NOT NULL,
    normalized_name text GENERATED ALWAYS AS (lower(btrim(name))) STORED,
    is_official boolean NOT NULL DEFAULT false,
    created_by uuid,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT problem_sources_pkey PRIMARY KEY (id),
    CONSTRAINT problem_sources_created_by_fkey FOREIGN KEY (created_by)
        REFERENCES public.profiles(id) ON DELETE SET NULL,
    CONSTRAINT problem_sources_name_check CHECK (btrim(name) <> ''::text),
    CONSTRAINT problem_sources_normalized_name_unique UNIQUE (normalized_name)
);

CREATE TABLE public.problem_source_domains (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    source_id uuid NOT NULL,
    hostname text NOT NULL,
    is_verified boolean NOT NULL DEFAULT false,
    created_by uuid,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT problem_source_domains_pkey PRIMARY KEY (id),
    CONSTRAINT problem_source_domains_created_by_fkey FOREIGN KEY (created_by)
        REFERENCES public.profiles(id) ON DELETE SET NULL,
    CONSTRAINT problem_source_domains_source_id_fkey FOREIGN KEY (source_id)
        REFERENCES public.problem_sources(id) ON DELETE CASCADE,
    CONSTRAINT problem_source_domains_hostname_key UNIQUE (hostname),
    CONSTRAINT valid_hostname CHECK (
        hostname = lower(btrim(hostname))
        AND hostname !~ '^www\.'::text
        AND hostname !~ '(^\.|\.$|\.\.)'::text
        AND hostname ~ '^[a-z0-9][a-z0-9.-]*[a-z0-9]$'::text
    )
);

CREATE TABLE public.problems (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    source_id uuid NOT NULL,
    source_domain text NOT NULL,
    url text NOT NULL,
    name text NOT NULL,
    problem_code text,
    rating integer,
    created_by uuid,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT problems_pkey PRIMARY KEY (id),
    CONSTRAINT problems_created_by_fkey FOREIGN KEY (created_by)
        REFERENCES public.profiles(id) ON DELETE SET NULL,
    CONSTRAINT problems_source_id_fkey FOREIGN KEY (source_id)
        REFERENCES public.problem_sources(id),
    CONSTRAINT problems_name_check CHECK (btrim(name) <> ''::text),
    CONSTRAINT problems_rating_check CHECK (rating IS NULL OR rating >= 0)
);

CREATE INDEX problems_created_by_idx
    ON public.problems USING btree (created_by);
CREATE INDEX problems_source_id_idx
    ON public.problems USING btree (source_id);

-- General-discussion support (type/title and nullable problem_id) is added
-- by the next migration so the migration sequence retains its intended steps.
CREATE TABLE public.discussions (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    problem_id uuid NOT NULL,
    author_id uuid,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT discussions_pkey PRIMARY KEY (id),
    CONSTRAINT discussions_author_id_fkey FOREIGN KEY (author_id)
        REFERENCES public.profiles(id) ON DELETE SET NULL,
    CONSTRAINT discussions_problem_id_fkey FOREIGN KEY (problem_id)
        REFERENCES public.problems(id) ON DELETE CASCADE
);

CREATE INDEX discussions_author_id_idx
    ON public.discussions USING btree (author_id);
CREATE INDEX discussions_created_at_idx
    ON public.discussions USING btree (created_at DESC);
CREATE INDEX discussions_problem_id_idx
    ON public.discussions USING btree (problem_id);

CREATE TABLE public.posts (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    discussion_id uuid,
    author_id uuid,
    post_type text NOT NULL,
    content text NOT NULL,
    code text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT posts_pkey PRIMARY KEY (id),
    CONSTRAINT posts_author_id_fkey FOREIGN KEY (author_id)
        REFERENCES public.profiles(id) ON DELETE SET NULL,
    CONSTRAINT posts_discussion_id_fkey FOREIGN KEY (discussion_id)
        REFERENCES public.discussions(id) ON DELETE CASCADE,
    CONSTRAINT posts_content_check CHECK (btrim(content) <> ''::text),
    CONSTRAINT posts_post_type_check
        CHECK (post_type = ANY (ARRAY['question'::text, 'answer'::text, 'editorial'::text])),
    CONSTRAINT valid_post_type_and_discussion CHECK (
        post_type = 'editorial'::text AND discussion_id IS NULL
        OR post_type = ANY (ARRAY['question'::text, 'answer'::text])
           AND discussion_id IS NOT NULL
    )
);

CREATE INDEX posts_author_id_idx
    ON public.posts USING btree (author_id);
CREATE INDEX posts_created_at_idx
    ON public.posts USING btree (created_at);
CREATE INDEX posts_discussion_id_idx
    ON public.posts USING btree (discussion_id);
CREATE UNIQUE INDEX one_question_per_discussion_idx
    ON public.posts USING btree (discussion_id)
    WHERE post_type = 'question'::text;

CREATE TABLE public.hints (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    post_id uuid NOT NULL,
    author_id uuid,
    "position" integer NOT NULL,
    content text NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT hints_pkey PRIMARY KEY (id),
    CONSTRAINT hints_author_id_fkey FOREIGN KEY (author_id)
        REFERENCES public.profiles(id) ON DELETE SET NULL,
    CONSTRAINT hints_post_id_fkey FOREIGN KEY (post_id)
        REFERENCES public.posts(id) ON DELETE CASCADE,
    CONSTRAINT hints_content_check CHECK (btrim(content) <> ''::text),
    CONSTRAINT hints_position_check CHECK ("position" > 0),
    CONSTRAINT hints_post_id_position_key UNIQUE (post_id, "position")
);

CREATE INDEX hints_post_id_idx
    ON public.hints USING btree (post_id);

CREATE TABLE public.editorials (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    problem_id uuid NOT NULL,
    post_id uuid NOT NULL,
    score_points integer,
    max_points integer,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT editorials_pkey PRIMARY KEY (id),
    CONSTRAINT editorials_post_id_fkey FOREIGN KEY (post_id)
        REFERENCES public.posts(id) ON DELETE CASCADE,
    CONSTRAINT editorials_problem_id_fkey FOREIGN KEY (problem_id)
        REFERENCES public.problems(id) ON DELETE CASCADE,
    CONSTRAINT editorials_post_id_key UNIQUE (post_id),
    CONSTRAINT valid_editorial_score CHECK (
        score_points IS NULL AND max_points IS NULL
        OR score_points IS NOT NULL AND max_points IS NOT NULL
           AND score_points >= 0 AND max_points >= score_points
    )
);

CREATE INDEX editorials_problem_id_idx
    ON public.editorials USING btree (problem_id);

-- -----------------------------------------------------------------------------
-- Shared functions and triggers
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = (SELECT auth.uid())
          AND p.role = 'admin'
    );
$function$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.prevent_profile_role_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
BEGIN
    IF NEW.role IS DISTINCT FROM OLD.role
       AND (SELECT auth.uid()) IS NOT NULL THEN
        RAISE EXCEPTION 'Users cannot change their own role.';
    END IF;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.prevent_post_identity_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
BEGIN
    IF (SELECT auth.uid()) IS NOT NULL THEN
        IF NEW.author_id IS DISTINCT FROM OLD.author_id
           OR NEW.discussion_id IS DISTINCT FROM OLD.discussion_id
           OR NEW.post_type IS DISTINCT FROM OLD.post_type THEN
            RAISE EXCEPTION 'Post identity and relationships cannot be changed.';
        END IF;
    END IF;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.validate_editorial_post()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_post_type text;
    v_discussion_id uuid;
    v_discussion_problem_id uuid;
BEGIN
    SELECT p.post_type, p.discussion_id
    INTO v_post_type, v_discussion_id
    FROM public.posts p
    WHERE p.id = NEW.post_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'The referenced post does not exist.';
    END IF;

    IF v_post_type = 'editorial' THEN
        RETURN NEW;
    END IF;

    IF v_post_type <> 'answer' THEN
        RAISE EXCEPTION 'An editorial must reference an answer or an editorial post.';
    END IF;

    SELECT d.problem_id
    INTO v_discussion_problem_id
    FROM public.discussions d
    WHERE d.id = v_discussion_id;

    IF v_discussion_problem_id IS DISTINCT FROM NEW.problem_id THEN
        RAISE EXCEPTION 'The answer and editorial must belong to the same problem.';
    END IF;

    RETURN NEW;
END;
$function$;

-- Initial signup handler. The username_support migration replaces this with
-- the custom-username implementation while retaining a safe fallback.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_username text;
BEGIN
    v_username := 'user_' || left(replace(NEW.id::text, '-', ''), 12);

    INSERT INTO public.profiles (id, username)
    VALUES (NEW.id, v_username)
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.create_problem(
    p_url text,
    p_name text,
    p_problem_code text DEFAULT NULL::text,
    p_rating integer DEFAULT NULL::integer,
    p_custom_source_name text DEFAULT NULL::text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_user_id uuid;
    v_url text;
    v_hostname text;
    v_source_id uuid;
    v_problem_id uuid;
BEGIN
    v_user_id := (SELECT auth.uid());

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'You must be logged in to create a problem.';
    END IF;

    v_url := btrim(p_url);

    IF v_url IS NULL OR v_url !~* '^https?://' THEN
        RAISE EXCEPTION 'Please provide a valid HTTP or HTTPS URL.';
    END IF;

    IF p_name IS NULL OR btrim(p_name) = '' THEN
        RAISE EXCEPTION 'Problem name cannot be empty.';
    END IF;

    IF p_rating IS NOT NULL AND p_rating < 0 THEN
        RAISE EXCEPTION 'Problem rating cannot be negative.';
    END IF;

    -- Extract the hostname from the URL.
    v_hostname := lower(
        substring(v_url FROM '^https?://([^/?#:]+)')
    );

    -- Remove a trailing DNS dot and a leading www.
    v_hostname := regexp_replace(v_hostname, '\.$', '');
    v_hostname := regexp_replace(v_hostname, '^www\.', '');

    IF v_hostname IS NULL
       OR v_hostname !~ '^[a-z0-9][a-z0-9.-]*[a-z0-9]$'
       OR position('..' IN v_hostname) > 0 THEN
        RAISE EXCEPTION 'Could not identify a valid hostname from the URL.';
    END IF;

    -- First, look for a registered hostname.
    SELECT d.source_id
    INTO v_source_id
    FROM public.problem_source_domains d
    WHERE d.hostname = v_hostname;

    -- Unknown hostname: require a user-provided source name.
    IF v_source_id IS NULL THEN
        IF p_custom_source_name IS NULL
           OR btrim(p_custom_source_name) = '' THEN
            RAISE EXCEPTION
                'Unknown problem source. Please provide a source name.';
        END IF;

        -- The generated normalized_name and unique constraint prevent
        -- case-insensitive duplicates of custom source names.
        INSERT INTO public.problem_sources (
            name,
            is_official,
            created_by
        )
        VALUES (
            btrim(p_custom_source_name),
            false,
            v_user_id
        )
        ON CONFLICT (normalized_name) DO NOTHING
        RETURNING id INTO v_source_id;

        -- Reuse an existing source when its normalized name already exists.
        IF v_source_id IS NULL THEN
            SELECT s.id
            INTO v_source_id
            FROM public.problem_sources s
            WHERE s.normalized_name = lower(btrim(p_custom_source_name));
        END IF;

        -- Remember this hostname for future submissions. It is initially
        -- unverified because it was user-added.
        INSERT INTO public.problem_source_domains (
            source_id,
            hostname,
            is_verified,
            created_by
        )
        VALUES (
            v_source_id,
            v_hostname,
            false,
            v_user_id
        )
        ON CONFLICT (hostname) DO NOTHING;

        -- If concurrent users registered this hostname, use the mapping
        -- that won the unique-hostname constraint.
        SELECT d.source_id
        INTO v_source_id
        FROM public.problem_source_domains d
        WHERE d.hostname = v_hostname;
    END IF;

    INSERT INTO public.problems (
        source_id,
        source_domain,
        url,
        name,
        problem_code,
        rating,
        created_by
    )
    VALUES (
        v_source_id,
        v_hostname,
        v_url,
        btrim(p_name),
        nullif(btrim(p_problem_code), ''),
        p_rating,
        v_user_id
    )
    RETURNING id INTO v_problem_id;

    RETURN v_problem_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.create_editorial(
    p_problem_id uuid,
    p_content text DEFAULT NULL::text,
    p_code text DEFAULT NULL::text,
    p_score_points integer DEFAULT NULL::integer,
    p_max_points integer DEFAULT NULL::integer,
    p_source_post_id uuid DEFAULT NULL::uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_user_id uuid;
    v_post_id uuid;
    v_editorial_id uuid;

    v_post_author_id uuid;
    v_post_type text;
    v_discussion_id uuid;
    v_discussion_problem_id uuid;
BEGIN
    v_user_id := (SELECT auth.uid());

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'You must be logged in to create an editorial.';
    END IF;

    IF (p_score_points IS NULL) <> (p_max_points IS NULL) THEN
        RAISE EXCEPTION 'Provide both score_points and max_points, or neither.';
    END IF;

    IF p_score_points IS NOT NULL
       AND (
           p_score_points < 0
           OR p_max_points < p_score_points
       ) THEN
        RAISE EXCEPTION 'Invalid editorial score.';
    END IF;

    -- Mode B: convert an existing answer.
    IF p_source_post_id IS NOT NULL THEN
        SELECT
            p.author_id,
            p.post_type,
            p.discussion_id
        INTO
            v_post_author_id,
            v_post_type,
            v_discussion_id
        FROM public.posts p
        WHERE p.id = p_source_post_id;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'The source answer does not exist.';
        END IF;

        IF v_post_type <> 'answer' THEN
            RAISE EXCEPTION 'Only an answer can be converted into an editorial.';
        END IF;

        IF v_post_author_id IS DISTINCT FROM v_user_id THEN
            RAISE EXCEPTION 'Only the answer author can convert it.';
        END IF;

        SELECT d.problem_id
        INTO v_discussion_problem_id
        FROM public.discussions d
        WHERE d.id = v_discussion_id;

        IF v_discussion_problem_id IS DISTINCT FROM p_problem_id THEN
            RAISE EXCEPTION 'The answer belongs to a different problem.';
        END IF;

        v_post_id := p_source_post_id;
    ELSE
        -- Mode A: create a standalone editorial post.
        IF p_content IS NULL OR btrim(p_content) = '' THEN
            RAISE EXCEPTION 'Editorial content cannot be empty.';
        END IF;

        INSERT INTO public.posts (
            discussion_id,
            author_id,
            post_type,
            content,
            code
        )
        VALUES (
            NULL,
            v_user_id,
            'editorial',
            btrim(p_content),
            nullif(p_code, '')
        )
        RETURNING id INTO v_post_id;
    END IF;

    INSERT INTO public.editorials (
        problem_id,
        post_id,
        score_points,
        max_points
    )
    VALUES (
        p_problem_id,
        v_post_id,
        p_score_points,
        p_max_points
    )
    RETURNING id INTO v_editorial_id;

    RETURN v_editorial_id;
END;
$function$;

CREATE TRIGGER profiles_updated_at_trigger
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER prevent_profile_role_change_trigger
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_role_change();

CREATE TRIGGER problems_updated_at_trigger
BEFORE UPDATE ON public.problems
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER posts_updated_at_trigger
BEFORE UPDATE ON public.posts
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER prevent_post_identity_change_trigger
BEFORE UPDATE ON public.posts
FOR EACH ROW EXECUTE FUNCTION public.prevent_post_identity_change();

CREATE TRIGGER validate_editorial_post_trigger
BEFORE INSERT OR UPDATE ON public.editorials
FOR EACH ROW EXECUTE FUNCTION public.validate_editorial_post();

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- Row Level Security and policies
-- -----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.problem_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.problem_source_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.editorials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles are publicly readable"
ON public.profiles FOR SELECT TO anon, authenticated
USING (true);

CREATE POLICY "Users update their own profile"
ON public.profiles FOR UPDATE TO authenticated
USING (id = (SELECT auth.uid()))
WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY "Problem sources are publicly readable"
ON public.problem_sources FOR SELECT TO anon, authenticated
USING (true);

CREATE POLICY "Admins manage problem sources"
ON public.problem_sources FOR ALL TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "Problem domains are publicly readable"
ON public.problem_source_domains FOR SELECT TO anon, authenticated
USING (true);

CREATE POLICY "Admins manage problem domains"
ON public.problem_source_domains FOR ALL TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "Problems are publicly readable"
ON public.problems FOR SELECT TO anon, authenticated
USING (true);

CREATE POLICY "Authors and admins update problems"
ON public.problems FOR UPDATE TO authenticated
USING (created_by = (SELECT auth.uid()) OR (SELECT public.is_admin()))
WITH CHECK (created_by = (SELECT auth.uid()) OR (SELECT public.is_admin()));

CREATE POLICY "Admins delete problems"
ON public.problems FOR DELETE TO authenticated
USING ((SELECT public.is_admin()));

CREATE POLICY "Discussions are publicly readable"
ON public.discussions FOR SELECT TO anon, authenticated
USING (true);

CREATE POLICY "Authors and admins update discussions"
ON public.discussions FOR UPDATE TO authenticated
USING (author_id = (SELECT auth.uid()) OR (SELECT public.is_admin()))
WITH CHECK (author_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));

CREATE POLICY "Authors and admins delete discussions"
ON public.discussions FOR DELETE TO authenticated
USING (author_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));

CREATE POLICY "Posts are publicly readable"
ON public.posts FOR SELECT TO anon, authenticated
USING (true);

CREATE POLICY "Authenticated users create answers"
ON public.posts FOR INSERT TO authenticated
WITH CHECK (
    author_id = (SELECT auth.uid())
    AND post_type = 'answer'::text
    AND discussion_id IS NOT NULL
    AND EXISTS (
        SELECT 1
        FROM public.discussions d
        WHERE d.id = posts.discussion_id
    )
);

CREATE POLICY "Authors and admins update posts"
ON public.posts FOR UPDATE TO authenticated
USING (author_id = (SELECT auth.uid()) OR (SELECT public.is_admin()))
WITH CHECK (author_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));

CREATE POLICY "Authors and admins delete posts"
ON public.posts FOR DELETE TO authenticated
USING (author_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));

CREATE POLICY "Hints are publicly readable"
ON public.hints FOR SELECT TO anon, authenticated
USING (true);

CREATE POLICY "Post authors create hints"
ON public.hints FOR INSERT TO authenticated
WITH CHECK (
    author_id = (SELECT auth.uid())
    AND EXISTS (
        SELECT 1
        FROM public.posts p
        WHERE p.id = hints.post_id
          AND p.author_id = (SELECT auth.uid())
    )
);

CREATE POLICY "Hint authors and admins update hints"
ON public.hints FOR UPDATE TO authenticated
USING (author_id = (SELECT auth.uid()) OR (SELECT public.is_admin()))
WITH CHECK (author_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));

CREATE POLICY "Hint authors and admins delete hints"
ON public.hints FOR DELETE TO authenticated
USING (author_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));

CREATE POLICY "Editorials are publicly readable"
ON public.editorials FOR SELECT TO anon, authenticated
USING (true);

CREATE POLICY "Editorial authors and admins update editorials"
ON public.editorials FOR UPDATE TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.posts p
        WHERE p.id = editorials.post_id
          AND p.author_id = (SELECT auth.uid())
    )
    OR (SELECT public.is_admin())
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.posts p
        WHERE p.id = editorials.post_id
          AND p.author_id = (SELECT auth.uid())
    )
    OR (SELECT public.is_admin())
);

CREATE POLICY "Editorial authors and admins delete editorials"
ON public.editorials FOR DELETE TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.posts p
        WHERE p.id = editorials.post_id
          AND p.author_id = (SELECT auth.uid())
    )
    OR (SELECT public.is_admin())
);

-- -----------------------------------------------------------------------------
-- SQL privileges (matching the observed effective permissions)
-- -----------------------------------------------------------------------------

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE
    public.profiles,
    public.problem_sources,
    public.problem_source_domains,
    public.problems,
    public.discussions,
    public.posts,
    public.hints,
    public.editorials
FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT ON TABLE
    public.profiles,
    public.problem_sources,
    public.problem_source_domains,
    public.problems,
    public.discussions,
    public.posts,
    public.hints,
    public.editorials
TO anon, authenticated;

GRANT UPDATE ON TABLE public.profiles TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE
    public.problem_sources, public.problem_source_domains
TO authenticated;
GRANT UPDATE, DELETE ON TABLE public.problems TO authenticated;
GRANT UPDATE, DELETE ON TABLE public.discussions TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.posts TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.hints TO authenticated;
GRANT UPDATE, DELETE ON TABLE public.editorials TO authenticated;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

REVOKE ALL ON FUNCTION public.create_problem(text, text, text, integer, text)
    FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_problem(text, text, text, integer, text)
    TO authenticated;

REVOKE ALL ON FUNCTION public.create_editorial(uuid, text, text, integer, integer, uuid)
    FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_editorial(uuid, text, text, integer, integer, uuid)
    TO authenticated;

-- Trigger functions retain the default PUBLIC EXECUTE behavior observed in
-- the live database. Their triggers, not direct client calls, use them.
GRANT EXECUTE ON FUNCTION public.set_updated_at() TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.prevent_profile_role_change() TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.prevent_post_identity_change() TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.validate_editorial_post() TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO PUBLIC;

-- -----------------------------------------------------------------------------
-- Automatic RLS for future public tables
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.rls_auto_enable()
RETURNS event_trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    cmd record;
BEGIN
    FOR cmd IN
        SELECT *
        FROM pg_event_trigger_ddl_commands()
        WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
          AND object_type IN ('table', 'partitioned table')
    LOOP
        IF cmd.schema_name IS NOT NULL
           AND cmd.schema_name IN ('public')
           AND cmd.schema_name NOT IN ('pg_catalog', 'information_schema')
           AND cmd.schema_name NOT LIKE 'pg_toast%'
           AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
            BEGIN
                EXECUTE format(
                    'ALTER TABLE IF EXISTS %s ENABLE ROW LEVEL SECURITY',
                    cmd.object_identity
                );
                RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
            EXCEPTION
                WHEN OTHERS THEN
                    RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
                    RAISE;
            END;
        ELSE
            RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)',
                cmd.object_identity, cmd.schema_name;
        END IF;
    END LOOP;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.rls_auto_enable() TO PUBLIC;

CREATE EVENT TRIGGER ensure_rls
ON ddl_command_end
EXECUTE FUNCTION public.rls_auto_enable();

-- -----------------------------------------------------------------------------
-- Official problem-source registry (22 sources, 24 hostnames)
-- -----------------------------------------------------------------------------

INSERT INTO public.problem_sources (name, is_official)
VALUES
    ('Aizu Online Judge', true),
    ('AtCoder', true),
    ('CodeChef', true),
    ('Codeforces', true),
    ('Codewars', true),
    ('CSES', true),
    ('DMOJ', true),
    ('GeeksforGeeks', true),
    ('HackerEarth', true),
    ('HackerRank', true),
    ('Kaggle', true),
    ('Kattis', true),
    ('LeetCode', true),
    ('Luogu', true),
    ('oj.uz', true),
    ('Project Euler', true),
    ('SPOJ', true),
    ('Timus Online Judge', true),
    ('TLX', true),
    ('Topcoder', true),
    ('USACO', true),
    ('UVa Online Judge', true)
ON CONFLICT (normalized_name) DO NOTHING;

INSERT INTO public.problem_source_domains (source_id, hostname, is_verified)
SELECT s.id, v.hostname, true
FROM (VALUES
    ('Timus Online Judge', 'acm.timus.ru'),
    ('AtCoder', 'atcoder.jp'),
    ('CodeChef', 'codechef.com'),
    ('Codeforces', 'codeforces.com'),
    ('Codewars', 'codewars.com'),
    ('CSES', 'cses.fi'),
    ('DMOJ', 'dmoj.ca'),
    ('GeeksforGeeks', 'geeksforgeeks.org'),
    ('HackerEarth', 'hackerearth.com'),
    ('HackerRank', 'hackerrank.com'),
    ('Kaggle', 'kaggle.com'),
    ('Kattis', 'kattis.com'),
    ('LeetCode', 'leetcode.com'),
    ('Luogu', 'luogu.com.cn'),
    ('oj.uz', 'oj.uz'),
    ('UVa Online Judge', 'onlinejudge.org'),
    ('Aizu Online Judge', 'onlinejudge.u-aizu.ac.jp'),
    ('Kattis', 'open.kattis.com'),
    ('Project Euler', 'projecteuler.net'),
    ('SPOJ', 'spoj.com'),
    ('TLX', 'tlx.toki.id'),
    ('Topcoder', 'topcoder.com'),
    ('USACO', 'usaco.org'),
    ('UVa Online Judge', 'uva.onlinejudge.org')
) AS v(source_name, hostname)
JOIN public.problem_sources s
    ON s.normalized_name = lower(btrim(v.source_name))
ON CONFLICT (hostname) DO NOTHING;
