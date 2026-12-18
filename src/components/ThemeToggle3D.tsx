import { Moon, Sun } from 'lucide-react';
import { trackButtonClick } from '../lib/analytics';

interface ThemeToggle3DProps {
  isDark: boolean;
  onToggle: () => void;
  locationLabel: string;
  labelMode?: 'short' | 'full' | 'none';
}

export function ThemeToggle3D({
  isDark,
  onToggle,
  locationLabel,
  labelMode = 'short',
}: ThemeToggle3DProps) {
  const handleClick = () => {
    trackButtonClick(isDark ? 'Theme: Light' : 'Theme: Dark', locationLabel);
    onToggle();
  };

  const labelText =
    labelMode === 'full'
      ? isDark
        ? 'Dark Mode'
        : 'Light Mode'
      : labelMode === 'short'
        ? isDark
          ? 'Dark'
          : 'Light'
        : null;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      onClick={handleClick}
      className="toggle-3d-btn inline-flex items-center gap-2.5 group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A24A] rounded-full whitespace-nowrap shrink-0"
    >
      <span className="toggle-3d-stage inline-flex items-center">
        <span
          className={`toggle-3d-track relative inline-flex items-center w-14 h-7 rounded-full p-0.5 border ${
            isDark
              ? 'bg-gradient-to-b from-[#091428] to-[#13264d] border-[#C8A24A]/65'
              : 'bg-gradient-to-b from-slate-200 to-slate-100 border-slate-300'
          }`}
        >
          {/* Subtle recessed stars (visible in dark mode) */}
          <span
            aria-hidden="true"
            className={`absolute left-2 flex items-center gap-1 transition-opacity duration-300 ${
              isDark ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <span className="w-1 h-1 rounded-full bg-[#EBD599]" />
            <span className="w-0.5 h-0.5 rounded-full bg-[#D9B864] -translate-y-1" />
          </span>

          {/* Sliding & 3D-flipping Sun/Moon medallion */}
          <span
            aria-hidden="true"
            className={`toggle-3d-coin-wrap relative block w-6 h-6 ${
              isDark ? 'translate-x-7' : 'translate-x-0'
            }`}
          >
            <span
              className={`toggle-3d-coin relative block w-full h-full ${
                isDark ? 'toggle-3d-coin-flipped' : ''
              }`}
            >
              {/* Front 3D face: Light mode Sun */}
              <span className="toggle-3d-face absolute inset-0 rounded-full bg-gradient-to-br from-white via-slate-50 to-slate-200 border border-[#1D4ED8]/35 flex items-center justify-center">
                <Sun className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
              </span>

              {/* Back 3D face: Dark mode Moon */}
              <span className="toggle-3d-face-back absolute inset-0 rounded-full bg-gradient-to-br from-[#D9B864] via-[#C8A24A] to-[#9b7a2c] border border-[#EBD599]/80 flex items-center justify-center">
                <Moon className="w-3.5 h-3.5 text-[#091428]" aria-hidden="true" />
              </span>
            </span>
          </span>
        </span>
      </span>

      {labelText && (
        <span className="text-xs font-medium text-inherit transition-colors">
          {labelText}
        </span>
      )}
    </button>
  );
}
