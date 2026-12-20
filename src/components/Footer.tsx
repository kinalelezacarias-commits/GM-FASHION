import { useState, type FormEvent } from 'react';
import { Flower2 } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { buildWhatsAppUrl, WHATSAPP_NUMBER_DISPLAY, WhatsAppIcon } from './WhatsAppButton';
import type { CategoryDTO } from '../types';

interface FooterProps {
  categories: CategoryDTO[];
  flowersEnabled: boolean;
  onToggleFlowers: () => void;
  onReplayWelcome?: () => void;
  onNavigate: (path: string) => void;
}

export function Footer({
  categories,
  flowersEnabled,
  onToggleFlowers,
  onReplayWelcome,
  onNavigate,
}: FooterProps) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('loading');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao subscrever.');
      setStatus('success');
      setMessage(data.message || 'Subscrição confirmada.');
      setEmail('');
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof Error ? err.message : 'Tente novamente.');
    }
  };

  const featuredCats = categories.slice(0, 6);
  const moreCats = categories.slice(6, 12);

  return (
    <footer className="mt-14 sm:mt-20 border-t border-[#C5A46D]/40 bg-[#171515] text-[#FAF8F5]">
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 sm:py-16 lg:px-12">
        <div className="grid grid-cols-1 gap-10 sm:gap-12 lg:grid-cols-12">
          {/* Brand column */}
          <div className="lg:col-span-4 space-y-5">
            <button type="button" onClick={() => onNavigate('/')} aria-label="GM FASHION">
              <BrandLogo tone="light" size="lg" />
            </button>
            <p className="max-w-xs text-sm leading-relaxed text-[#E8D5D0]/85">
              A tua elegância, a tua essência. Boutique contemporânea de moda feminina em Angola, desenhada para valorizar cada silhueta com suavidade e distinção.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-2 bg-[#25D366] px-4 py-2 text-xs font-medium text-white hover:opacity-90 transition-opacity"
              >
                <WhatsAppIcon className="h-3.5 w-3.5" />
                <span>WhatsApp {WHATSAPP_NUMBER_DISPLAY}</span>
              </a>
              <button
                type="button"
                onClick={onToggleFlowers}
                className="inline-flex min-h-[42px] items-center gap-2 border border-[#C5A46D]/45 px-4 py-2 text-xs font-medium text-[#E0C387] hover:bg-[#C5A46D]/15 transition-colors"
              >
                <Flower2 className="h-3.5 w-3.5" />
                <span>{flowersEnabled ? 'Pausar flores' : 'Ativar flores'}</span>
              </button>
            </div>
          </div>

          {/* Categories — 2 cols on mobile, 2+2 on desktop */}
          <div className="grid grid-cols-2 gap-8 lg:col-span-4">
            <div>
              <h3 className="mb-3.5 font-serif-display text-lg text-[#E0C387]">Coleções</h3>
              <ul className="space-y-2.5 text-sm text-[#FAF8F5]/80">
                {featuredCats.map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/colecao/${cat.slug}`)}
                      className="text-left hover:text-[#E0C387] transition-colors"
                    >
                      {cat.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="mb-3.5 font-serif-display text-lg text-[#E0C387]">Explorar</h3>
              <ul className="space-y-2.5 text-sm text-[#FAF8F5]/80">
                {moreCats.map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/colecao/${cat.slug}`)}
                      className="text-left hover:text-[#E0C387] transition-colors"
                    >
                      {cat.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Client Area & Newsletter */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="font-serif-display text-lg text-[#E0C387]">Círculo Privado</h3>
            <p className="text-sm text-[#E8D5D0]/80">
              Recebe acesso antecipado a novas coleções, convites editoriais e ofertas exclusivas.
            </p>
            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                inputMode="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="O teu email"
                className="flex-1 min-h-[46px] border border-[#C5A46D]/40 bg-transparent px-4 py-2.5 text-base sm:text-sm text-[#FAF8F5] placeholder:text-[#E8D5D0]/50 focus:border-[#E0C387] focus:outline-none"
              />
              <button
                type="submit"
                disabled={status === 'loading'}
                className="min-h-[46px] whitespace-nowrap shrink-0 gold-metallic-bg px-5 py-2.5 text-xs font-semibold text-[#171515] hover:opacity-90 transition-opacity disabled:opacity-60"
              >
                {status === 'loading' ? 'A guardar...' : 'Subscrever'}
              </button>
            </form>
            {message && (
              <p className={`text-xs ${status === 'error' ? 'text-[#F3A8A8]' : 'text-[#E0C387]'}`}>
                {message}
              </p>
            )}
          </div>
        </div>

        <div className="gold-hairline my-10" />

        <div className="flex flex-col gap-4 text-xs text-[#E8D5D0]/70 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} GM FASHION. Todos os direitos reservados.</p>
          <div className="flex flex-wrap items-center gap-6">
            <button type="button" onClick={() => onNavigate('/conta')} className="hover:text-[#E0C387] transition-colors">
              Área da Cliente
            </button>
            <button type="button" onClick={() => onNavigate('/conta?tab=encomendas')} className="hover:text-[#E0C387] transition-colors">
              Acompanhar Encomenda
            </button>
            <button type="button" onClick={() => onNavigate('/admin')} className="hover:text-[#E0C387] transition-colors">
              Administração
            </button>
            {onReplayWelcome && (
              <button type="button" onClick={onReplayWelcome} className="hover:text-[#E0C387] transition-colors">
                Ver apresentação
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
