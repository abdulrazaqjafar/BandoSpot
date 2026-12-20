export const MIKROTIK_HOTSPOT_PROFILE = "bandospot";
export const MIKROTIK_HOTSPOT_SERVER = "bandospot-hs";
export const MIKROTIK_FALLBACK_BRIDGE = "bridge-bandospot";
export const MIKROTIK_TTL_COMMENT = "BandoSpot TTL=1 Anti-Sharing";

const WALLED_GARDEN_HOSTS = [
  "bandospot.net",
  "www.bandospot.net",
  "*bandospot.net",
  "*.vercel.app",
  "*.vercel-dns.com",
  "*.letsencrypt.org",
  "*.pki.goog",
  "*.digicert.com",
  "*.snippe.sh",
  "snippe.sh",
] as const;

export type MikrotikSiteConfig = {
  id?: string;
  name: string;
  nasIdentifier: string;
  radiusSecret: string;
  ttlProtection: boolean;
  wifiSsid24?: string | null;
  wifiSsid5?: string | null;
};

export function radiusServerAddress() {
  const configured = process.env.RADIUS_SERVER_IP?.trim();
  return configured && configured !== "0.0.0.0" ? configured : "169.58.100.229";
}

export function portalBaseUrl() {
  const raw = (process.env.NEXT_PUBLIC_APP_URL || "https://www.bandospot.net").trim().replace(/\/+$/, "");
  return raw.replace("://bandospot.net", "://www.bandospot.net");
}

function rosQuote(value: string) {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

function removeByComment(menu: string, comment: string) {
  const quoted = rosQuote(comment);
  return [
    `  :if ([:len [${menu} find where comment=${quoted}]] > 0) do={`,
    `    ${menu} remove [${menu} find where comment=${quoted}]`,
    "  }",
  ];
}

export function buildMikrotikCliScript(site: MikrotikSiteConfig) {
  const rawRadiusIp = radiusServerAddress();
  const address = rosQuote(rawRadiusIp);
  const nas = rosQuote(site.nasIdentifier);
  const effectiveSecret = process.env.RADIUS_SHARED_SECRET?.trim() || site.radiusSecret;
  const secret = rosQuote(effectiveSecret);
  const radiusComment = rosQuote(`BandoSpot ${site.nasIdentifier}`);
  const profile = rosQuote(MIKROTIK_HOTSPOT_PROFILE);
  const serverName = rosQuote(MIKROTIK_HOTSPOT_SERVER);
  const fallbackBridge = rosQuote(MIKROTIK_FALLBACK_BRIDGE);
  const loginBy = rosQuote("http-pap,mac,http-chap");

  const defaultBase = site.name.trim().replace(/\s+/g, "-") || "BandoSpot-WiFi";
  const ssid24 = (site.wifiSsid24?.trim() || `${defaultBase}-2.4G`).slice(0, 32);
  const ssid5 = (site.wifiSsid5?.trim() || `${defaultBase}-5G`).slice(0, 32);

  const lines = [
    `# BandoSpot MikroTik Setup - ${site.name} (${site.nasIdentifier})`,
    "{",
    `  :local ssid24 ${rosQuote(ssid24)}`,
    `  :local ssid5 ${rosQuote(ssid5)}`,
    '  :local targetBridge ""',
    '  :local hotspotGateway "192.168.88.1"',
    '  :local hotspotPool "default-dhcp"',
    '  :local hsDir "hotspot"',
    "",
    "  # 1. SYSTEM IDENTITY & WAN DHCP CLIENT",
    `  /system identity set name=${nas}`,
    '  :if ([:len [/interface ethernet find where name="ether1"]] > 0) do={',
    '    :if ([:len [/ip dhcp-client find where interface="ether1"]] = 0) do={',
    '      /ip dhcp-client add interface="ether1" disabled=no comment="BandoSpot WAN"',
    "    } else={",
    '      /ip dhcp-client enable [/ip dhcp-client find where interface="ether1"]',
    "    }",
    "  }",
    "",
    "  # 2. WI-FI SSIDs (Open Wi-Fi - RouterOS v6)",
    "  :do {",
    '    /interface wireless security-profiles set [find default=yes] mode=none authentication-types=""',
    "    :foreach w in=[/interface wireless find] do={",
    "      :local wname [/interface wireless get $w name]",
    '      :if ($wname = "wlan2" || [:find $wname "5"] != nil) do={',
    "        /interface wireless set $w mode=ap-bridge ssid=$ssid5 security-profile=default disabled=no",
    "      } else={",
    "        /interface wireless set $w mode=ap-bridge ssid=$ssid24 security-profile=default disabled=no",
    "      }",
    "    }",
    "  } on-error={}",
    "",
    "  # 3. DETECT BRIDGE & ATTACH WI-FI",
    "  :if ([:len [/interface bridge find]] > 0) do={",
    "    :local bList [/interface bridge find]",
    "    :set targetBridge [/interface bridge get [:pick $bList 0] name]",
    "  } else={",
    `    :set targetBridge ${fallbackBridge}`,
    '    /interface bridge add name=$targetBridge comment="BandoSpot Bridge"',
    "  }",
    "  :do {",
    "    :foreach w in=[/interface wireless find] do={",
    "      :local wname [/interface wireless get $w name]",
    "      :if ([:len [/interface bridge port find where interface=$wname]] = 0) do={",
    "        /interface bridge port add bridge=$targetBridge interface=$wname",
    "      }",
    "    }",
    "  } on-error={}",
    "",
    "  # 4. GATEWAY IP & DHCP POOL",
    "  :local ipList [/ip address find where interface=$targetBridge]",
    "  :if ([:len $ipList] > 0) do={",
    "    :local cidr [/ip address get [:pick $ipList 0] address]",
    '    :set hotspotGateway [:pick $cidr 0 [:find $cidr "/"]]',
    "  } else={",
    '    :set hotspotGateway "10.5.50.1"',
    "    /ip address add address=10.5.50.1/24 interface=$targetBridge network=10.5.50.0",
    "  }",
    "  :local dhcpList [/ip dhcp-server find where interface=$targetBridge]",
    "  :if ([:len $dhcpList] > 0) do={",
    "    :set hotspotPool [/ip dhcp-server get [:pick $dhcpList 0] address-pool]",
    "  } else={",
    '    :set hotspotPool "bandospot-pool"',
    "    :if ([:len [/ip pool find where name=$hotspotPool]] = 0) do={",
    "      /ip pool add name=$hotspotPool ranges=10.5.50.2-10.5.50.254",
    "    }",
    '    /ip dhcp-server add name="bandospot-dhcp" interface=$targetBridge address-pool=$hotspotPool lease-time=1h disabled=no',
    "    :if ([:len [/ip dhcp-server network find where gateway=$hotspotGateway]] = 0) do={",
    "      /ip dhcp-server network add address=10.5.50.0/24 gateway=$hotspotGateway dns-server=$hotspotGateway",
    "    }",
    "  }",
    "",
    "  # 5. DNS & NAT",
    "  /ip dns set servers=8.8.8.8,1.1.1.1 allow-remote-requests=yes",
    '  /ip dns static remove [find where name="wifi.bandospot.net"]',
    '  /ip dns static add name="wifi.bandospot.net" address=$hotspotGateway',
    "  :if ([:len [/ip firewall nat find where chain=srcnat action=masquerade]] = 0) do={",
    '    /ip firewall nat add chain=srcnat action=masquerade comment="BandoSpot Masquerade"',
    "  }",
    '  :if ([:len [/ip firewall nat find where comment="BandoSpot DNS Redirect"]] = 0) do={',
    '    /ip firewall nat add chain=dstnat protocol=udp dst-port=53 action=redirect to-ports=53 comment="BandoSpot DNS Redirect"',
    '    /ip firewall nat add chain=dstnat protocol=tcp dst-port=53 action=redirect to-ports=53 comment="BandoSpot DNS Redirect"',
    "  }",
    "",
    "  # 6. RADIUS CLIENT (RouterOS v6 & v7 Safe)",
    ...removeByComment("/radius", `BandoSpot ${site.nasIdentifier}`),
    `  /radius add address=${address} secret=${secret} service=hotspot authentication-port=1812 accounting-port=1813 timeout=3s comment=${radiusComment}`,
    "  :do {",
    '    [:parse "/radius set [find] require-message-auth=no"]',
    "  } on-error={}",
    "",
    "  # 7. HOTSPOT PROFILE & SERVER",
    '  :if ([:len [/file find where name="flash/hotspot"]] > 0) do={',
    '    :set hsDir "flash/hotspot"',
    "  }",
    `  /ip hotspot remove [find where name=${serverName}]`,
    `  /ip hotspot profile remove [find where name=${profile}]`,
    `  /ip hotspot profile add name=${profile} hotspot-address=$hotspotGateway dns-name="wifi.bandospot.net" http-cookie-lifetime=1d use-radius=yes radius-accounting=yes radius-interim-update=30s login-by=${loginBy} mac-auth-mode=mac-as-username-and-password html-directory=$hsDir`,
    `  /ip hotspot add name=${serverName} interface=$targetBridge address-pool=$hotspotPool profile=${profile} idle-timeout=none disabled=no`,
    "",
    "  # 8. WALLED GARDEN (BANDOSPOT & SNIPPE - EXACT HOSTS + HTTPS)",
  ];

  for (const host of WALLED_GARDEN_HOSTS) {
    const comment = `BandoSpot walled-garden ${host}`;
    lines.push(
      ...removeByComment("/ip hotspot walled-garden", comment),
      `  /ip hotspot walled-garden add dst-host=${rosQuote(host)} action=allow comment=${rosQuote(comment)}`,
      ...removeByComment("/ip hotspot walled-garden ip", comment),
      `  :do { /ip hotspot walled-garden ip add action=accept dst-host=${rosQuote(host)} dst-port=443 protocol=tcp comment=${rosQuote(comment)} } on-error={}`,
    );
  }

  if (rawRadiusIp && rawRadiusIp !== "0.0.0.0") {
    const serverWgComment = `BandoSpot RADIUS Server ${rawRadiusIp}`;
    lines.push(
      ...removeByComment("/ip hotspot walled-garden ip", serverWgComment),
      `  /ip hotspot walled-garden ip add action=accept dst-address=${address} comment=${rosQuote(serverWgComment)}`,
    );
  }

  lines.push(
    "",
    "  # 9. TTL=1 ANTI-SHARING",
    ...removeByComment("/ip firewall mangle", MIKROTIK_TTL_COMMENT),
  );
  if (site.ttlProtection) {
    lines.push(
      "  :do {",
      `    /ip firewall mangle add chain=postrouting out-interface=$targetBridge action=change-ttl new-ttl=set:1 passthrough=yes comment=${rosQuote(MIKROTIK_TTL_COMMENT)}`,
      "  } on-error={}",
    );
  }

  if (site.id) {
    const loginUrl = `${portalBaseUrl()}/api/portal/${encodeURIComponent(site.id)}/login-html`;
    lines.push(
      "",
      "  # 10. AUTO-DOWNLOAD CAPTIVE PORTAL login.html",
      "  :delay 2s",
      "  :do {",
      `    /tool fetch url=${rosQuote(loginUrl)} mode=https check-certificate=no dst-path=($hsDir . "/login.html")`,
      '    :put "=== login.html DOWNLOADED SUCCESSFULLY ==="',
      "  } on-error={",
      '    :put "WARNING: Could not download login.html automatically. Ensure ether1 has internet or upload login.html manually."',
      "  }",
    );
  }

  lines.push(
    "",
    "  # 11. LIVE TELEMETRY SCHEDULER (Speed & Distance every 15s)",
    `  :local telemetryUrl ${rosQuote(`${portalBaseUrl()}/api/sites/${encodeURIComponent(site.nasIdentifier)}/telemetry`)}`,
    `  :local telemetryHeader ${rosQuote(`x-radius-secret: ${effectiveSecret}`)}`,
    "  :local scriptBody \":do {\\r\\n  :local json \\\"{\\\\\\\"clients\\\\\\\":[\\\";\\r\\n  :local first true;\\r\\n  :foreach a in=[/ip hotspot active find] do={\\r\\n    :local mac [/ip hotspot active get $a mac-address];\\r\\n    :local ip [/ip hotspot active get $a address];\\r\\n    :local bin [/ip hotspot active get $a bytes-in];\\r\\n    :local bout [/ip hotspot active get $a bytes-out];\\r\\n    :local sig \\\"null\\\";\\r\\n    :local reg [/interface wireless registration-table find where mac-address=$mac];\\r\\n    :if ([:len $reg] > 0) do={\\r\\n      :local r0 [:pick $reg 0]; :local iface [/interface wireless registration-table get $r0 interface]; :if ([:find $iface \"2\"] != nil || [:find $iface \"wlan1\"] != nil) do={ :set band \"\\\"2.4G\\\"\"; } else={ :set band \"\\\"5G\\\"\"; }; :local rawSig [/interface wireless registration-table get $r0 signal-strength];\\r\\n      :local atPos [:find $rawSig \\\"@\\\"];\\r\\n      :if ($atPos != nil) do={ :set rawSig [:pick $rawSig 0 $atPos]; }\\r\\n      :local dbmPos [:find $rawSig \\\"dBm\\\"];\\r\\n      :if ($dbmPos != nil) do={ :set rawSig [:pick $rawSig 0 $dbmPos]; }\\r\\n      :if ([:len $rawSig] > 0) do={ :set sig $rawSig; }\\r\\n    }\\r\\n    :if (!$first) do={ :set json ($json . \\\",\\\"); }\\r\\n    :set first false;\\r\\n    :set json ($json . \\\"{\\\\\\\"mac\\\\\\\":\\\\\\\"\\\" . $mac . \\\"\\\\\\\",\\\\\\\"ip\\\\\\\":\\\\\\\"\\\" . $ip . \\\"\\\\\\\",\\\\\\\"bytesIn\\\\\\\":\\\" . $bin . \\\",\\\\\\\"bytesOut\\\\\\\":\\\" . $bout . \\\",\\\\\\\"signalDbm\\\\\\\":\\\" . $sig . \\\"}\\\");\\r\\n  }\\r\\n  :set json ($json . \\\"]}\\\");\\r\\n  /tool fetch url=\\\"$telemetryUrl\\\" mode=https check-certificate=no http-method=post http-header-field=\\\"$telemetryHeader,Content-Type: application/json\\\" http-data=$json output=none;\\r\\n} on-error={}\"",
    "  /system scheduler remove [find where name=\"bandospot-telemetry\"]",
    "  /system scheduler add name=\"bandospot-telemetry\" interval=15s on-event=$scriptBody disabled=no",
    "",
    "  :if ([:len [/ip firewall mangle find where comment=\"BandoSpot MSS Clamp\"]] = 0) do={",
    "    /ip firewall mangle add chain=forward protocol=tcp tcp-flags=syn action=change-mss new-mss=clamp-to-pmtu comment=\"BandoSpot MSS Clamp\"",
    "  }",
    "  /ip dns cache flush",
    `  :put "=== BANDOSPOT SETUP COMPLETE FOR ${site.name} ==="`,
    "}",
  );

  return `${lines.join("\n")}\n`;
}

export function buildHotspotLoginHtml(siteId: string) {
  const base = portalBaseUrl();
  const portalUrl = `${base}/portal/${encodeURIComponent(siteId)}?mac=$(mac)&ip=$(ip)&link-login=$(link-login-only)&link-orig=$(link-orig)&error=$(error)&chap-id=$(chap-id)&chap-challenge=$(chap-challenge)`;
  const href = portalUrl.replace(/&/g, "&amp;");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>BandoSpot Wi-Fi</title>
  <meta http-equiv="refresh" content="0; url=${href}">
  <meta http-equiv="pragma" content="no-cache">
  <meta http-equiv="expires" content="-1">
  <style>
    body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #10231f; color: #f4f1ea; font-family: sans-serif; text-align: center; padding: 24px; }
    .card { max-width: 360px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); border-radius: 16px; padding: 28px 24px; }
    .btn { display: inline-block; margin-top: 16px; background: #e8a317; color: #10231f; font-weight: 700; text-decoration: none; padding: 12px 22px; border-radius: 10px; }
  </style>
  <script>window.location.replace("${portalUrl}");</script>
</head>
<body>
  <div class="card">
    <h2 style="margin:0 0 8px;font-size:20px;">BandoSpot Wi-Fi</h2>
    <p style="margin:0;opacity:0.8;font-size:14px;">Inakuunganisha na ukurasa wa vifurushi...</p>
    <a class="btn" href="${href}">Fungua Ukurasa wa Malipo</a>
  </div>
</body>
</html>
`;
}