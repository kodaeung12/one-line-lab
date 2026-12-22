import { ids, type Id } from '@/lib/lessons';
import Lab from '@/components/lab';
import { pageMeta } from '@/lib/metadata';
type Props = { params: Promise<{ id: Id }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return ids.map((id) => ({ id }));
}
export async function generateMetadata({ params }: Props) {
  return pageMeta((await params).id);
}
export default async function Case({ params }: Props) {
  return <Lab initialId={(await params).id} />;
}
