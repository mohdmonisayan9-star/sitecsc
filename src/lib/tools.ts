export type Category = "Photo" | "Document & Print" | "PDF & Image" | "Design & Typing";

export type Tool = {
  slug: string;
  title: string;
  hindi: string;
  description: string;
  category: Category;
  icon: string;
  popular?: boolean;
};

export const TOOLS: Tool[] = [
  { slug: "document-crop", title: "Document Auto Crop & Straighten", hindi: "टेढ़े डॉक्यूमेंट सीधे करें", description: "Fix tilted phone and WhatsApp photos with four-corner crop, then print ID cards, A4 pages or receipts.", category: "Document & Print", icon: "📐", popular: true },
  { slug: "passport-photo", title: "Passport Size Photo Maker", hindi: "पासपोर्ट फोटो", description: "Crop, change background and fill A4 or 4×6 sheets with many customers' photos.", category: "Photo", icon: "🪪", popular: true },
  { slug: "id-card-print", title: "ID / PVC Card Print", hindi: "आईडी कार्ड प्रिंट", description: "Crop front and back, keep true card size 85.6 × 54 mm and arrange on A4.", category: "Document & Print", icon: "💳", popular: true },
  { slug: "remove-background", title: "Remove Photo Background", hindi: "बैकग्राउंड हटाएँ", description: "Cut out people, signatures or logos and add white, blue or transparent background.", category: "Photo", icon: "✂️", popular: true },
  { slug: "photo-resize", title: "Photo Crop & Resize (KB)", hindi: "फोटो साइज़ / KB कम करें", description: "Exact pixels and maximum KB for exam and job form photo and signature uploads.", category: "Photo", icon: "📏", popular: true },
  { slug: "notary-photo", title: "Name & Date Photo (Notary)", hindi: "नाम-तारीख वाली फोटो", description: "Add name and date strip to photos for exam forms and affidavits.", category: "Photo", icon: "🗓️" },
  { slug: "joint-photo", title: "Joint Photo Maker", hindi: "जॉइंट फोटो", description: "Combine two portraits into one joint photograph for bank and scheme forms.", category: "Photo", icon: "👥" },
  { slug: "a4-photo-print", title: "A4 Photo Print", hindi: "A4 फोटो प्रिंट", description: "Fill a full A4 page with a photograph, fitted or cropped.", category: "Photo", icon: "🖼️" },
  { slug: "4x6-photo-print", title: "4×6 Photo Print", hindi: "4×6 फोटो", description: "Prepare postcard size photos for glossy 4×6 paper.", category: "Photo", icon: "📸" },
  { slug: "4x6-on-a4", title: "4×6 Photos on A4", hindi: "A4 पर 4×6", description: "Place two 4×6 photos on one A4 sheet to save paper.", category: "Photo", icon: "🧩" },
  { slug: "9-photos-a4", title: "9 Photos on A4", hindi: "एक पेज पर 9 फोटो", description: "Wallet size grid — nine photos on a single A4 page.", category: "Photo", icon: "🔢" },
  { slug: "jpg-to-pdf", title: "JPG to PDF", hindi: "फोटो से PDF", description: "Turn one or many images into a single PDF in the order you choose.", category: "PDF & Image", icon: "📄", popular: true },
  { slug: "png-to-pdf", title: "PNG to PDF", hindi: "PNG से PDF", description: "Convert PNG screenshots and scans into a PDF file.", category: "PDF & Image", icon: "🗂️" },
  { slug: "pdf-to-jpg", title: "PDF to JPG", hindi: "PDF से फोटो", description: "Export every PDF page as a sharp JPG image.", category: "PDF & Image", icon: "🌄" },
  { slug: "merge-pdf", title: "Merge PDF", hindi: "PDF जोड़ें", description: "Combine several PDF files into one document.", category: "PDF & Image", icon: "🔗", popular: true },
  { slug: "delete-pdf-pages", title: "Delete PDF Pages", hindi: "PDF पेज हटाएँ", description: "See every page and remove the ones you do not need.", category: "PDF & Image", icon: "🗑️" },
  { slug: "image-compressor", title: "Image Compressor", hindi: "इमेज कंप्रेस", description: "Make photos smaller for upload and WhatsApp.", category: "PDF & Image", icon: "🗜️" },
  { slug: "jpg-to-png", title: "JPG to PNG", hindi: "JPG से PNG", description: "Convert JPG images to PNG format.", category: "PDF & Image", icon: "🔁" },
  { slug: "png-to-jpg", title: "PNG to JPG", hindi: "PNG से JPG", description: "Convert PNG images to JPG format.", category: "PDF & Image", icon: "🔄" },
  { slug: "resume-maker", title: "Resume / CV Maker", hindi: "रिज़्यूम बनाएँ", description: "Clean A4 resume with photo and colour themes. Print or save as PDF.", category: "Design & Typing", icon: "📝", popular: true },
  { slug: "marriage-biodata", title: "Marriage Biodata Maker", hindi: "शादी का बायोडाटा", description: "Family and personal details in an elegant printable biodata.", category: "Design & Typing", icon: "💐" },
  { slug: "application-maker", title: "Application / Letter Maker", hindi: "प्रार्थना पत्र", description: "Ready formats for job, leave, bank and school applications in Hindi or English.", category: "Design & Typing", icon: "✉️" },
  { slug: "font-converter", title: "Krutidev ⇄ Unicode Converter", hindi: "फॉन्ट कन्वर्टर", description: "Convert Hindi typing between Unicode (Mangal) and Kruti Dev.", category: "Design & Typing", icon: "अ" },
  { slug: "id-card-maker", title: "Staff / Student ID Maker", hindi: "पहचान पत्र बनाएँ", description: "Design school, coaching or shop ID cards with photo.", category: "Design & Typing", icon: "🎫" },
  { slug: "visiting-card", title: "Visiting Card Maker", hindi: "विज़िटिंग कार्ड", description: "Design a business card and print ten on one A4 sheet.", category: "Design & Typing", icon: "📇" },
  { slug: "shop-poster", title: "Shop Poster Maker", hindi: "दुकान का पोस्टर", description: "A4 promotion poster for your shop, offers and services.", category: "Design & Typing", icon: "📣" },
  { slug: "marriage-card", title: "Invitation Card Maker", hindi: "निमंत्रण कार्ड", description: "Simple wedding and function invitation on A5 paper.", category: "Design & Typing", icon: "🎉" },
];

export const CATEGORIES: Category[] = ["Photo", "Document & Print", "PDF & Image", "Design & Typing"];

export function findTool(slug: string) {
  return TOOLS.find((t) => t.slug === slug);
}
