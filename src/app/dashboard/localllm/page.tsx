import PageContainer from '@/components/layout/page-container';
import { LocalllmChatPage } from '@/features/localllm/components/chat-page';

export const metadata = {
  title: 'Dashboard: Local LLM'
};

export default function Page() {
  return (
    <PageContainer
      pageTitle='Local LLM'
      pageDescription='On-device style chat with Pocket LLM model catalog, downloads, and Ollama/WebLLM backends.'
    >
      <div className='flex min-h-[calc(100vh-12rem)] flex-1 flex-col'>
        <LocalllmChatPage />
      </div>
    </PageContainer>
  );
}
