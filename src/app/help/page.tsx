import { Page } from "@/components/Page";
import { FAQ } from "@/lib/content";

export const metadata = { title: "Help & FAQ" };

export default function HelpPage() {
  return (
    <Page narrow title="Help & FAQ">
      <div className="space-y-3">
        {FAQ.map(([q, a]) => (
          <details key={q} className="card !p-4">
            <summary className="cursor-pointer font-bold">{q}</summary>
            <p className="mt-2 text-sm text-ink/70">{a}</p>
          </details>
        ))}
      </div>
    </Page>
  );
}
