import { useEffect, useState } from 'react';

interface WelcomeSplashProps {
  onEnter: () => void;
}

const FASHION_TEXT = 'FASHION';
const WELCOME_TEXT = 'Bem-vinda à GM Fashion';
const SLOGAN_TEXT = 'A TUA ELEGÂNCIA, A TUA ESSÊNCIA.';

type Phase = 'gm' | 'fashion' | 'welcome' | 'slogan' | 'ready';

export function WelcomeSplash({ onEnter }: WelcomeSplashProps) {
  const [phase, setPhase] = useState<Phase>('gm');
  const [gmVisible, setGmVisible] = useState(false);
  const [fashionLen, setFashionLen] = useState(0);
  const [welcomeLen, setWelcomeLen] = useState(0);
  const [sloganLen, setSloganLen] = useState(0);
  const [exiting, setExiting] = useState(false);

  // Lock body scroll while welcome presentation is visible
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Controlled state-based typewriter sequence (strict index slicing guarantees zero duplicates)
  useEffect(() => {
    let cancelled = false;
    const timers: number[] = [];

    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        timers.push(id);
      });

    const typeByLength = async (
      text: string,
      setLen: (n: number) => void,
      baseMs: number,
      jitterMs: number,
    ) => {
      for (let i = 1; i <= text.length; i += 1) {
        if (cancelled) return;
        setLen(i);
        const ch = text[i - 1];
        const delay =
          ch === ' '
            ? Math.round(baseMs * 1.1)
            : baseMs + Math.round(Math.random() * jitterMs);
        await wait(delay);
      }
    };

    const runSequence = async () => {
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reducedMotion) {
        setGmVisible(true);
        setFashionLen(FASHION_TEXT.length);
        setWelcomeLen(WELCOME_TEXT.length);
        setSloganLen(SLOGAN_TEXT.length);
        setPhase('ready');
        return;
      }

      // 1. GM monogram appears smoothly
      await wait(220);
      if (cancelled) return;
      setGmVisible(true);
      await wait(900);
      if (cancelled) return;

      // 2. FASHION typed letter by letter
      setPhase('fashion');
      await typeByLength(FASHION_TEXT, setFashionLen, 120, 32);
      if (cancelled) return;
      await wait(380);
      if (cancelled) return;

      // 3. "Bem-vinda à GM Fashion" typed letter by letter
      setPhase('welcome');
      await typeByLength(WELCOME_TEXT, setWelcomeLen, 72, 26);
      if (cancelled) return;
      await wait(380);
      if (cancelled) return;

      // 4. "A TUA ELEGÂNCIA, A TUA ESSÊNCIA." typed letter by letter
      setPhase('slogan');
      await typeByLength(SLOGAN_TEXT, setSloganLen, 52, 18);
      if (cancelled) return;

      // 5. Short graceful pause, cursor vanishes, then reveal button
      await wait(450);
      if (cancelled) return;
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
    }, 620);
  };

  const fashionText = FASHION_TEXT.slice(0, fashionLen);
  const welcomeText = WELCOME_TEXT.slice(0, welcomeLen);
  const sloganText = SLOGAN_TEXT.slice(0, sloganLen);
  const showHairlines = phase !== 'gm';
  const showCrown = phase === 'slogan' || phase === 'ready';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bem-vinda à GM Fashion"
      className={`fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#F9DCE2] transition-all duration-700 ease-out ${
        exiting ? 'opacity-0 scale-[1.02] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Attached soft blush pink flyer used as main visual reference & silk corner frame */}
      <img
        src="/assets/aistudio/Eleg_ncia_em_Blush_Rosa_64f0c74b.png"
        alt=""
        aria-hidden="true"
        loading="eager"
        className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-[1400ms] ease-out ${
          gmVisible ? 'opacity-100' : 'opacity-60'
        }`}
      />

      {/* Blush pink radial mask preserves the rose-gold corner ribbons while keeping the center clean for live typing */}
      <div className="welcome-pink-mask absolute inset-0" aria-hidden="true" />

      {/* Minimalist centered composition matching the blush flyer */}
      <div className="relative z-10 flex w-full max-w-3xl flex-col items-center px-5 py-10 sm:px-8 text-center">
        {/* 1. GM Monogram with delicate sweeping arc */}
        <div
          className={`relative flex flex-col items-center transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            gmVisible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-2 scale-95'
          }`}
        >
          <div className="relative inline-flex items-center justify-center">
            <span
              className="font-serif-display font-semibold tracking-[0.02em] select-none leading-[0.82] text-[#171515]"
              style={{ fontSize: 'clamp(4.6rem, 16vw, 9.25rem)' }}
            >
              GM
            </span>

            {/* Sweeping signature arc echoing the official blush flyer */}
            <svg
              viewBox="0 0 260 110"
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-1000 ${
                gmVisible ? 'opacity-95' : 'opacity-0'
              }`}
            >
              <path
                d="M 16 96 Q 116 24 242 36"
                fill="none"
                stroke="#171515"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        {/* 2. FASHION typed letter by letter flanked by delicate hairlines */}
        <div className="mt-3 sm:mt-4 flex w-full max-w-[460px] items-center justify-center gap-3 sm:gap-5 min-h-[30px]">
          <span
            aria-hidden="true"
            className={`h-px flex-1 bg-gradient-to-r from-transparent via-[#9B6B73]/55 to-[#171515]/80 transition-transform duration-1000 origin-right ${
              showHairlines ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'
            }`}
          />
          <p
            aria-label="FASHION"
            className="font-serif-display font-normal text-[#171515] whitespace-nowrap min-h-[1.3em]"
            style={{
              fontSize: 'clamp(1.05rem, 3.2vw, 1.75rem)',
              letterSpacing: '0.42em',
              paddingLeft: '0.42em',
            }}
          >
            {fashionText}
            {phase === 'fashion' && (
              <span className="welcome-cursor-dark ml-0.5 h-4 sm:h-5" aria-hidden="true" />
            )}
          </p>
          <span
            aria-hidden="true"
            className={`h-px flex-1 bg-gradient-to-l from-transparent via-[#9B6B73]/55 to-[#171515]/80 transition-transform duration-1000 origin-left ${
              showHairlines ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'
            }`}
          />
        </div>

        {/* 3. "Bem-vinda à GM Fashion" typed letter by letter in refined script */}
        <div className="mt-6 sm:mt-8 min-h-[58px] sm:min-h-[76px] flex items-center justify-center px-2">
          <p
            aria-label="Bem-vinda à GM Fashion"
            className="font-script-welcome text-[#171515] leading-[1.15]"
            style={{ fontSize: 'clamp(2.15rem, 7.2vw, 4.15rem)' }}
          >
            {welcomeText}
            {phase === 'welcome' && (
              <span className="welcome-cursor-dark ml-1 h-7 sm:h-10" aria-hidden="true" />
            )}
          </p>
        </div>

        {/* Minimalist crown emblem divider echoing the pink flyer */}
        <div
          aria-hidden="true"
          className={`mt-4 sm:mt-6 flex w-44 sm:w-64 items-center justify-center gap-3 transition-opacity duration-700 ${
            showCrown ? 'opacity-90' : 'opacity-0'
          }`}
        >
          <span className="h-px flex-1 bg-[#171515]/55" />
          <svg
            viewBox="0 0 28 20"
            className="h-4 w-5 sm:h-5 sm:w-6 text-[#171515] shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 16L2 6l6.5 4L14 3l5.5 7L26 6l-1 10H3Z" />
          </svg>
          <span className="h-px flex-1 bg-[#171515]/55" />
        </div>

        {/* 4. "A TUA ELEGÂNCIA, A TUA ESSÊNCIA." typed letter by letter */}
        <div className="mt-4 sm:mt-5 min-h-[34px] flex items-center justify-center px-2">
          <p
            aria-label="A TUA ELEGÂNCIA, A TUA ESSÊNCIA."
            className="font-sans font-normal text-[#171515]/90 uppercase tracking-[0.2em] sm:tracking-[0.28em]"
            style={{ fontSize: 'clamp(0.68rem, 1.8vw, 0.92rem)' }}
          >
            {sloganText}
            {phase === 'slogan' && (
              <span className="welcome-cursor-dark ml-1 h-3.5" aria-hidden="true" />
            )}
          </p>
        </div>

        {/* 5. Enter button appears strictly after all typing completes */}
        <div className="mt-8 sm:mt-10 min-h-[50px] flex items-center justify-center">
          {phase === 'ready' && (
            <button
              type="button"
              onClick={handleEnter}
              className="animate-welcome-enter rounded-md bg-[#171515] px-9 py-3.5 text-xs font-medium tracking-[0.22em] text-[#FAF8F5] shadow-md transition-all duration-300 hover:bg-[#9B6B73] hover:text-white hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#171515] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F9DCE2] cursor-pointer"
            >
              ENTRAR NA LOJA
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
