import GiftClient from "@/components/GiftClient";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <GiftClient giftId={(await params).id} />;
}
