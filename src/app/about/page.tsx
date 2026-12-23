import { Page } from "@/components/Page";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "About" };

export default async function AboutPage() {
  const { shopName } = await getSettings();
  return (
    <Page narrow title={`About ${shopName}`}>
      <div className="card space-y-4 leading-relaxed">
        <p>
          {shopName} is a local service centre that helps with online forms, printing, photographs and documents. This website brings the everyday counter tools into one
          place for our customers, students and job applicants.
        </p>
        <p>You can straighten document photos, prepare passport size photos, convert and merge PDFs, make a resume, practise mock tests and send files for printing.</p>
        <p>
          We are a privately operated centre. This website does not issue, approve or verify any government document. Always confirm official information on the concerned
          government website.
        </p>
        <p>Automated tools can make mistakes. Please check the crop, text, size and background before printing or submitting a file.</p>
      </div>
    </Page>
  );
}
