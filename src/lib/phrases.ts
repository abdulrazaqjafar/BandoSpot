import type { Locale } from "@/lib/i18n";

const enToSw: Record<string, string> = {
  "Organization name must be at least 2 characters.": "Jina la shirika liwe na herufi 2 au zaidi.",
  "Your name must be at least 2 characters.": "Jina lako liwe na herufi 2 au zaidi.",
  "Enter a valid email.": "Weka barua pepe sahihi.",
  "Password must be at least 8 characters.": "Nenosiri liwe na herufi 8 au zaidi.",
  "Enter your password.": "Weka nenosiri.",
  "Enter your current password.": "Weka nenosiri la sasa.",
  "This site is offline until the subscription is paid.":
    "Site hii imezimwa hadi usajili ulipwe.",
  "Site name is required.": "Jina la site linahitajika.",
  "Location is required.": "Eneo linahitajika.",
  "Only MikroTik is available. Other vendors are coming soon.":
    "MikroTik pekee ndiyo inapatikana. Watengenezaji wengine wanakuja.",
  "Router model is required.": "Aina ya router inahitajika.",
  "Enter at least 1 recommended user.": "Weka angalau mtumiaji 1 anayependekezwa.",
  "Use a rate such as 2M or 512k.": "Tumia kasi kama 2M au 512k.",
  "Choose a site.": "Chagua site.",
  "Package name is required.": "Jina la kifurushi linahitajika.",
  "Enter a price of at least 100 TZS.": "Weka bei ya angalau TZS 100.",
  "Duration must be at least 5 minutes.": "Muda uwe angalau dakika 5.",
  "Choose a package.": "Chagua kifurushi.",
  "Choose 10, 50, or 100 vouchers.": "Chagua vocha 10, 50, au 100.",
  "Enter between 1 and 100 vouchers.": "Weka idadi kati ya 1 na 100.",
  "Name is required.": "Jina linahitajika.",
  "An account with this email already exists.": "Tayari kuna akaunti yenye barua pepe hii.",
  "The router did not send the device address.": "Router haijatuma anwani ya kifaa.",
  "Enter a 6-character voucher code.": "Weka namba ya vocha yenye herufi 6.",
  "This voucher is not on this site.": "Vocha hii haipatikani kwenye site hii.",
  "This voucher has expired.": "Muda wa vocha umeisha.",
  "This voucher has reached its device limit.": "Vocha hii imefikia idadi ya vifaa.",
  "Enter a Tanzanian number starting with 07 or 06.": "Weka namba ya Tanzania inayoanza na 07 au 06.",
  "Enter a Tanzanian phone number starting with 07 or 06.": "Weka namba ya simu ya Tanzania inayoanza na 07 au 06.",
  "This package is not on this site.": "Kifurushi hiki hakipo kwenye site hii.",
  "Mobile payments start at TZS 500.": "Malipo ya simu yanaanza TZS 500.",
  "Payment did not start. Try again.": "Malipo hayajaanza. Jaribu tena.",
  "The payment could not start. Try again.": "Malipo hayajaanza. Jaribu tena.",
  "The request is not valid.": "Ombi si sahihi.",
  "Choose a package and phone number.": "Chagua kifurushi na namba ya simu.",
  "Payment was not found.": "Malipo hayapatikani.",
  "Organization not found.": "Shirika halipatikani.",
  "Mobile money billing is not configured on this server yet.":
    "Malipo ya pesa ya simu hayajawekwa kwenye seva hii bado.",
  "Payment was not completed.": "Malipo hayajakamilika.",
  "Payment timed out. If you already paid, try again.": "Muda wa malipo umeisha. Kama umelipa, jaribu tena.",
};

export function localize(locale: Locale, text: string) {
  if (locale === "sw") return enToSw[text] ?? text;
  if (enToSw[text]) return text;
  const match = Object.entries(enToSw).find(([, value]) => value === text);
  return match?.[0] ?? text;
}
