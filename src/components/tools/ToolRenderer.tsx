"use client";

import { ApplicationMaker, BiodataMaker, ResumeMaker } from "./DocMaker";
import { CardMaker } from "./CardMaker";
import { DocumentCrop } from "./DocumentCrop";
import { DeletePdfPages, ImageConvert, ImagesToPdf, MergePdf, PdfToJpg } from "./FileTools";
import { FontConverter } from "./FontConverter";
import { PassportStudio } from "./PassportStudio";
import { JointPhoto, PhotoPrint, PhotoResize, RemoveBackground } from "./PhotoTools";

export function ToolRenderer({ slug }: { slug: string }) {
  switch (slug) {
    case "document-crop":
      return <DocumentCrop key={slug} />;
    case "id-card-print":
      return <DocumentCrop key={slug} initialMode="id" />;
    case "passport-photo":
      return <PassportStudio key={slug} />;
    case "notary-photo":
      return <PassportStudio key={slug} notary />;
    case "remove-background":
      return <RemoveBackground />;
    case "photo-resize":
      return <PhotoResize />;
    case "joint-photo":
      return <JointPhoto />;
    case "a4-photo-print":
      return <PhotoPrint key={slug} preset="a4" />;
    case "4x6-photo-print":
      return <PhotoPrint key={slug} preset="4x6" />;
    case "4x6-on-a4":
      return <PhotoPrint key={slug} preset="4x6-on-a4" />;
    case "9-photos-a4":
      return <PhotoPrint key={slug} preset="9-on-a4" />;
    case "jpg-to-pdf":
      return <ImagesToPdf key={slug} accept="image/jpeg,image/png,image/webp" />;
    case "png-to-pdf":
      return <ImagesToPdf key={slug} accept="image/png" />;
    case "pdf-to-jpg":
      return <PdfToJpg />;
    case "merge-pdf":
      return <MergePdf />;
    case "delete-pdf-pages":
      return <DeletePdfPages />;
    case "image-compressor":
      return <ImageConvert key={slug} kind="compress" />;
    case "jpg-to-png":
      return <ImageConvert key={slug} kind="jpg-to-png" />;
    case "png-to-jpg":
      return <ImageConvert key={slug} kind="png-to-jpg" />;
    case "resume-maker":
      return <ResumeMaker />;
    case "marriage-biodata":
      return <BiodataMaker />;
    case "application-maker":
      return <ApplicationMaker />;
    case "font-converter":
      return <FontConverter />;
    case "id-card-maker":
      return <CardMaker key={slug} kind="id" />;
    case "visiting-card":
      return <CardMaker key={slug} kind="visiting" />;
    case "shop-poster":
      return <CardMaker key={slug} kind="poster" />;
    case "marriage-card":
      return <CardMaker key={slug} kind="invite" />;
    default:
      return null;
  }
}
