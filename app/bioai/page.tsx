import { BioWorkspace } from '@/components/bio-workspace';
export const metadata = { title: 'BioAI — Your biology exploration space' };
export default async function BioAIPage({
  searchParams,
}: {
  searchParams: Promise<{ tool?: string }>;
}) {
  const params = await searchParams;
  return (
    <BioWorkspace
      initialTool={params.tool === 'microscope' ? 'microscope' : 'chat'}
    />
  );
}
