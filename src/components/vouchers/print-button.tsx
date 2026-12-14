"use client";

import { useLocale } from "@/components/locale-provider";
import { Button } from "@/components/ui/button";
import { ui } from "@/lib/ui-copy";

export function PrintButton() {
  return (
    <Button type="button" onClick={() => window.print()}>
      {ui(useLocale()).dash.printButton}
    </Button>
  );
}
