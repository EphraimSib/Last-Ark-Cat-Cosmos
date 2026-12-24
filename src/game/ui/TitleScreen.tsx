interface TitleScreenProps {
  saveExists: boolean;
  onStartNew: () => void;
  onContinue: () => void;
}

export function TitleScreen({
  saveExists,
  onStartNew,
  onContinue,
}: TitleScreenProps) {
  return (
    <div className="ui-title fixed inset-0 z-30 flex items-center justify-center overflow-hidden bg-[#08101f]">
      {/* Attached retro pixel cockpit backdrop */}
      <img
        src="/assets/aistudio/da6f353375b579e44a009b1b3845aa1b_606a5e51.gif"
        alt="Ark-7 starship cockpit viewport"
        className="pixel-gif absolute inset-0 h-full w-full object-cover opacity-55"
        referrerPolicy="no-referrer"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#060c18] via-[#091429]/75 to-[#060c18]/85" />

      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center px-6 text-center safe-top safe-bottom">
        {/* Companion emblem using the attached icon */}
        <div className="mb-5 h-20 w-20 overflow-hidden rounded-xl border-2 border-[#f5a623]/75 bg-[#0d1a33] shadow-2xl">
          <img
            src="/assets/aistudio/da6f353375b579e44a009b1b3845aa1b_606a5e51.gif"
            alt="Last Ark icon"
            className="pixel-gif h-full w-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>

        {/* Bespoke inline SVG title lockup */}
        <svg
          viewBox="0 0 560 112"
          className="mb-3 w-full max-w-[490px]"
          aria-label="Last Ark: Cat and Cosmos"
        >
          <text
            x="280"
            y="62"
            textAnchor="middle"
            fill="#eef4fc"
            fontFamily="Archivo, system-ui, sans-serif"
            fontWeight="800"
            fontSize="60"
            letterSpacing="6"
          >
            LAST ARK
          </text>
          <line x1="110" y1="78" x2="450" y2="78" stroke="#f5a623" strokeWidth="2.5" />
          <text
            x="280"
            y="102"
            textAnchor="middle"
            fill="#93c5fd"
            fontFamily="IBM Plex Mono, monospace"
            fontWeight="600"
            fontSize="16"
            letterSpacing="5"
          >
            CAT &amp; COSMOS
          </text>
        </svg>

        <p className="mb-8 max-w-md text-sm leading-relaxed text-[#c9d7ee] sm:text-base">
          Escape a dying Earth aboard Ark-7 with your companion cat Mochi. Scan
          alien worlds, expand your ship, and answer deep-space distress calls.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {saveExists ? (
            <>
              <button
                onClick={onContinue}
                className="cursor-pointer rounded-md bg-[#f5a623] px-7 py-3 text-sm font-bold tracking-wide text-[#08101f] transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap shrink-0"
              >
                Continue Voyage
              </button>
              <button
                onClick={onStartNew}
                className="cursor-pointer rounded-md border border-[#3b5d99] bg-[#0d1a33]/90 px-6 py-3 text-sm font-semibold text-[#eef4fc] transition-colors hover:bg-[#192f57] whitespace-nowrap shrink-0"
              >
                New Game
              </button>
            </>
          ) : (
            <button
              onClick={onStartNew}
              className="cursor-pointer rounded-md bg-[#f5a623] px-9 py-3.5 text-sm font-bold tracking-wide text-[#08101f] transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              Start Game
            </button>
          )}
        </div>

        <p className="mt-8 font-mono text-[11px] tracking-wider text-[#8fa9d1]">
          WASD / Joystick Move · F Fly Space · Space / Click Laser · Q Plasma · M Map · J Quests
        </p>
      </div>
    </div>
  );
}
