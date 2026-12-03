import { GeminiChatPanel } from '../components/GeminiChatPanel';

export function ChatPage() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-charcoal">MandiMitra AI Chatbot</h2>
        <p className="text-sm text-stone-600">
          Ask questions about live demo mandi rates, transport &amp; storage costs, or selling
          recommendations.
        </p>
      </div>
      <GeminiChatPanel />
    </div>
  );
}
