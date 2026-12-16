"use client";

import { useLocale } from "@/components/locale-provider";

import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { updatePackage } from "@/app/actions/packages";
import {
  CustomPackageForm,
  DeletePackageButton,
  PresetPackageForm,
} from "@/components/packages/package-forms";

export type PackageTableItem = {
  id: string;
  name: string;
  siteId: string;
  siteName: string;
  priceTzs: number;
  durationMins: number;
  durationLabel: string;
  uploadSpeed: string;
  downloadSpeed: string;
  maxDevices: number;
  vouchersCount: number;
};

export function PackagesCatalogView({
  sites,
  packages,
  disabled,
  copy,
}: {
  sites: { id: string; name: string }[];
  packages: PackageTableItem[];
  disabled: boolean;
  copy: {
    bundles: string;
    customPackage: string;
    noPackages: string;
    printedKeep: string;
    sitePrompt: string;
  };
}) {
  const locale = useLocale();
  const isSw = locale === "sw";
  const [siteFilter, setSiteFilter] = useState("ALL");
  const [showNew, setShowNew] = useState(false);
  const [editingPkg, setEditingPkg] = useState<PackageTableItem | null>(null);

  const filtered = useMemo(() => {
    if (siteFilter === "ALL") return packages;
    return packages.filter((p) => p.siteId === siteFilter);
  }, [packages, siteFilter]);

  return (
    <div className="flex flex-col gap-6">
      {/* Header bar: CATALOG / Packages + Site filter + New package button */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#0f6e56]">
            Catalog
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#10231f]">{isSw ? "Vifurushi" : "Packages"}</h1>
          <p className="mt-1 text-sm text-[#3e524c]">
            Hotspot plans priced in TZS with duration and MikroTik speed limits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={siteFilter}
            onChange={(e) => setSiteFilter(e.target.value)}
            aria-label="Filter by site"
            className="h-10 min-w-[140px] rounded-xl border border-[#10231f]/15 bg-white px-3 text-sm text-[#10231f]"
          >
            <option value="ALL">{isSw ? "zote" : "all"}</option>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={disabled}
            onClick={() => setShowNew((v) => !v)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0f6e56] px-4 text-sm font-semibold text-white transition hover:bg-[#0c5a47] disabled:opacity-50"
          >
            {showNew ? <X className="size-4" /> : <Plus className="size-4" />}
            {showNew ? "Close" : "New package"}
          </button>
        </div>
      </div>

      {/* Collapsible New Package Panel */}
      {showNew && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="panel p-5">
            <h2 className="text-base font-bold text-[#10231f]">{copy.bundles}</h2>
            <p className="mt-1 mb-4 text-xs text-[#3e524c]">{copy.sitePrompt}</p>
            <PresetPackageForm sites={sites} disabled={disabled} />
          </section>
          <section className="panel p-5">
            <h2 className="mb-4 text-base font-bold text-[#10231f]">{copy.customPackage}</h2>
            <CustomPackageForm sites={sites} disabled={disabled} />
          </section>
        </div>
      )}

      {/* Edit Modal / Inline Card */}
      {editingPkg && (
        <section className="panel border-[#0f6e56]/40 bg-[#f7fbf9] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#10231f]">
              Edit package: {editingPkg.name}
            </h2>
            <button
              type="button"
              onClick={() => setEditingPkg(null)}
              className="rounded-lg p-1 text-[#3e524c] hover:bg-[#10231f]/10"
            >
              <X className="size-4" />
            </button>
          </div>
          <form
            action={async (fd) => {
              await updatePackage(fd);
              setEditingPkg(null);
            }}
            className="grid gap-3 sm:grid-cols-5"
          >
            <input type="hidden" name="packageId" value={editingPkg.id} />
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[#3e524c]">Name</label>
              <input
                name="name"
                defaultValue={editingPkg.name}
                required
                className="h-9 rounded-lg border border-[#10231f]/20 bg-white px-2.5 text-sm"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[#3e524c]">Price (TZS)</label>
              <input
                name="priceTzs"
                type="number"
                min={0}
                defaultValue={editingPkg.priceTzs}
                required
                className="h-9 rounded-lg border border-[#10231f]/20 bg-white px-2.5 text-sm"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[#3e524c]">Duration (mins)</label>
              <input
                name="durationMins"
                type="number"
                min={1}
                defaultValue={editingPkg.durationMins}
                required
                className="h-9 rounded-lg border border-[#10231f]/20 bg-white px-2.5 text-sm"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[#3e524c]">Upload (e.g. 2M)</label>
              <input
                name="uploadSpeed"
                defaultValue={editingPkg.uploadSpeed}
                required
                className="h-9 rounded-lg border border-[#10231f]/20 bg-white px-2.5 text-sm"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[#3e524c]">Download (e.g. 5M)</label>
              <div className="flex gap-2">
                <input
                  name="downloadSpeed"
                  defaultValue={editingPkg.downloadSpeed}
                  required
                  className="h-9 w-full rounded-lg border border-[#10231f]/20 bg-white px-2.5 text-sm"
                />
                <button
                  type="submit"
                  className="h-9 shrink-0 rounded-lg bg-[#0f6e56] px-3 text-xs font-semibold text-white hover:bg-[#0c5a47]"
                >
                  Save
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      {/* Main Hotspot Packages Table */}
      <section className="panel overflow-hidden">
        <div className="border-b border-[#10231f]/10 px-5 py-4">
          <h2 className="text-base font-bold text-[#10231f]">Hotspot packages</h2>
          <p className="text-xs text-[#3e524c]">
            {filtered.length} {filtered.length === 1 ? "package" : "packages"}
          </p>
        </div>

        {filtered.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-[#3e524c]">{copy.noPackages}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#10231f]/10 bg-[#faf9f6] text-xs font-semibold text-[#3e524c]">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-4 py-3">Site</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3">Upload</th>
                  <th className="px-4 py-3">Download</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((pkg) => (
                  <tr key={pkg.id} className="border-t border-[#10231f]/8 hover:bg-[#faf9f6]/60">
                    <td className="px-5 py-3.5 font-semibold text-[#10231f]">{pkg.name}</td>
                    <td className="px-4 py-3.5 text-[#3e524c]">{pkg.siteName}</td>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#10231f]">
                      {pkg.priceTzs.toLocaleString()} TZS
                    </td>
                    <td className="px-4 py-3.5 text-[#10231f]">{pkg.durationLabel}</td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#10231f]">{pkg.uploadSpeed}</td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#10231f]">{pkg.downloadSpeed}</td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center rounded-full bg-[#0f6e56] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                        Active
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => setEditingPkg(pkg)}
                          title="Edit package"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#10231f]/15 bg-white text-[#10231f] hover:bg-[#f7f4ee] disabled:opacity-40"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        {pkg.vouchersCount === 0 ? (
                          <DeletePackageButton packageId={pkg.id} disabled={disabled} />
                        ) : (
                          <span
                            title={copy.printedKeep}
                            className="inline-flex h-8 w-8 cursor-not-allowed items-center justify-center rounded-lg border border-[#10231f]/10 text-[#3e524c]/40"
                          >
                            <Trash2 className="size-3.5" />
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
