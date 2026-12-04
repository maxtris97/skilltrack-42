import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import { isMissingRelationError } from './skillService.js';

export const PROJECT_STATUSES = ['Planning', 'In Progress', 'On Hold', 'Completed', 'Archived'];
export const PROJECT_ITEM_TYPES = ['Feature', 'Task', 'Bug', 'Note'];
export const PROJECT_ITEM_STATUSES = ['Pending', 'In Progress', 'Completed'];

/**
 * Computes accurate project progress percentage from actionable items (Features, Tasks, Bugs).
 * Notes do not skew progress percentage.
 * Note: A project's overall status is never forced to "Completed" just because items finish;
 * status stays under user control.
 */
export function computeProjectMetrics(items = []) {
  const actionable = items.filter((i) => i.item_type !== 'Note');
  const totalWork = actionable.length;
  const completedWork = actionable.filter((i) => i.status === 'Completed').length;
  const inProgressWork = actionable.filter((i) => i.status === 'In Progress').length;
  const pendingWork = actionable.filter((i) => i.status === 'Pending').length;

  const features = items.filter((i) => i.item_type === 'Feature').length;
  const tasks = items.filter((i) => i.item_type === 'Task').length;
  const bugsOpen = items.filter((i) => i.item_type === 'Bug' && i.status !== 'Completed').length;
  const notes = items.filter((i) => i.item_type === 'Note').length;

  const progressPercent = totalWork > 0 ? Math.round((completedWork / totalWork) * 100) : 0;

  return {
    totalItems: items.length,
    totalWork,
    completedWork,
    inProgressWork,
    pendingWork,
    features,
    tasks,
    bugsOpen,
    notes,
    progressPercent,
  };
}

export async function fetchProjects(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { data: [], error: null, migrationRequired: false };
  }

  try {
    const [{ data: projects, error: projErr }, { data: items, error: itemsErr }] = await Promise.all([
      supabase
        .from('projects')
        .select('*')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false }),
      supabase
        .from('project_items')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true }),
    ]);

    if (projErr) throw projErr;
    if (itemsErr) throw itemsErr;

    const itemsByProject = {};
    (items || []).forEach((item) => {
      if (!itemsByProject[item.project_id]) itemsByProject[item.project_id] = [];
      itemsByProject[item.project_id].push(item);
    });

    const enriched = (projects || []).map((p) => {
      const projItems = itemsByProject[p.id] || [];
      return {
        ...p,
        technologies: Array.isArray(p.technologies) ? p.technologies : [],
        items: projItems,
        metrics: computeProjectMetrics(projItems),
      };
    });

    return { data: enriched, error: null, migrationRequired: false };
  } catch (err) {
    console.error('Error fetching projects:', err);
    return {
      data: [],
      error: err.message || 'Failed to load projects.',
      migrationRequired: isMissingRelationError(err),
    };
  }
}

export async function fetchProjectById(userId, projectId) {
  if (!isSupabaseConfigured || !supabase || !userId || !projectId) {
    return { data: null, error: 'Missing project parameters.' };
  }

  try {
    const [{ data: project, error: projErr }, { data: items, error: itemsErr }] = await Promise.all([
      supabase.from('projects').select('*').eq('id', projectId).eq('user_id', userId).single(),
      supabase
        .from('project_items')
        .select('*')
        .eq('project_id', projectId)
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
    ]);

    if (projErr) throw projErr;
    if (itemsErr) throw itemsErr;

    const safeItems = items || [];
    return {
      data: {
        ...project,
        technologies: Array.isArray(project.technologies) ? project.technologies : [],
        items: safeItems,
        metrics: computeProjectMetrics(safeItems),
      },
      error: null,
    };
  } catch (err) {
    console.error('Error fetching project details:', err);
    return { data: null, error: err.message || 'Project not found.' };
  }
}

export async function createProject(userId, projectData) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { data: null, error: 'Database not configured.' };
  }

  try {
    const name = (projectData.name || '').trim();
    if (!name) return { data: null, error: 'Project name is required.' };

    const technologies = Array.isArray(projectData.technologies)
      ? projectData.technologies
      : String(projectData.technologies || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);

    const payload = {
      user_id: userId,
      name,
      description: (projectData.description || '').trim(),
      technologies,
      start_date: projectData.start_date || null,
      target_date: projectData.target_date || null,
      status: projectData.status || 'Planning',
      github_url: (projectData.github_url || '').trim(),
      deployment_url: (projectData.deployment_url || '').trim(),
      notes: (projectData.notes || '').trim(),
    };

    const { data, error } = await supabase.from('projects').insert(payload).select().single();
    if (error) throw error;

    return {
      data: { ...data, items: [], metrics: computeProjectMetrics([]) },
      error: null,
    };
  } catch (err) {
    console.error('Error creating project:', err);
    return { data: null, error: err.message || 'Failed to create project.' };
  }
}

export async function updateProject(projectId, updates) {
  if (!isSupabaseConfigured || !supabase || !projectId) {
    return { data: null, error: 'Missing project ID.' };
  }

  try {
    const payload = {};
    if (updates.name !== undefined) payload.name = updates.name.trim();
    if (updates.description !== undefined) payload.description = updates.description.trim();
    if (updates.technologies !== undefined) {
      payload.technologies = Array.isArray(updates.technologies)
        ? updates.technologies
        : String(updates.technologies || '')
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
    }
    if (updates.start_date !== undefined) payload.start_date = updates.start_date || null;
    if (updates.target_date !== undefined) payload.target_date = updates.target_date || null;
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.github_url !== undefined) payload.github_url = updates.github_url.trim();
    if (updates.deployment_url !== undefined) payload.deployment_url = updates.deployment_url.trim();
    if (updates.notes !== undefined) payload.notes = updates.notes.trim();

    const { data, error } = await supabase
      .from('projects')
      .update(payload)
      .eq('id', projectId)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (err) {
    console.error('Error updating project:', err);
    return { data: null, error: err.message || 'Failed to update project.' };
  }
}

export async function deleteProject(projectId) {
  if (!isSupabaseConfigured || !supabase || !projectId) {
    return { error: 'Missing project ID.' };
  }

  try {
    const { error } = await supabase.from('projects').delete().eq('id', projectId);
    if (error) throw error;
    return { error: null };
  } catch (err) {
    console.error('Error deleting project:', err);
    return { error: err.message || 'Failed to delete project.' };
  }
}

export async function createProjectItem(userId, projectId, itemData) {
  if (!isSupabaseConfigured || !supabase || !userId || !projectId) {
    return { data: null, error: 'Missing parameters.' };
  }

  try {
    const title = (itemData.title || '').trim();
    if (!title) return { data: null, error: 'Title is required.' };

    const payload = {
      user_id: userId,
      project_id: projectId,
      item_type: itemData.item_type || 'Task',
      title,
      description: (itemData.description || '').trim(),
      status: itemData.status || 'Pending',
      priority: itemData.priority || 'Medium',
    };

    const { data, error } = await supabase.from('project_items').insert(payload).select().single();
    if (error) throw error;
    return { data, error: null };
  } catch (err) {
    console.error('Error creating project item:', err);
    return { data: null, error: err.message || 'Failed to add item.' };
  }
}

export async function updateProjectItem(itemId, updates) {
  if (!isSupabaseConfigured || !supabase || !itemId) {
    return { data: null, error: 'Missing item ID.' };
  }

  try {
    const payload = {};
    if (updates.item_type !== undefined) payload.item_type = updates.item_type;
    if (updates.title !== undefined) payload.title = updates.title.trim();
    if (updates.description !== undefined) payload.description = updates.description.trim();
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.priority !== undefined) payload.priority = updates.priority;

    const { data, error } = await supabase
      .from('project_items')
      .update(payload)
      .eq('id', itemId)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (err) {
    console.error('Error updating project item:', err);
    return { data: null, error: err.message || 'Failed to update item.' };
  }
}

export async function deleteProjectItem(itemId) {
  if (!isSupabaseConfigured || !supabase || !itemId) {
    return { error: 'Missing item ID.' };
  }

  try {
    const { error } = await supabase.from('project_items').delete().eq('id', itemId);
    if (error) throw error;
    return { error: null };
  } catch (err) {
    console.error('Error deleting project item:', err);
    return { error: err.message || 'Failed to delete item.' };
  }
}
