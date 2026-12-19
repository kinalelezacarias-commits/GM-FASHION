export function BrandLogo({
  tone = 'dark',
  size = 'md',
}: {
  tone?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
}) {
  const gmSize =
    size === 'lg' ? 'text-5xl leading-[0.82]' : size === 'sm' ? 'text-2xl leading-[0.82]' : 'text-[30px] leading-[0.82]';
  const subSize =
    size === 'lg' ? 'text-[11px] tracking-[0.42em]' : size === 'sm' ? 'text-[8px] tracking-[0.34em]' : 'text-[9px] tracking-[0.38em]';

  return (
    <span className="inline-flex flex-col items-center select-none whitespace-nowrap shrink-0">
      <span
        className={`font-serif-display font-medium tracking-[0.12em] ${gmSize} ${
          tone === 'light' ? 'text-[#FAF8F5]' : 'text-[#171515]'
        }`}
      >
        G<span className="gold-metallic-text">M</span>
      </span>
      <span
        className={`mt-1 font-sans font-medium ${subSize} ${
          tone === 'light' ? 'text-[#E0C387]' : 'text-[#987842]'
        }`}
      >
        FASHION
      </span>
    </span>
  );
}
