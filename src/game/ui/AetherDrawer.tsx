import { AiSettings, loadAi, saveAi, speak } from '../ai/online';
import React, { useEffect, useRef, useState } from 'react';
import { Send, X } from 'lucide-react';
import { AetherQuickAction } from '../ai/aether';
import { ChatMessage } from '../types';

interface AetherDrawerProps {
  open: boolean;
  messages: ChatMessage[];
  onClose: () => void;
  onQuickAction: (action: AetherQuickAction) => void;
  onSendMessage: (text: string) => void;
}

const QUICK_ACTIONS: { id: AetherQuickAction; label: string }[] = [
  { id: 'scan_planet', label: 'Scan Planet' },
  { id: 'biome_risks', label: 'Biome Risks' },
  { id: 'botany_notes', label: 'Botany Notes' },
  { id: 'alien_threat', label: 'Alien Threat' },
  { id: 'ship_diagnostics', label: 'Ship Diagnostics' },
];

export function AetherDrawer({
  open,
  messages,
  onClose,
  onQuickAction,
  onSendMessage,
}: AetherDrawerProps) {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  const [ai, setAi] = React.useState(loadAi);
  const [setup, setSetup] = React.useState(false);
  const update = (patch: Partial<AiSettings>) => {
    const next = { ...ai, ...patch };
    setAi(next);
    saveAi(next);
  };

  if (!open) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSendMessage(input);
    setInput('');
  };

  return (
    <div className="ui-drawer fixed inset-y-0 right-0 z-30 flex w-full max-w-sm flex-col border-l border-[#3b5d99] bg-[#0a1428] shadow-2xl safe-top safe-bottom">
      <div className="flex items-center justify-between border-b border-[#254173] px-4 py-3">
        <div>
          <h2 className="font-display text-base font-bold text-[#eef4fc]">
            AETHER Ship AI
          </h2>
          <p className="font-mono text-[10px] text-[#34d399]">
            {ai.key ? 'Online AI when connected' : 'Offline mode'}
          </p>
        </div>
        <button
          onClick={onClose}
          className="cursor-pointer rounded border border-[#2f518f] p-1.5 text-[#c9d7ee] hover:bg-[#192f57]"
          aria-label="Close AETHER Drawer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex gap-3 px-4 py-2 text-xs text-[#c9d7ee]">
        <button onClick={() => setSetup(!setup)}>AI settings</button>
        <button onClick={() => update({ voice: !ai.voice })}>Voice: {ai.voice ? 'on' : 'off'}</button>
      </div>
      {setup && (
        <div className="flex flex-col gap-1.5 px-4 pb-2">
          {(['key', 'model', 'endpoint'] as const).map((name) => (
            <input
              key={name}
              type={name === 'key' ? 'password' : 'text'}
              value={ai[name]}
              placeholder={name === 'key' ? 'Paste your API key' : name}
              aria-label={name}
              onChange={(ev) => update({ [name]: ev.target.value.trim() })}
              className="rounded border border-[#2f518f] bg-[#07101f] px-2 py-1 text-xs text-[#eef4fc]"
            />
          ))}
        </div>
      )}

      {/* Required 5 quick-action buttons */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#254173] px-3 py-2.5">
        {QUICK_ACTIONS.map((qa) => (
          <button
            key={qa.id}
            onClick={() => onQuickAction(qa.id)}
            className="cursor-pointer rounded border border-[#2f518f] bg-[#122342] px-2.5 py-1.5 text-[11px] font-medium text-[#c9d7ee] hover:border-[#34d399] hover:text-[#eef4fc] whitespace-nowrap"
          >
            {qa.label}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="game-scroll min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`rounded-md px-3 py-2 text-xs leading-relaxed ${
              m.sender === 'aether'
                ? 'border border-[#254173] bg-[#0f1f3c] text-[#e2ecf9]'
                : 'ml-6 bg-[#1e3a6b] text-[#eef4fc]'
            }`}
          >
            <div className="mb-1 font-mono text-[10px] text-[#8fa9d1]">
              {m.sender === 'aether' ? 'AETHER' : 'Survivor'}
            </div>
            {m.text}
            {m.sender === 'aether' && (
              <button onClick={() => speak(m.text, true)} className="mt-1 block text-[11px] text-[#34d399]" aria-label="Play reply">
                ▶ Play voice
              </button>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {/* Free-text input */}
      <form
        onSubmit={submit}
        className="flex items-center gap-2 border-t border-[#254173] px-3 py-2.5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask: scan planet, fuel, cat, quests..."
          className="flex-1 rounded border border-[#2f518f] bg-[#07101f] px-3 py-2 text-xs text-[#eef4fc] placeholder:text-[#64748b] focus:border-[#34d399] focus:outline-none"
        />
        <button
          type="submit"
          className="cursor-pointer flex h-9 w-9 items-center justify-center rounded bg-[#34d399] text-[#08101f] hover:bg-[#2cc28b] shrink-0"
          aria-label="Send message to AETHER"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
