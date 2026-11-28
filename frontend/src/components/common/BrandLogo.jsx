export function NeuralIntelligenceSymbol({ className = 'w-4 h-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Left hemisphere cerebral contour */}
      <path
        d="M9.5 4C7.5 4 6 5.5 6 7.5c0 .7.2 1.3.5 1.9A3.2 3.2 0 0 0 5 12.5c0 1.2.6 2.2 1.5 2.8A3 3 0 0 0 9.5 20"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Right hemisphere cerebral contour */}
      <path
        d="M14.5 4c2 0 3.5 1.5 3.5 3.5 0 .7-.2 1.3-.5 1.9A3.2 3.2 0 0 1 19 12.5c0 1.2-.6 2.2-1.5 2.8A3 3 0 0 1 14.5 20"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Central Neural Axis / Logic Spine */}
      <path
        d="M12 3.5v17"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Synaptic Circuit Interconnects */}
      <path
        d="M12 7.5H8.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M12 12h3.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M12 16.5H8.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Circuit Nodes */}
      <circle cx="8" cy="7.5" r="1.15" fill="currentColor" />
      <circle cx="16" cy="12" r="1.15" fill="currentColor" />
      <circle cx="8" cy="16.5" r="1.15" fill="currentColor" />
    </svg>
  );
}

export default function BrandLogo({
  size = 'md',
  showWordmark = true,
  showTagline = false,
  className = '',
}) {
  const sizeClasses = {
    sm: {
      box: 'w-7 h-7 rounded-md p-1.2',
      icon: 'w-3.5 h-3.5',
      name: 'text-xs',
      tagline: 'text-[8px]',
    },
    md: {
      box: 'w-8 h-8 rounded-lg p-1.5',
      icon: 'w-4 h-4',
      name: 'text-sm',
      tagline: 'text-[9px]',
    },
    lg: {
      box: 'w-9 h-9 rounded-xl p-2',
      icon: 'w-4.5 h-4.5',
      name: 'text-base',
      tagline: 'text-[10px]',
    },
  }[size] || {
    box: 'w-8 h-8 rounded-lg p-1.5',
    icon: 'w-4 h-4',
    name: 'text-sm',
    tagline: 'text-[9px]',
  };

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* Neural Intelligence Icon Container */}
      <div
        className={`${sizeClasses.box} bg-[#171C2B] border border-slate-800/80 flex items-center justify-center text-white flex-shrink-0 shadow-xs transition-transform duration-150 group-hover:scale-[1.03]`}
        title="InterviewIQ — Neural Intelligence"
      >
        <NeuralIntelligenceSymbol className={`${sizeClasses.icon} text-white`} />
      </div>

      {/* Wordmark and Optional Tagline */}
      {showWordmark && (
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5">
            <span className={`font-bold tracking-tight text-slate-900 leading-none ${sizeClasses.name}`}>
              Interview<span className="text-[#3458F5]">IQ</span>
            </span>
          </div>
          {showTagline && (
            <span className={`text-slate-500 font-medium tracking-tight mt-0.5 leading-none ${sizeClasses.tagline}`}>
              Technical Screening Studio
            </span>
          )}
        </div>
      )}
    </div>
  );
}
