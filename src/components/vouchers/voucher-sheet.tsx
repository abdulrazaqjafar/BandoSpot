import { PrintButton } from "@/components/vouchers/print-button";
import { getLocale } from "@/lib/locale";
import { formatTzs } from "@/lib/packages";
import { ui } from "@/lib/ui-copy";

export async function VoucherSheet({
  siteName,
  packageName,
  priceTzs,
  codes,
}: {
  siteName: string;
  packageName: string;
  priceTzs: number;
  codes: string[];
}) {
  const t = ui(await getLocale()).dash;
  const price = formatTzs(priceTzs);

  return (
    <>
      <style>{`
        @media print {
          @page { size: A4; margin: 10mm; }
          .no-print { display: none !important; }
          .voucher-card { break-inside: avoid; page-break-inside: avoid; }
        }
      `}</style>
      <div className="no-print mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#10231f]">{t.printTitle}</h1>
          <p className="mt-1 text-sm text-[#243833]">{t.printBody(codes.length, packageName, siteName)}</p>
        </div>
        <PrintButton />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 print:grid-cols-2 print:gap-2">
        {codes.map((code) => (
          <article
            key={code}
            className="voucher-card flex flex-col gap-2 rounded-xl border border-dashed border-[#10231f]/35 bg-white p-4 print:rounded-none print:border-solid print:border-black print:bg-white print:text-black"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold tracking-tight text-[#0f6e56] print:text-black">
                BandoSpot
              </p>
              <span
                aria-hidden
                className="size-2.5 rounded-full bg-[#e8a317] print:border print:border-black print:bg-white"
              />
            </div>
            <p className="text-sm font-medium text-[#10231f] print:text-black">{siteName}</p>
            <p className="text-sm text-[#10231f]/80 print:text-black">{packageName}</p>
            <p className="text-base font-semibold text-[#10231f] print:text-black">{price}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tracking-[0.28em] text-[#10231f] print:text-black">
              {code}
            </p>
          </article>
        ))}
      </div>
    </>
  );
}
