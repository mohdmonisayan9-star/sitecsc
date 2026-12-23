import { Page } from "@/components/Page";

export const metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <Page narrow title="Terms of Service">
      <ul className="card list-disc space-y-2 pl-9 text-sm">
        <li>Upload or process only files that you own or are authorised to use.</li>
        <li>Do not use these tools to forge, alter or misrepresent any identity or official document.</li>
        <li>Check every output before printing or submitting it. Acceptance of a photo or document is decided by the receiving organisation.</li>
        <li>Service charges are payable to the centre. Government fees are separate.</li>
        <li>Unlawful or objectionable material will not be printed.</li>
        <li>Tools and availability may change without notice.</li>
      </ul>
    </Page>
  );
}
