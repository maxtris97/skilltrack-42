import React from 'react';
import { Database, AlertTriangle } from 'lucide-react';

export default function MigrationNoticeBanner() {
  return (
    <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200 flex items-start gap-3">
      <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
      <div className="space-y-1.5">
        <h3 className="font-semibold text-white text-sm flex items-center gap-1.5">
          <Database className="h-4 w-4 text-amber-400" />
          Database Schema Upgrade Required in Supabase
        </h3>
        <p className="text-amber-200/90 leading-relaxed">
          Your Supabase project does not have the upgraded tables (<code className="text-white">skills</code>, <code className="text-white">skill_topics</code>, <code className="text-white">projects</code>, <code className="text-white">habits</code>) yet.
          To unlock all features safely without losing any data:
        </p>
        <ol className="list-decimal list-inside space-y-0.5 text-amber-100/80">
          <li>Open your Supabase Dashboard → <strong>SQL Editor</strong> → <strong>New Query</strong>.</li>
          <li>
            If your database is empty, run <code className="text-white">supabase/migrations/001_initial_schema.sql</code> first, then run{' '}
            <code className="text-white">supabase/migrations/002_permanent_platform_upgrade.sql</code>.
          </li>
          <li>If you already ran the old schema, run only <code className="text-white">supabase/migrations/002_permanent_platform_upgrade.sql</code>.</li>
          <li>Refresh this page once completed.</li>
        </ol>
      </div>
    </div>
  );
}
