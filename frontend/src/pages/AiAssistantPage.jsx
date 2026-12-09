import { useState } from 'react';
import { Sparkles, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { askGeneralAi, extractApiError } from '@/lib/api';

export default function AiAssistantPage() {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reply, setReply] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed) {
      setError('Please enter a prompt.');
      return;
    }

    setLoading(true);
    setError('');
    setReply('');

    try {
      const data = await askGeneralAi(trimmed);
      setReply(data.reply || '');
    } catch (err) {
      setError(extractApiError(err, 'Failed to get AI response.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-8">
      <div className="space-y-6">
        <div className="flex items-center gap-2.5 border-b border-[#e4ddd3] pb-5">
          <span className="flex size-8 items-center justify-center rounded-md bg-[#9a3412]/10 text-[#9a3412]">
            <Sparkles className="size-4" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1c1917]">
              AI Assistant
            </h1>
            <p className="text-sm text-[#6b655e]">
              Ask anything and get a simple AI response.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-md border border-[#e4ddd3] bg-white p-5"
        >
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask anything..."
            className="min-h-24 border-[#d6cec2] bg-white focus-visible:border-[#9a3412] focus-visible:ring-[#9a3412]/15"
          />

          {error && (
            <p role="alert" className="text-xs font-medium text-[#991b1b]">
              {error}
            </p>
          )}

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={loading}
              className="h-9 bg-[#9a3412] px-4 text-xs font-semibold text-[#faf8f5] hover:bg-[#7c2d12]"
            >
              <Send className="mr-1.5 size-3.5" />
              {loading ? 'Thinking...' : 'Ask AI'}
            </Button>
          </div>
        </form>

        {reply && (
          <section
            aria-label="AI response"
            className="rounded-md border border-[#e4ddd3] bg-white p-5"
          >
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#1c1917]">
              {reply}
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
