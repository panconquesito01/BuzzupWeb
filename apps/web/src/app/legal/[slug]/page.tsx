import { notFound } from "next/navigation";
import { catalog } from "@/lib/legal-catalog";
import { LegalDocumentView } from "@/components/legal/legal-document-view";
export default async function LegalDocument({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!catalog.documents.some((d) => d.slug === slug)) notFound();
  return <LegalDocumentView slug={slug} />;
}
