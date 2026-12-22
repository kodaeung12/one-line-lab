import Lab from '@/components/lab';
import { pageMeta } from '@/lib/metadata';
export const metadata = pageMeta('historical', true);
export default function Home() {
  return <Lab initialId="historical" />;
}
