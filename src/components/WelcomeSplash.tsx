import { useEffect, useState } from 'react';

interface WelcomeSplashProps {
  onEnter: () => void;
}

const FASHION_TEXT = 'FASHION';
const WELCOME_LINE_1 = 'Bem-vinda à';
const WELCOME_LINE_2 = 'GM Fashion';

type Phase = 'gm' | 'fashion' | 'line1' | 'line2' | 'shimmer' | 'ready';

export function WelcomeSplash({ onEnter }: WelcomeSplashProps) {
  const [phase, setPhase] = useState<Phase>('gm');
  const [gmVisible, setGmVisible] = useState(false);
  const [fashionText, setFashionText] = useState('');
  const [line1Text, setLine1Text] = useState('');
  const [line2Text, setLine2Text] = useState('');
  const [exiting, setExiting] = useState(false);

  // Lock body scroll while welcome presentation is visible
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Controlled typewriter sequence
  useEffect(() => {
    let cancelled = false;
    const timers: number[] = [];

    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        timers.push(id);
      });

    const typeString = async (
      fullText: string,
      setter: (val: string) => void,
      baseMs: number,
      jitterMs: number,
    ) => {
      for (let i = 1; i <= fullText.length; i += 1) {
        if (cancelled) return;
        setter(fullText.slice(0, i));
        const ch = fullText[i - 1];
        const delay = ch === ' ' ? baseMs * 1.15 : baseMs + Math.round(Math.random() * jitterMs);
        await wait(delay);
      }
    };

    const runSequence = async () => {
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reducedMotion) {
        setGmVisible(true);
        setFashionText(FASHION_TEXT);
        setLine1Text(WELCOME_LINE_1);
        setLine2Text(WELCOME_LINE_2);
        setPhase('ready');
        return;
      }

      // 1. GM monogram emerges
      await wait(220);
      if (cancelled) return;
      setGmVisible(true);
      await wait(950);
      if (cancelled) return;

      // 2. "FASHION" typed letter by letter
      setPhase('fashion');
      await typeString(FASHION_TEXT, setFashionText, 125, 35);
      if (cancelled) return;
      await wait(420);
      if (cancelled) return;

      // 3. "Bem-vinda à" typed letter by letter
      setPhase('line1');
      await typeString(WELCOME_LINE_1, setLine1Text, 80, 28);
      if (cancelled) return;
      await wait(220);
      if (cancelled) return;

      // 4. "GM Fashion" typed letter by letter
      setPhase('line2');
      await typeString(WELCOME_LINE_2, setLine2Text, 92, 30);
      if (cancelled) return;

      // 5. Pause + subtle golden shimmer sweep
      await wait(300);
      if (cancelled) return;
      setPhase('shimmer');
      await wait(1250);
      if (cancelled) return;

      // 6. Reveal "ENTRAR NA LOJA" button
      setPhase('ready');
    };

    void runSequence();

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const handleEnter = () => {
    if (exiting || phase !== 'ready') return;
    setExiting(true);
    window.setTimeout(() => {
      onEnter();
    }, 680);
  };

  const isShimmering = phase === 'shimmer' || phase === 'ready';
  const showLines = phase !== 'gm';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bem-vinda à GM Fashion"
      className={`fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#040404] transition-all duration-700 ease-out ${
        exiting ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Attached flyer used as the sumptuous black silk & metallic gold visual backdrop */}
      <img
        src="/assets/aistudio/Ecr__de_Boas-Vindas_GM_Fashion_a9685988.png"
        alt=""
        aria-hidden="true"
        loading="eager"
        className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-[1800ms] ease-out ${
          gmVisible ? 'opacity-85' : 'opacity-30'
        }`}
      />

      {/* Obsidian radial vignette keeps the silk edges & gold rim light visible while giving a clean black stage for live typing */}
      <div className="welcome-silk-mask absolute inset-0" aria-hidden="true" />

      {/* Subtle golden aura appearing gently after completion */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute h-[340px] w-[340px] sm:h-[480px] sm:w-[480px] rounded-full bg-[radial-gradient(circle,rgba(218,184,114,0.2)_0%,rgba(197,164,109,0.06)_42%,transparent_72%)] ${
          isShimmering ? 'welcome-gold-glow' : 'opacity-0'
        }`}
      />

      {/* Minimalist centered brand composition */}
      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center px-6 py-10 text-center">
        {/* 1. GM Monogram with delicate sweeping arc inspired by the flyer */}
        <div
          className={`relative flex flex-col items-center transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            gmVisible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-2 scale-95'
          }`}
        >
          <div className="relative inline-flex items-center justify-center">
            <span
              className={`font-serif-display font-semibold tracking-[0.02em] select-none leading-[0.82] text-[88px] sm:text-[124px] md:text-[148px] ${
                isShimmering ? 'welcome-gold-shimmer' : 'welcome-gold-foil'
              }`}
              style={{ filter: 'drop-shadow(0 8px 28px rgba(197, 164, 109, 0.24))' }}
            >
              GM
            </span>

            {/* Sweeping gold accent arc echoing the attached flyer */}
            <svg
              viewBox="0 0 260 110"
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-1000 ${
                gmVisible ? 'opacity-90' : 'opacity-0'
              }`}
            >
              <defs>
                <linearGradient id="gmArcGold" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#9e7b3f" stopOpacity="0" />
                  <stop offset="28%" stopColor="#d9b773" />
                  <stop offset="56%" stopColor="#fff0c0" />
                  <stop offset="85%" stopColor="#c5a46d" />
                  <stop offset="100%" stopColor="#9e7b3f" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M 18 96 Q 112 24 242 36"
                fill="none"
                stroke="url(#gmArcGold)"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        {/* 2. FASHION typed letter by letter flanked by subtle gold hairlines */}
        <div className="mt-4 sm:mt-5 flex w-full max-w-[440px] items-center justify-center gap-3 sm:gap-5 min-h-[28px]">
          <span
            aria-hidden="true"
            className={`h-px flex-1 bg-gradient-to-r from-transparent via-[#C5A46D]/65 to-[#E5C989] transition-transform duration-1000 origin-right ${
              showLines ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'
            }`}
          />
          <p
            aria-label="FASHION"
            className={`font-serif-display font-normal text-lg sm:text-2xl tracking-[0.42em] pl-[0.42em] whitespace-nowrap min-h-[1.3em] ${
              isShimmering ? 'welcome-gold-shimmer' : 'text-[#E0C387]'
            }`}
          >
            {fashionText}
            {phase === 'fashion' && (
              <span className="welcome-cursor ml-1 h-4 sm:h-5" aria-hidden="true" />
            )}
          </p>
          <span
            aria-hidden="true"
            className={`h-px flex-1 bg-gradient-to-l from-transparent via-[#C5A46D]/65 to-[#E5C989] transition-transform duration-1000 origin-left ${
              showLines ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'
            }`}
          />
        </div>

        {/* 3. Welcome message typed in real time */}
        <div className="mt-7 sm:mt-9 flex flex-col items-center space-y-1 min-h-[112px] sm:min-h-[138px]">
          <p
            aria-label="Bem-vinda à"
            className={`font-script-welcome text-[42px] sm:text-[58px] leading-[1.08] tracking-[0.01em] whitespace-nowrap ${
              isShimmering ? 'welcome-gold-shimmer' : 'text-[#EAD39C]'
            }`}
          >
            {line1Text}
            {phase === 'line1' && (
              <span className="welcome-cursor ml-1 h-7 sm:h-9" aria-hidden="true" />
            )}
          </p>

          <p
            aria-label="GM Fashion"
            className={`font-serif-display italic font-normal text-[34px] sm:text-[48px] leading-[1.06] tracking-[0.04em] whitespace-nowrap ${
              isShimmering ? 'welcome-gold-shimmer' : 'text-[#E5C989]'
            }`}
          >
            {line2Text}
            {phase === 'line2' && (
              <span className="welcome-cursor ml-1.5 h-6 sm:h-8" aria-hidden="true" />
            )}
          </p>
        </div>

        {/* Delicate diamond emblem divider echoing the flyer */}
        <div
          aria-hidden="true"
          className={`mt-5 sm:mt-7 flex w-48 sm:w-64 items-center justify-center gap-3 transition-opacity duration-1000 ${
            isShimmering ? 'opacity-90' : 'opacity-0'
          }`}
        >
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#C5A46D]/70" />
          <svg
            viewBox="0 0 24 20"
            className="h-4 w-4 text-[#E0C387] shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
          >
            <path d="M5 2h14l4 5.5L12 18 1 7.5 5 2Z" />
            <path d="M1 7.5h22M8 2l-1 5.5L12 18l5-10.5L16 2" />
          </svg>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#C5A46D]/70" />
        </div>

        {/* 4. Enter button appears smoothly strictly after animation finishes */}
        <div className="mt-9 sm:mt-11 min-h-[52px] flex items-center justify-center">
          {phase === 'ready' && (
            <button
              type="button"
              onClick={handleEnter}
              className="animate-welcome-enter group relative overflow-hidden border border-[#C5A46D]/80 bg-[#0A0908]/80 px-10 py-3.5 text-xs font-medium tracking-[0.26em] text-[#F1DBA5] backdrop-blur-sm transition-all duration-500 hover:border-[#F3DCA0] hover:bg-[#C5A46D] hover:text-[#0B0A09] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#F3DCA0] cursor-pointer"
            >
              <span className="relative z-10">ENTRAR NA LOJA</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
