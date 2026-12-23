import { AdminSection } from "@/components/dashboard/admin/admin-section";
import type { AuditEntry } from "@/lib/admin-console";
import type { UiCopy } from "@/lib/ui-copy";

export function AdminAuditFeed({
  entries,
  copy,
  sectionTitle,
}: {
  entries: AuditEntry[];
  copy: UiCopy["adminConsole"];
  sectionTitle: string;
}) {
  const a = copy.audit;
  return (
    <AdminSection title={sectionTitle} description={a.placeholder}>
      <ul className="divide-y divide-[#10231f]/10">
        {entries.length === 0 ? (
          <li className="py-6 text-center text-sm text-[#3e524c]">{a.empty}</li>
        ) : (
          entries.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-medium text-[#10231f]">{entry.title}</p>
                <p className="text-xs text-[#3e524c]">{entry.detail}</p>
              </div>
              <span className="shrink-0 font-mono text-xs text-[#3e524c]">
                {new Date(entry.at).toLocaleString("en-GB")}
              </span>
            </li>
          ))
        )}
      </ul>
    </AdminSection>
  );
}