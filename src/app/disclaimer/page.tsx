import { Page } from "@/components/Page";

export const metadata = { title: "Disclaimer" };

export default function DisclaimerPage() {
  return (
    <Page narrow title="Disclaimer">
      <div className="card space-y-3 text-sm">
        <p>This is a privately operated website. It is not an official government website and does not issue identity documents or certificates.</p>
        <p>Job notices, results and scheme information are shared for convenience. Verify every detail on the official source before acting.</p>
        <p>Scheme, department and product names belong to their respective owners.</p>
      </div>
    </Page>
  );
}
