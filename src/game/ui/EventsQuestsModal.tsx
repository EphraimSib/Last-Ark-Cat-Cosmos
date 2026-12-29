import { AlertTriangle, CheckCircle2, Radio, Sparkles, X } from 'lucide-react';
import { GameSnapshot } from '../types';

interface EventsQuestsModalProps {
  snap: GameSnapshot;
  onClose: () => void;
  onResolveChoice: (choiceId: string) => void;
  onClaimQuest: (questId: string) => void;
  onScanAnomaly: () => void;
}

export function EventsQuestsModal({
  snap,
  onClose,
  onResolveChoice,
  onClaimQuest,
  onScanAnomaly,
}: EventsQuestsModalProps) {
  const { activeEvent, quests, eventHistory } = snap.eventState;

  return (
    <div className="ui-modal fixed inset-0 z-30 flex items-center justify-center bg-[#060c18]/80 p-3 safe-top safe-bottom">
      <div className="flex max-h-[88%] min-h-0 w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-[#3b5d99] bg-[#0b172e] shadow-2xl">
        <div className="flex shrink-0 items-center justify-between border-b border-[#254173] px-4 py-3">
          <div className="min-w-0 pr-2">
            <h2 className="font-display truncate text-lg font-bold text-[#eef4fc]">
              Comms, Anomalies &amp; Quests
            </h2>
            <p className="truncate text-xs text-[#8fa9d1]">
              Distress calls, deep-space encounters, and multi-stage missions
            </p>
          </div>
          <button
            onClick={onClose}
            className="shrink-0 cursor-pointer rounded border border-[#2f518f] p-1.5 text-[#c9d7ee] hover:bg-[#192f57]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="game-scroll min-h-0 flex-1 space-y-5 p-4">
          {/* Active Space Anomaly / Distress Call */}
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[#eef4fc]">
                Active Signal
              </h3>
              {!activeEvent && (
                <button
                  onClick={onScanAnomaly}
                  className="cursor-pointer flex items-center gap-1.5 rounded border border-[#f5a623]/70 bg-[#f5a623]/15 px-3 py-1 text-xs font-semibold text-[#fcd34d] hover:bg-[#f5a623]/25"
                >
                  <Radio className="h-3.5 w-3.5" />
                  Scan Deep Space
                </button>
              )}
            </div>

            {activeEvent ? (
              <div className="rounded-md border border-[#f5a623]/70 bg-[#14203b] p-4">
                <div className="mb-1 flex items-center gap-2 text-xs text-[#fcd34d]">
                  {activeEvent.kind === 'distress' ? (
                    <Radio className="h-4 w-4" />
                  ) : (
                    <AlertTriangle className="h-4 w-4" />
                  )}
                  <span className="font-mono font-semibold">
                    {activeEvent.kind === 'distress'
                      ? 'Distress Call'
                      : 'Space Anomaly'}
                  </span>
                  <span className="text-[#8fa9d1]">· {activeEvent.sourceName}</span>
                </div>
                <h4 className="mb-1.5 font-display text-base font-bold text-[#eef4fc]">
                  {activeEvent.title}
                </h4>
                <p className="mb-4 text-xs leading-relaxed text-[#c9d7ee]">
                  {activeEvent.summary}
                </p>

                <div className="space-y-2">
                  {activeEvent.choices.map((ch) => {
                    const cantAfford = Boolean(
                      (ch.cost?.fuel && snap.fuel < ch.cost.fuel) ||
                        (ch.cost?.ore && snap.resources.ore < ch.cost.ore) ||
                        (ch.cost?.crystal &&
                          snap.resources.crystal < ch.cost.crystal) ||
                        (ch.cost?.shard && snap.resources.shard < ch.cost.shard)
                    );
                    return (
                      <button
                        key={ch.id}
                        disabled={cantAfford}
                        onClick={() => onResolveChoice(ch.id)}
                        className={`w-full cursor-pointer rounded border px-3 py-2.5 text-left transition-colors ${
                          cantAfford
                            ? 'cursor-not-allowed border-[#254173] bg-[#0c1629] opacity-55'
                            : 'border-[#3b5d99] bg-[#0d1c38] hover:border-[#f5a623] hover:bg-[#192f57]'
                        }`}
                      >
                        <div className="text-xs font-bold text-[#eef4fc]">
                          {ch.label}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-[#93c5fd]">
                          {ch.hint}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="rounded-md border border-[#254173] bg-[#0f1c36] p-3 text-xs text-[#8fa9d1]">
                No unresolved anomaly detected. Warp to another planet or press
                &quot;Scan Deep Space&quot; to intercept nearby signals.
              </div>
            )}
          </section>

          {/* Multi-Stage Exploratory Missions */}
          <section>
            <h3 className="mb-2 font-display text-sm font-bold text-[#eef4fc]">
              Exploratory Missions
            </h3>
            <div className="space-y-3">
              {quests.map((q) => {
                const currentStage = q.stages[q.currentStageIndex];
                const isReady = q.status === 'ready_to_claim';
                const isDone = q.status === 'completed';

                return (
                  <div
                    key={q.id}
                    className={`rounded-md border p-3.5 ${
                      isReady
                        ? 'border-[#34d399] bg-[#0e2636]'
                        : isDone
                        ? 'border-[#1f365c] bg-[#0c1527] opacity-75'
                        : 'border-[#254173] bg-[#0f1c36]'
                    }`}
                  >
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-bold text-[#eef4fc]">
                        {q.title}
                      </div>
                      <span className="font-mono text-[10px] text-[#8fa9d1]">
                        {q.giver} ·{' '}
                        {isDone
                          ? 'Completed'
                          : isReady
                          ? 'Reward Ready'
                          : `Stage ${q.currentStageIndex + 1}/${q.stages.length}`}
                      </span>
                    </div>
                    <p className="mb-2.5 text-xs text-[#b5c7e3]">{q.summary}</p>

                    <div className="space-y-1.5">
                      {q.stages.map((st, idx) => {
                        const completed =
                          isDone || isReady || idx < q.currentStageIndex;
                        const active = !isDone && !isReady && idx === q.currentStageIndex;
                        return (
                          <div
                            key={st.id}
                            className={`flex items-center justify-between rounded px-2.5 py-1.5 text-xs ${
                              active
                                ? 'bg-[#172c54] text-[#eef4fc]'
                                : 'bg-[#0b1528] text-[#8fa9d1]'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              {completed ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#34d399] shrink-0" />
                              ) : (
                                <Sparkles className="h-3.5 w-3.5 text-[#60a5fa] shrink-0" />
                              )}
                              <span>
                                <strong>{st.title}:</strong> {st.description}
                              </span>
                            </div>
                            <span className="ml-2 font-mono text-[11px] tabular-nums shrink-0">
                              {st.progress}/{st.target}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Reward line & Claim button */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#254173] pt-2">
                      <div className="font-mono text-[10px] text-[#93c5fd]">
                        Reward:{' '}
                        {[
                          q.reward.ore ? `${q.reward.ore} Ore` : null,
                          q.reward.crystal ? `${q.reward.crystal} Crystal` : null,
                          q.reward.shard ? `${q.reward.shard} Shard` : null,
                          q.reward.seeds ? `${q.reward.seeds} Seeds` : null,
                          q.reward.fuel ? `${q.reward.fuel} Fuel` : null,
                          q.reward.hull ? `+${q.reward.hull} Hull` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                      {isReady && (
                        <button
                          onClick={() => onClaimQuest(q.id)}
                          className="cursor-pointer rounded bg-[#34d399] px-3 py-1.5 text-xs font-bold text-[#08101f] hover:bg-[#2cc28b]"
                        >
                          Claim Reward
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Encounter History */}
          {eventHistory.length > 0 && (
            <section>
              <h3 className="mb-2 font-display text-sm font-bold text-[#eef4fc]">
                Recent Encounter Log
              </h3>
              <div className="space-y-1.5">
                {eventHistory.slice(0, 5).map((h, i) => (
                  <div
                    key={`${h.id}-${i}`}
                    className="rounded border border-[#254173] bg-[#0b1528] p-2.5 text-xs"
                  >
                    <div className="font-semibold text-[#c9d7ee]">
                      {h.title}{' '}
                      <span className="font-mono text-[10px] text-[#8fa9d1]">
                        · {h.kind === 'distress' ? 'Distress' : 'Anomaly'}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[#8fa9d1]">{h.outcome}</div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
