-- =========================================================================
-- SkillTrack Migration 002: Permanent Learning & Life Progress Platform
-- =========================================================================
-- Safe, idempotent, non-destructive upgrade from SkillTrack 42.
-- Preserves all existing user data (learning_days, learning_tasks,
-- topic_understanding, dsa_problems, learning_notes, study_logs, user_profiles).
--
-- Manual Execution Steps in Supabase:
-- 1. Open Supabase Dashboard -> SQL Editor -> New Query
-- 2. Paste the entire contents of this file and click "Run"
-- 3. Verify "Success. No rows returned" or completion notices
-- =========================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- -------------------------------------------------------------------------
-- 1. RELAX 42-DAY HARDCODED CONSTRAINTS (NON-DESTRUCTIVE)
-- -------------------------------------------------------------------------
ALTER TABLE public.learning_days DROP CONSTRAINT IF EXISTS learning_days_day_number_check;
ALTER TABLE public.learning_days DROP CONSTRAINT IF EXISTS learning_days_week_number_check;

ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS weekly_goal_hours NUMERIC DEFAULT 14;
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT FALSE;
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS preferences JSONB DEFAULT '{}'::jsonb;

-- -------------------------------------------------------------------------
-- 2. SKILLS MANAGEMENT TABLE
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.skills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Programming',
    description TEXT DEFAULT '',
    priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),
    status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Paused', 'Completed', 'Archived')),
    color TEXT DEFAULT '#6366F1',
    is_archived BOOLEAN DEFAULT FALSE,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_user_skill_name UNIQUE (user_id, name),
    CONSTRAINT unique_user_skill_id UNIQUE (user_id, id)
);

DROP TRIGGER IF EXISTS trg_skills_updated_at ON public.skills;
CREATE TRIGGER trg_skills_updated_at
    BEFORE UPDATE ON public.skills
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- -------------------------------------------------------------------------
-- 3. SKILL ROADMAP & HIERARCHICAL TOPICS (UNLIMITED TOPICS & SUBTOPICS)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.skill_topics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    skill_id UUID NOT NULL,
    parent_topic_id UUID,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Not Started' CHECK (status IN ('Not Started', 'Learning', 'Needs Practice', 'Confident', 'Completed')),
    priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High')),
    difficulty TEXT NOT NULL DEFAULT 'Medium' CHECK (difficulty IN ('Beginner', 'Easy', 'Medium', 'Hard', 'Advanced')),
    notes TEXT DEFAULT '',
    resources JSONB DEFAULT '[]'::jsonb,
    start_date DATE,
    completion_date DATE,
    last_revised_at DATE,
    revision_date DATE,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_user_skill_topic_id UNIQUE (user_id, id),
    CONSTRAINT fk_skill_topics_skill_user FOREIGN KEY (user_id, skill_id)
        REFERENCES public.skills(user_id, id) ON DELETE CASCADE,
    CONSTRAINT fk_skill_topics_parent_user FOREIGN KEY (user_id, parent_topic_id)
        REFERENCES public.skill_topics(user_id, id) ON DELETE CASCADE
);

DROP TRIGGER IF EXISTS trg_skill_topics_updated_at ON public.skill_topics;
CREATE TRIGGER trg_skill_topics_updated_at
    BEFORE UPDATE ON public.skill_topics
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- -------------------------------------------------------------------------
-- 4. UPGRADE STUDY_LOGS TO FULL DAILY LEARNING TRACKER (NON-DESTRUCTIVE)
-- -------------------------------------------------------------------------
ALTER TABLE public.study_logs ADD COLUMN IF NOT EXISTS skill_id UUID;
ALTER TABLE public.study_logs ADD COLUMN IF NOT EXISTS topic_id UUID;
ALTER TABLE public.study_logs ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '';
ALTER TABLE public.study_logs ADD COLUMN IF NOT EXISTS tasks_completed TEXT DEFAULT '';
ALTER TABLE public.study_logs ADD COLUMN IF NOT EXISTS key_learning TEXT DEFAULT '';
ALTER TABLE public.study_logs ADD COLUMN IF NOT EXISTS difficulties_faced TEXT DEFAULT '';
ALTER TABLE public.study_logs ADD COLUMN IF NOT EXISTS next_steps TEXT DEFAULT '';
ALTER TABLE public.study_logs ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_study_logs_skill_user') THEN
        ALTER TABLE public.study_logs
            ADD CONSTRAINT fk_study_logs_skill_user FOREIGN KEY (user_id, skill_id)
            REFERENCES public.skills(user_id, id) ON DELETE SET NULL;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_study_logs_topic_user') THEN
        ALTER TABLE public.study_logs
            ADD CONSTRAINT fk_study_logs_topic_user FOREIGN KEY (user_id, topic_id)
            REFERENCES public.skill_topics(user_id, id) ON DELETE SET NULL;
    END IF;
END $$;

DROP TRIGGER IF EXISTS trg_study_logs_updated_at ON public.study_logs;
CREATE TRIGGER trg_study_logs_updated_at
    BEFORE UPDATE ON public.study_logs
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- -------------------------------------------------------------------------
-- 5. UPGRADE LEARNING_TASKS FOR PERMANENT FLEXIBLE TASKS (NON-DESTRUCTIVE)
-- -------------------------------------------------------------------------
ALTER TABLE public.learning_tasks ADD COLUMN IF NOT EXISTS skill_id UUID;
ALTER TABLE public.learning_tasks ADD COLUMN IF NOT EXISTS topic_id UUID;
ALTER TABLE public.learning_tasks ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'Medium';

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_tasks_skill_user') THEN
        ALTER TABLE public.learning_tasks
            ADD CONSTRAINT fk_tasks_skill_user FOREIGN KEY (user_id, skill_id)
            REFERENCES public.skills(user_id, id) ON DELETE SET NULL;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_tasks_topic_user') THEN
        ALTER TABLE public.learning_tasks
            ADD CONSTRAINT fk_tasks_topic_user FOREIGN KEY (user_id, topic_id)
            REFERENCES public.skill_topics(user_id, id) ON DELETE SET NULL;
    END IF;
END $$;

-- -------------------------------------------------------------------------
-- 6. UPGRADE DSA_PROBLEMS TO SUPPORT C# AND REVISION TRACKING
-- -------------------------------------------------------------------------
ALTER TABLE public.dsa_problems DROP CONSTRAINT IF EXISTS dsa_problems_language_check;
ALTER TABLE public.dsa_problems
    ADD CONSTRAINT dsa_problems_language_check
    CHECK (language IN ('Java', 'C#', 'Python', 'Both', 'Multiple'));

ALTER TABLE public.dsa_problems ADD COLUMN IF NOT EXISTS attempts_count INTEGER DEFAULT 1;
ALTER TABLE public.dsa_problems ADD COLUMN IF NOT EXISTS next_revision_date DATE;
ALTER TABLE public.dsa_problems ADD COLUMN IF NOT EXISTS last_revised_at DATE;
ALTER TABLE public.dsa_problems ADD COLUMN IF NOT EXISTS revision_history JSONB DEFAULT '[]'::jsonb;

-- -------------------------------------------------------------------------
-- 7. PROJECT TRACKER TABLES (PROJECTS & WORK ITEMS)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    technologies JSONB DEFAULT '[]'::jsonb,
    start_date DATE,
    target_date DATE,
    status TEXT NOT NULL DEFAULT 'Planning' CHECK (status IN ('Planning', 'In Progress', 'On Hold', 'Completed', 'Archived')),
    github_url TEXT DEFAULT '',
    deployment_url TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_user_project_id UNIQUE (user_id, id)
);

DROP TRIGGER IF EXISTS trg_projects_updated_at ON public.projects;
CREATE TRIGGER trg_projects_updated_at
    BEFORE UPDATE ON public.projects
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE IF NOT EXISTS public.project_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    project_id UUID NOT NULL,
    item_type TEXT NOT NULL DEFAULT 'Task' CHECK (item_type IN ('Feature', 'Task', 'Bug', 'Note')),
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Completed')),
    priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_project_items_project_user FOREIGN KEY (user_id, project_id)
        REFERENCES public.projects(user_id, id) ON DELETE CASCADE
);

DROP TRIGGER IF EXISTS trg_project_items_updated_at ON public.project_items;
CREATE TRIGGER trg_project_items_updated_at
    BEFORE UPDATE ON public.project_items
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- -------------------------------------------------------------------------
-- 8. PERSONAL HABIT TRACKER TABLES
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.habits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Personal Development',
    description TEXT DEFAULT '',
    frequency_type TEXT NOT NULL DEFAULT 'Daily' CHECK (frequency_type IN ('Daily', 'Weekly Target', 'Custom Days')),
    target_days_per_week INTEGER NOT NULL DEFAULT 7 CHECK (target_days_per_week BETWEEN 1 AND 7),
    target_days_of_week JSONB DEFAULT '[0,1,2,3,4,5,6]'::jsonb,
    target_unit TEXT DEFAULT '',
    target_value NUMERIC,
    color TEXT DEFAULT '#22C55E',
    is_archived BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_user_habit_id UNIQUE (user_id, id),
    CONSTRAINT unique_user_habit_name UNIQUE (user_id, name)
);

DROP TRIGGER IF EXISTS trg_habits_updated_at ON public.habits;
CREATE TRIGGER trg_habits_updated_at
    BEFORE UPDATE ON public.habits
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE IF NOT EXISTS public.habit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    habit_id UUID NOT NULL,
    log_date DATE NOT NULL,
    is_completed BOOLEAN DEFAULT TRUE,
    measured_value NUMERIC,
    notes TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_habit_logs_habit_user FOREIGN KEY (user_id, habit_id)
        REFERENCES public.habits(user_id, id) ON DELETE CASCADE,
    CONSTRAINT unique_user_habit_log_date UNIQUE (user_id, habit_id, log_date)
);

-- -------------------------------------------------------------------------
-- 9. UNIFIED REVISION LOGS (AUDIT HISTORY OF COMPLETED REVISIONS)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.revision_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    item_type TEXT NOT NULL CHECK (item_type IN ('skill_topic', 'dsa_problem', 'legacy_topic')),
    item_id UUID NOT NULL,
    item_title TEXT NOT NULL,
    subject_or_skill TEXT DEFAULT '',
    revised_date DATE NOT NULL,
    next_revision_date DATE,
    notes TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- -------------------------------------------------------------------------
-- 10. PERFORMANCE INDEXES FOR NEW TABLES
-- -------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_skills_user_cat ON public.skills(user_id, category);
CREATE INDEX IF NOT EXISTS idx_skills_user_archived ON public.skills(user_id, is_archived);
CREATE INDEX IF NOT EXISTS idx_skill_topics_user_skill ON public.skill_topics(user_id, skill_id);
CREATE INDEX IF NOT EXISTS idx_skill_topics_parent ON public.skill_topics(parent_topic_id);
CREATE INDEX IF NOT EXISTS idx_skill_topics_revision ON public.skill_topics(user_id, revision_date);
CREATE INDEX IF NOT EXISTS idx_study_logs_user_skill ON public.study_logs(user_id, skill_id);
CREATE INDEX IF NOT EXISTS idx_dsa_problems_language ON public.dsa_problems(user_id, language);
CREATE INDEX IF NOT EXISTS idx_dsa_problems_revision ON public.dsa_problems(user_id, next_revision_date);
CREATE INDEX IF NOT EXISTS idx_projects_user_status ON public.projects(user_id, status);
CREATE INDEX IF NOT EXISTS idx_project_items_project ON public.project_items(user_id, project_id);
CREATE INDEX IF NOT EXISTS idx_habits_user_archived ON public.habits(user_id, is_archived);
CREATE INDEX IF NOT EXISTS idx_habit_logs_user_date ON public.habit_logs(user_id, log_date);
CREATE INDEX IF NOT EXISTS idx_habit_logs_habit_date ON public.habit_logs(habit_id, log_date);
CREATE INDEX IF NOT EXISTS idx_revision_logs_user_date ON public.revision_logs(user_id, revised_date);

-- Defensive case-insensitive unique indexes for skills and habits
DO $$
DECLARE
    v_dup_skills INT := 0;
    v_dup_habits INT := 0;
BEGIN
    SELECT COUNT(*) INTO v_dup_skills FROM (
        SELECT 1 FROM public.skills GROUP BY user_id, LOWER(TRIM(name)) HAVING COUNT(*) > 1
    ) s;
    IF v_dup_skills = 0 AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_skills_user_name_ci') THEN
        CREATE UNIQUE INDEX idx_skills_user_name_ci ON public.skills(user_id, LOWER(TRIM(name)));
    END IF;

    SELECT COUNT(*) INTO v_dup_habits FROM (
        SELECT 1 FROM public.habits GROUP BY user_id, LOWER(TRIM(name)) HAVING COUNT(*) > 1
    ) h;
    IF v_dup_habits = 0 AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_habits_user_name_ci') THEN
        CREATE UNIQUE INDEX idx_habits_user_name_ci ON public.habits(user_id, LOWER(TRIM(name)));
    END IF;
END $$;

-- -------------------------------------------------------------------------
-- 11. ROW-LEVEL SECURITY (RLS) POLICIES FOR ALL NEW TABLES
-- -------------------------------------------------------------------------
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revision_logs ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
    tbl text;
BEGIN
    FOR tbl IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename IN (
        'skills', 'skill_topics', 'projects', 'project_items',
        'habits', 'habit_logs', 'revision_logs'
    )
    LOOP
        EXECUTE format('
            DROP POLICY IF EXISTS "%s_select" ON public.%s;
            DROP POLICY IF EXISTS "%s_insert" ON public.%s;
            DROP POLICY IF EXISTS "%s_update" ON public.%s;
            DROP POLICY IF EXISTS "%s_delete" ON public.%s;

            CREATE POLICY "%s_select" ON public.%s FOR SELECT USING (auth.uid() = user_id);
            CREATE POLICY "%s_insert" ON public.%s FOR INSERT WITH CHECK (auth.uid() = user_id);
            CREATE POLICY "%s_update" ON public.%s FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
            CREATE POLICY "%s_delete" ON public.%s FOR DELETE USING (auth.uid() = user_id);
        ',
        tbl, tbl, tbl, tbl, tbl, tbl, tbl, tbl,
        tbl, tbl, tbl, tbl, tbl, tbl, tbl, tbl);
    END LOOP;
END $$;

-- -------------------------------------------------------------------------
-- 12. TRANSACTIONAL STARTER WORKSPACE & LEGACY DATA MIGRATION RPC
-- -------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.initialize_permanent_workspace(
    p_skills jsonb DEFAULT '[]'::jsonb,
    p_java_topics jsonb DEFAULT '[]'::jsonb,
    p_habits jsonb DEFAULT '[]'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID;
    v_skill_elem jsonb;
    v_topic_elem jsonb;
    v_habit_elem jsonb;
    v_legacy_rec RECORD;
    v_skill_id UUID;
    v_java_skill_id UUID;
    v_skills_added INT := 0;
    v_topics_added INT := 0;
    v_habits_added INT := 0;
    v_legacy_migrated INT := 0;
    v_mapped_status TEXT;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required to initialize workspace';
    END IF;

    PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(v_user_id::text || ':perm_init'));

    -- 1. Insert starter skills (idempotent)
    FOR v_skill_elem IN SELECT * FROM jsonb_array_elements(p_skills)
    LOOP
        v_skill_id := NULL;
        INSERT INTO public.skills (
            user_id, name, category, description, priority, status, color, sort_order
        ) VALUES (
            v_user_id,
            v_skill_elem->>'name',
            COALESCE(v_skill_elem->>'category', 'Programming'),
            COALESCE(v_skill_elem->>'description', ''),
            COALESCE(v_skill_elem->>'priority', 'Medium'),
            'Active',
            COALESCE(v_skill_elem->>'color', '#6366F1'),
            COALESCE((v_skill_elem->>'sort_order')::INT, 0)
        )
        ON CONFLICT DO NOTHING
        RETURNING id INTO v_skill_id;

        IF v_skill_id IS NOT NULL THEN
            v_skills_added := v_skills_added + 1;
        END IF;
    END LOOP;

    -- 2. Locate Java skill and populate starter Java roadmap ONLY if Java has 0 topics
    SELECT id INTO v_java_skill_id
    FROM public.skills
    WHERE user_id = v_user_id AND LOWER(name) = 'java'
    LIMIT 1;

    IF v_java_skill_id IS NOT NULL THEN
        IF NOT EXISTS (
            SELECT 1 FROM public.skill_topics WHERE user_id = v_user_id AND skill_id = v_java_skill_id
        ) THEN
            FOR v_topic_elem IN SELECT * FROM jsonb_array_elements(p_java_topics)
            LOOP
                INSERT INTO public.skill_topics (
                    user_id, skill_id, title, description, status, priority, difficulty, sort_order
                ) VALUES (
                    v_user_id,
                    v_java_skill_id,
                    v_topic_elem->>'title',
                    COALESCE(v_topic_elem->>'description', ''),
                    'Not Started',
                    COALESCE(v_topic_elem->>'priority', 'Medium'),
                    COALESCE(v_topic_elem->>'difficulty', 'Medium'),
                    COALESCE((v_topic_elem->>'sort_order')::INT, 0)
                );
                v_topics_added := v_topics_added + 1;
            END LOOP;
        END IF;
    END IF;

    -- 3. Insert starter habits (idempotent)
    FOR v_habit_elem IN SELECT * FROM jsonb_array_elements(p_habits)
    LOOP
        v_skill_id := NULL;
        INSERT INTO public.habits (
            user_id, name, category, description, frequency_type, target_days_per_week, target_unit, target_value, color
        ) VALUES (
            v_user_id,
            v_habit_elem->>'name',
            COALESCE(v_habit_elem->>'category', 'Personal Development'),
            COALESCE(v_habit_elem->>'description', ''),
            COALESCE(v_habit_elem->>'frequency_type', 'Daily'),
            COALESCE((v_habit_elem->>'target_days_per_week')::INT, 7),
            COALESCE(v_habit_elem->>'target_unit', ''),
            CASE WHEN v_habit_elem ? 'target_value' AND v_habit_elem->>'target_value' <> '' THEN (v_habit_elem->>'target_value')::NUMERIC ELSE NULL END,
            COALESCE(v_habit_elem->>'color', '#22C55E')
        )
        ON CONFLICT DO NOTHING
        RETURNING id INTO v_skill_id;

        IF v_skill_id IS NOT NULL THEN
            v_habits_added := v_habits_added + 1;
        END IF;
    END LOOP;

    -- 4. Migrate legacy topic_understanding rows safely into skills + skill_topics if not already migrated
    FOR v_legacy_rec IN
        SELECT * FROM public.topic_understanding WHERE user_id = v_user_id
    LOOP
        INSERT INTO public.skills (user_id, name, category, description)
        VALUES (
            v_user_id,
            v_legacy_rec.subject,
            CASE
                WHEN LOWER(v_legacy_rec.subject) IN ('java', 'python', 'c#') THEN 'Programming'
                WHEN LOWER(v_legacy_rec.subject) LIKE '%dsa%' THEN 'DSA'
                WHEN LOWER(v_legacy_rec.subject) LIKE '%react%' OR LOWER(v_legacy_rec.subject) LIKE '%stack%' OR LOWER(v_legacy_rec.subject) LIKE '%node%' THEN 'Web Development'
                ELSE 'Other Technical Skills'
            END,
            'Migrated from SkillTrack 42 subject'
        )
        ON CONFLICT DO NOTHING;

        SELECT id INTO v_skill_id
        FROM public.skills
        WHERE user_id = v_user_id AND name = v_legacy_rec.subject
        LIMIT 1;

        IF v_skill_id IS NOT NULL AND NOT EXISTS (
            SELECT 1 FROM public.skill_topics
            WHERE user_id = v_user_id AND skill_id = v_skill_id AND LOWER(title) = LOWER(v_legacy_rec.topic)
        ) THEN
            v_mapped_status := CASE
                WHEN v_legacy_rec.status IN ('Not Started', 'Learning', 'Needs Practice', 'Confident', 'Completed')
                    THEN v_legacy_rec.status
                ELSE 'Not Started'
            END;

            INSERT INTO public.skill_topics (
                user_id, skill_id, title, description, status, notes, last_revised_at, revision_date
            ) VALUES (
                v_user_id,
                v_skill_id,
                v_legacy_rec.topic,
                COALESCE(v_legacy_rec.understood_notes, ''),
                v_mapped_status,
                CONCAT_WS(
                    E'\n\n',
                    NULLIF(v_legacy_rec.personal_notes, ''),
                    CASE WHEN NULLIF(v_legacy_rec.gaps_notes, '') IS NOT NULL THEN 'Gaps: ' || v_legacy_rec.gaps_notes END,
                    CASE WHEN NULLIF(v_legacy_rec.mistakes, '') IS NOT NULL THEN 'Mistakes: ' || v_legacy_rec.mistakes END,
                    CASE WHEN NULLIF(v_legacy_rec.practice_examples, '') IS NOT NULL THEN 'Practice: ' || v_legacy_rec.practice_examples END
                ),
                v_legacy_rec.last_revised_at,
                v_legacy_rec.next_revision_date
            );
            v_legacy_migrated := v_legacy_migrated + 1;
        END IF;
    END LOOP;

    RETURN jsonb_build_object(
        'success', true,
        'skills_added', v_skills_added,
        'topics_added', v_topics_added,
        'habits_added', v_habits_added,
        'legacy_migrated', v_legacy_migrated
    );
END;
$$;

-- -------------------------------------------------------------------------
-- 13. EXPLICIT SCHEMA, TABLE & RPC GRANTS FOR AUTHENTICATED ROLE (RLS ENFORCED)
-- -------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
