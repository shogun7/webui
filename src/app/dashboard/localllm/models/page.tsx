import PageContainer from '@/components/layout/page-container';
import { LocalllmModelsPage } from '@/features/localllm/components/models-page';

export const metadata = {
  title: 'Dashboard: Local LLM Models'
};

export default function Page() {
  return (
    <PageContainer
      pageTitle='Local LLM models'
      pageDescription='Download the same Hugging Face artifacts as Pocket LLM, or pull Ollama tags for local inference.'
    >
      <LocalllmModelsPage />
    </PageContainer>
  );
}
