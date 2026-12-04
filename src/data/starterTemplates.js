/**
 * Starter Categories, Initial Skills, Example Java Roadmap, and Starter Habits.
 * Users can customize, edit, archive, or create unlimited custom entries at any time.
 */

export const SKILL_CATEGORIES = [
  'Programming',
  'DSA',
  'Web Development',
  'Other Technical Skills',
  'Personal Development',
];

export const CATEGORY_COLORS = {
  Programming: '#F59E0B',
  DSA: '#22C55E',
  'Web Development': '#6366F1',
  'Other Technical Skills': '#0EA5E9',
  'Personal Development': '#8B5CF6',
};

export const SKILL_COLORS = [
  '#6366F1',
  '#8B5CF6',
  '#22C55E',
  '#F59E0B',
  '#0EA5E9',
  '#EC4899',
  '#EF4444',
  '#14B8A6',
];

export const STARTER_SKILLS = [
  // Programming
  { name: 'Java', category: 'Programming', description: 'Core Java, OOP, Collections, Concurrency & Backend Foundations', priority: 'High', color: '#F59E0B', sort_order: 1 },
  { name: 'C#', category: 'Programming', description: 'C# syntax, .NET fundamentals, LINQ & OOP patterns', priority: 'Medium', color: '#8B5CF6', sort_order: 2 },
  { name: 'Python', category: 'Programming', description: 'Python scripting, data structures, automation & problem solving', priority: 'High', color: '#0EA5E9', sort_order: 3 },

  // DSA
  { name: 'Data Structures', category: 'DSA', description: 'Arrays, Linked Lists, Trees, Graphs, Heaps, Tries & HashMaps', priority: 'Critical', color: '#22C55E', sort_order: 4 },
  { name: 'Algorithms', category: 'DSA', description: 'Sorting, Searching, DP, Greedy, Backtracking & Graph Algorithms', priority: 'Critical', color: '#10B981', sort_order: 5 },
  { name: 'Problem Solving', category: 'DSA', description: 'Pattern recognition, complexity optimization & timed contests', priority: 'High', color: '#14B8A6', sort_order: 6 },

  // Web Development
  { name: 'JavaScript', category: 'Web Development', description: 'ES6+, Closures, Event Loop, Async/Await & DOM', priority: 'High', color: '#F59E0B', sort_order: 7 },
  { name: 'React', category: 'Web Development', description: 'Hooks, State Management, Routing, Performance & Architecture', priority: 'High', color: '#0EA5E9', sort_order: 8 },
  { name: 'Node.js', category: 'Web Development', description: 'Runtime internals, Streams, Auth, APIs & Async Patterns', priority: 'Medium', color: '#22C55E', sort_order: 9 },
  { name: 'Express.js', category: 'Web Development', description: 'Middleware, REST API routing, Validation & Error handling', priority: 'Medium', color: '#6366F1', sort_order: 10 },
  { name: 'MongoDB', category: 'Web Development', description: 'Schema design, Aggregation pipelines & Indexing', priority: 'Medium', color: '#10B981', sort_order: 11 },
  { name: 'MERN', category: 'Web Development', description: 'End-to-end full-stack integration & production deployment', priority: 'High', color: '#8B5CF6', sort_order: 12 },

  // Other Technical Skills
  { name: 'SQL', category: 'Other Technical Skills', description: 'Relational modeling, Joins, Window functions, Indexing & RLS', priority: 'High', color: '#0EA5E9', sort_order: 13 },
  { name: 'System Design', category: 'Other Technical Skills', description: 'LLD, HLD, Caching, Load Balancing, Sharding & Messaging', priority: 'Medium', color: '#6366F1', sort_order: 14 },
  { name: 'Project Development', category: 'Other Technical Skills', description: 'Git workflows, Testing, CI/CD, Debugging & Documentation', priority: 'High', color: '#EC4899', sort_order: 15 },

  // Personal Development
  { name: 'Fitness', category: 'Personal Development', description: 'Strength training, cardio, nutrition & daily mobility', priority: 'High', color: '#22C55E', sort_order: 16 },
  { name: 'Graphic Design', category: 'Personal Development', description: 'Visual hierarchy, typography, Figma layouts & brand assets', priority: 'Medium', color: '#EC4899', sort_order: 17 },
  { name: 'Instagram Content Creation', category: 'Personal Development', description: 'Content hooks, carousels, reels scripting & consistency', priority: 'Medium', color: '#F59E0B', sort_order: 18 },
  { name: 'Communication Skills', category: 'Personal Development', description: 'Technical articulation, interview storytelling & speaking clarity', priority: 'High', color: '#8B5CF6', sort_order: 19 },
];

export const JAVA_STARTER_ROADMAP = [
  { title: 'Fundamentals', description: 'JDK, JRE, JVM architecture, compilation flow, and CLI tooling.', priority: 'High', difficulty: 'Beginner', sort_order: 1 },
  { title: 'Data Types', description: 'Primitives vs reference types, type casting, wrapper classes, and memory stack vs heap.', priority: 'High', difficulty: 'Beginner', sort_order: 2 },
  { title: 'Conditions and Loops', description: 'Control flow, switch expressions, loops, break/continue, and time complexity intuition.', priority: 'Medium', difficulty: 'Beginner', sort_order: 3 },
  { title: 'Methods', description: 'Method overloading, pass-by-value semantics, recursion, and varargs.', priority: 'High', difficulty: 'Easy', sort_order: 4 },
  { title: 'Arrays and Strings', description: '1D/2D arrays, String immutability, String Pool, and StringBuilder.', priority: 'High', difficulty: 'Easy', sort_order: 5 },
  { title: 'OOP', description: 'Classes, constructors, inheritance, polymorphism, abstraction, interfaces, and SOLID basics.', priority: 'High', difficulty: 'Medium', sort_order: 6 },
  { title: 'Collections', description: 'List, Set, Map, Queue, ArrayList vs LinkedList, HashMap internals, Comparable vs Comparator.', priority: 'High', difficulty: 'Medium', sort_order: 7 },
  { title: 'Exception Handling', description: 'Checked vs unchecked exceptions, try-with-resources, custom exceptions, and best practices.', priority: 'Medium', difficulty: 'Medium', sort_order: 8 },
  { title: 'Multithreading', description: 'Thread lifecycle, Runnable/Callable, ExecutorService, synchronization, and volatile.', priority: 'Medium', difficulty: 'Hard', sort_order: 9 },
  { title: 'JDBC', description: 'Database drivers, Connection/PreparedStatement, ResultSet, transactions, and pooling.', priority: 'Medium', difficulty: 'Medium', sort_order: 10 },
];

export const STARTER_HABITS = [
  {
    name: 'Fitness',
    category: 'Personal Development',
    description: 'Daily workout, cardio, or mobility training for physical energy.',
    frequency_type: 'Weekly Target',
    target_days_per_week: 5,
    target_unit: 'mins',
    target_value: 45,
    color: '#22C55E',
  },
  {
    name: 'Graphic Design',
    category: 'Personal Development',
    description: 'Practice visual design, layouts, thumbnails, or Figma components.',
    frequency_type: 'Weekly Target',
    target_days_per_week: 4,
    target_unit: 'mins',
    target_value: 30,
    color: '#EC4899',
  },
  {
    name: 'Instagram Content Creation',
    category: 'Personal Development',
    description: 'Draft scripts, design carousels, record or publish content.',
    frequency_type: 'Weekly Target',
    target_days_per_week: 3,
    target_unit: 'pieces',
    target_value: 1,
    color: '#F59E0B',
  },
  {
    name: 'Communication Practice',
    category: 'Personal Development',
    description: 'Speak aloud on technical concepts, explain a problem clearly, or record mock answers.',
    frequency_type: 'Daily',
    target_days_per_week: 7,
    target_unit: 'mins',
    target_value: 20,
    color: '#8B5CF6',
  },
];
