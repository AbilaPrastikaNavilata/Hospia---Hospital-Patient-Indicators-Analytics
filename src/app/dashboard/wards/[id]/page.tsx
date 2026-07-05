import WardDetailClient from "@/components/WardDetailClient";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function WardDetailPage({ params }: PageProps) {
  const { id } = await params;
  return <WardDetailClient wardId={id} />;
}
