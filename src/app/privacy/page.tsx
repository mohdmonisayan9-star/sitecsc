import { Page } from "@/components/Page";

export const metadata = { title: "Privacy Policy" };

const SECTIONS = [
  ["Editing tools", "Photo, document, PDF, font and design tools process your files inside your browser. Those files are not uploaded to our server."],
  ["AI background removal", "The AI model and its runtime are downloaded from Google and jsDelivr servers. Your photo is processed on your device and is not sent to them; they receive ordinary request data such as your IP address."],
  ["Send for print", "When you send a file for printing we store the file, your name, mobile number and print choices so the shop can complete the job. Files are removed after 7 days (removal runs when new files arrive). The shop owner can delete a job earlier on request."],
  ["Service requests", "Your name, mobile number and message are stored so that we can contact you about the request."],
  ["Cookies", "Only the shop owner's login uses a cookie. We do not use advertising or tracking cookies."],
  ["Sharing", "We do not sell your documents or personal information."],
];

export default function PrivacyPage() {
  return (
    <Page narrow title="Privacy Policy">
      <div className="card space-y-4">
        {SECTIONS.map(([title, text]) => (
          <section key={title}>
            <h2 className="font-bold">{title}</h2>
            <p className="text-sm text-ink/70">{text}</p>
          </section>
        ))}
      </div>
    </Page>
  );
}
