export type CashSale = {
  siteId: string;
  siteName: string;
  cashierId: string | null;
  cashierName: string;
  priceTzs: number;
};

export type OnlineSale = {
  siteId: string;
  siteName: string;
  amountTzs: number;
};

export type SalesMethod = "all" | "cash" | "online";

export type CashierRow = {
  cashierId: string;
  cashierName: string;
  siteName: string;
  vouchers: number;
  revenueTzs: number;
};

export type SiteRow = {
  siteId: string;
  siteName: string;
  revenueTzs: number;
  sales: number;
};

export function summarizeSales(input: { cash: CashSale[]; online: OnlineSale[]; method: SalesMethod }) {
  const cash = input.method === "online" ? [] : input.cash;
  const online = input.method === "cash" ? [] : input.online;
  const cashRevenue = cash.reduce((sum, sale) => sum + sale.priceTzs, 0);
  const onlineRevenue = online.reduce((sum, sale) => sum + sale.amountTzs, 0);

  const sites = new Map<string, SiteRow>();
  const addSite = (siteId: string, siteName: string, amount: number) => {
    const current = sites.get(siteId) ?? { siteId, siteName, revenueTzs: 0, sales: 0 };
    current.revenueTzs += amount;
    current.sales += 1;
    sites.set(siteId, current);
  };
  for (const sale of cash) addSite(sale.siteId, sale.siteName, sale.priceTzs);
  for (const sale of online) addSite(sale.siteId, sale.siteName, sale.amountTzs);

  const cashiers = new Map<string, CashierRow>();
  for (const sale of cash) {
    const cashierId = sale.cashierId ?? "staff";
    const key = `${cashierId}:${sale.siteId}`;
    const current = cashiers.get(key) ?? {
      cashierId,
      cashierName: sale.cashierName,
      siteName: sale.siteName,
      vouchers: 0,
      revenueTzs: 0,
    };
    current.vouchers += 1;
    current.revenueTzs += sale.priceTzs;
    cashiers.set(key, current);
  }

  return {
    totalTzs: cashRevenue + onlineRevenue,
    cashTzs: cashRevenue,
    onlineTzs: onlineRevenue,
    cashCount: cash.length,
    onlineCount: online.length,
    sites: [...sites.values()].sort((a, b) => b.revenueTzs - a.revenueTzs),
    cashiers: [...cashiers.values()].sort((a, b) => b.revenueTzs - a.revenueTzs),
  };
}
