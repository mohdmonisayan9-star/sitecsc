import { Page } from "@/components/Page";
import { getSettings } from "@/lib/settings";
import { QuickPrintForm } from "./QuickPrintForm";

export const metadata = { title: "Send File for Print" };

export default async function QuickPrintPage() {
  const shop = await getSettings();
  return (
    <Page title="Send your file for print" intro="Upload from your phone and collect the printout at our counter. अपने फ़ोन से फ़ाइल भेजें और काउंटर से प्रिंट लें।">
      <QuickPrintForm upiId={shop.upiId} shopName={shop.shopName} bwRate={shop.bwRate} colorRate={shop.colorRate} />
    </Page>
  );
}
