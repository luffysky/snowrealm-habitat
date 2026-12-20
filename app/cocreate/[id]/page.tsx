import CocreateClient from "@/components/CocreateClient";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <CocreateClient inviteId={(await params).id} />;
}
