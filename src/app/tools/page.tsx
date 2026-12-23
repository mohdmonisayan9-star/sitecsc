import { Page } from "@/components/Page";
import { ToolGrid } from "@/components/ToolGrid";

export const metadata = { title: "All Tools" };

export default function ToolsPage() {
  return (
    <Page title="All tools" intro="Photo, document, PDF and design tools for everyday counter work.">
      <ToolGrid />
    </Page>
  );
}
