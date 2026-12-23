import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageLoading } from "@/components/ui/page-loading";
import { SetupWizard } from "@/components/sites/setup-wizard";
import { WifiSsidForm } from "@/components/sites/wifi-ssid-form";
import { guardTenantOwner } from "@/lib/platform-admin-dashboard";
import { getLocale } from "@/lib/locale";
import { prisma } from "@/lib/prisma";
import { buildHotspotLoginHtml, buildMikrotikCliScript, radiusServerAddress } from "@/lib/vendors/mikrotik";

async function SetupPanel({ params }: { params: Promise<{ siteId: string }> }) {
  const user = await guardTenantOwner();
  const locale = await getLocale();
  const isSw = locale === "sw";
  const { siteId } = await params;

  const site = await prisma.site.findFirst({
    where: { id: siteId, organizationId: user.organizationId },
  });

  if (!site || site.vendor !== "MIKROTIK") {
    notFound();
  }

  const defaultBase = site.name.trim().replace(/\s+/g, "-") || "BandoSpot-WiFi";
  const defaultSsid24 = site.wifiSsid24?.trim() || `${defaultBase}-2.4G`;
  const defaultSsid5 = site.wifiSsid5?.trim() || `${defaultBase}-5G`;

  return (
    <div className="space-y-6">
      <WifiSsidForm
        siteId={site.id}
        defaultSsid24={defaultSsid24}
        defaultSsid5={defaultSsid5}
        locale={locale}
      />

      <SetupWizard
        siteName={site.name}
        nasIdentifier={site.nasIdentifier}
        ttlProtection={site.ttlProtection}
        radiusServerIp={radiusServerAddress()}
        script={buildMikrotikCliScript(site)}
        loginHtml={buildHotspotLoginHtml(site.id)}
      />

      {/* Mwongozo wa Uhakika wa Hatua kwa Hatua */}
      <div className="rounded-2xl border border-[#10231f]/12 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-[#10231f]">
          {isSw
            ? "Mwongozo Kamili wa Kuunganisha MikroTik Yako (Hatua kwa Hatua)"
            : "Complete MikroTik Configuration Guide (Step-by-Step)"}
        </h2>
        <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-[#10231f]/85">
          <li>
            <strong>{isSw ? "Unganisha Kebo (Cables):" : "Connect Cables:"}</strong>{" "}
            {isSw
              ? "Chomeka kebo ya intaneti (kutoka kwenye modem/ISP) kwenye Port 1 (ether1) ya MikroTik. Unganisha kompyuta yako kwenye Port 2 (ether2) au Wi-Fi ya MikroTik."
              : "Plug the internet uplink cable (from your modem/ISP) into Port 1 (ether1). Connect your computer to Port 2 (ether2) or the MikroTik Wi-Fi."}
          </li>
          <li>
            <strong>{isSw ? "Fungua WinBox & Reset (Kama ilikuwa imetumika):" : "Open WinBox & Reset (If previously used):"}</strong>{" "}
            {isSw
              ? "Ingia kwenye router kupitia WinBox (tumia MAC Address ikigoma IP). Kama router ilikuwa na mipangilio mingine inayogongana, nenda System -> Reset Configuration -> weka tiki 'No Default Configuration' kisha Reset (hiari)."
              : "Connect via WinBox (use MAC Address if IP fails). If the router has conflicting old settings, go to System -> Reset Configuration (optional)."}
          </li>
          <li>
            <strong>{isSw ? "Hakikisha Intaneti Inafika Kwenye Router:" : "Verify Router Internet Uplink:"}</strong>{" "}
            {isSw
              ? "Kama Port 1 (ether1) haipati IP yenyewe, nenda IP -> DHCP Client -> bonyeza (+) -> chagua interface 'ether1' -> OK. Kisha kwenye New Terminal andika: /ping 8.8.8.8 count=3 kuhakikisha majibu yanarudi."
              : "If ether1 does not get an IP automatically, go to IP -> DHCP Client -> (+) -> select 'ether1' -> OK. Test in New Terminal with: /ping 8.8.8.8 count=3."}
          </li>
          <li>
            <strong>{isSw ? "Bandika Script ya BandoSpot:" : "Paste the BandoSpot Script:"}</strong>{" "}
            {isSw
              ? "Bonyeza 'Copy script' hapo juu, fungua 'New Terminal' ndani ya WinBox, bonyeza kulia (Right-click) -> Paste, kisha bonyeza Enter hadi uone ujumbe wa 'BANDOSPOT SETUP COMPLETE'."
              : "Click 'Copy script' above, open 'New Terminal' in WinBox, Right-click -> Paste, and press Enter until you see 'BANDOSPOT SETUP COMPLETE'."}
          </li>
          <li>
            <strong>{isSw ? "Pakia Faili la login.html:" : "Upload login.html File:"}</strong>{" "}
            {isSw
              ? "Bonyeza 'Download login.html' hapo juu. Ndani ya WinBox fungua menyu ya 'Files', tafuta folder la 'hotspot', na buruta (drag & drop) faili la login.html ndani yake ili libadilishe lile la zamani."
              : "Click 'Download login.html' above. In WinBox open 'Files', locate the 'hotspot' folder, and drag & drop login.html inside to replace the default file."}
          </li>
          <li>
            <strong>{isSw ? "Jaribu Kwenye Simu Yako:" : "Test on Your Phone:"}</strong>{" "}
            {isSw
              ? `Washa Wi-Fi kwenye simu yako na ujiunge na '${defaultSsid24}' au '${defaultSsid5}'. Ukurasa wa BandoSpot utafunguka wenyewe tayari kwa kuingiza vocha au kulipia kwa simu!`
              : `Turn on Wi-Fi on your phone and connect to '${defaultSsid24}' or '${defaultSsid5}'. The BandoSpot Captive Portal will open automatically!`}
          </li>
        </ol>
      </div>
    </div>
  );
}

export default function SiteSetupPage({ params }: { params: Promise<{ siteId: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <SetupPanel params={params} />
    </Suspense>
  );
}