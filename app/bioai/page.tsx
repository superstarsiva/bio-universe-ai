import { BioWorkspace } from '@/components/bio-workspace';
import { isLocalAI } from '@/lib/local-ai';
import { isOnlinePreview } from '@/lib/preview-mode';
export const metadata = { title: 'BioAI — Your biology exploration space' };
export default async function BioAIPage({
  searchParams,
}: {
  searchParams: Promise<{ tool?: string }>;
}) {
  const params = await searchParams;
  return (
    <BioWorkspace
      localMode={isLocalAI()}
      previewMode={isOnlinePreview()}
      initialTool={params.tool === 'microscope' ? 'microscope' : 'chat'}
    />
  );
}
