import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface FilterDropdownOption<T extends string = string> {
  value: T;
  label: string;
}

interface FilterDropdownProps<T extends string = string> {
  id?: string;
  ariaLabel: string;
  value: T;
  options: ReadonlyArray<FilterDropdownOption<T>>;
  onChange: (value: T) => void;
  align?: 'left' | 'right';
  isActive?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  minMenuWidthClass?: string;
}

/**
 * Accessible custom listbox dropdown styled with rounded triggers, floating popovers,
 * custom focus-visible rings, and outside-click / Escape dismissal.
 */
export function FilterDropdown<T extends string = string>({
  id,
  ariaLabel,
  value,
  options,
  onChange,
  align = 'left',
  isActive = false,
  disabled = false,
  fullWidth = false,
  minMenuWidthClass = 'min-w-[12rem]',
}: FilterDropdownProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const generatedId = useId();
  const triggerId = id ?? `${generatedId}-trigger`;
  const listboxId = `${generatedId}-listbox`;

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectedIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value)
  );
  const selectedOption = options[selectedIndex];

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      optionRefs.current[highlightedIndex]?.focus();
    }
  }, [isOpen, highlightedIndex]);

  const openMenu = (startIndex = selectedIndex) => {
    if (disabled) return;
    setHighlightedIndex(Math.max(0, Math.min(startIndex, options.length - 1)));
    setIsOpen(true);
  };

  const selectOption = (nextValue: T) => {
    onChange(nextValue);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (isOpen) {
        setIsOpen(false);
      } else {
        openMenu(selectedIndex);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      openMenu(options.length - 1);
    }
  };

  const handleOptionKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (options.length === 0) return;

    switch (event.key) {
      case 'ArrowDown': {
        event.preventDefault();
        setHighlightedIndex((index + 1) % options.length);
        break;
      }
      case 'ArrowUp': {
        event.preventDefault();
        setHighlightedIndex((index - 1 + options.length) % options.length);
        break;
      }
      case 'Home': {
        event.preventDefault();
        setHighlightedIndex(0);
        break;
      }
      case 'End': {
        event.preventDefault();
        setHighlightedIndex(options.length - 1);
        break;
      }
      case 'Tab': {
        setIsOpen(false);
        break;
      }
      default:
        break;
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative text-left ${fullWidth ? 'block w-full' : 'inline-block'}`}
    >
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        onClick={() => (isOpen ? setIsOpen(false) : openMenu(selectedIndex))}
        onKeyDown={handleTriggerKeyDown}
        className={`items-center justify-between gap-2 rounded-xl border transition-colors focus:outline-none focus-visible:border-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-500/25 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 ${
          fullWidth
            ? 'flex w-full px-3.5 py-2.5 text-sm font-medium'
            : 'inline-flex px-3 py-2 text-xs font-semibold'
        } ${
          isActive
            ? 'border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-50'
            : fullWidth
              ? 'border-slate-300 bg-white text-slate-900 hover:border-slate-400'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
        }`}
      >
        <span className="truncate">{selectedOption?.label ?? ''}</span>
        <ChevronDown
          className={`shrink-0 transition-transform duration-150 ${
            fullWidth ? 'h-4 w-4' : 'h-3.5 w-3.5'
          } ${isOpen ? 'rotate-180' : ''} ${
            disabled ? 'text-slate-400' : isActive ? 'text-indigo-600' : 'text-slate-400'
          }`}
        />
      </button>

      {isOpen && !disabled && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute z-30 mt-2 ${
            fullWidth ? 'w-full' : minMenuWidthClass
          } overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-lg shadow-slate-900/10 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="max-h-64 space-y-0.5 overflow-y-auto">
            {options.map((option, index) => {
              const isSelected = option.value === value;
              return (
                <button
                  key={option.value}
                  ref={(el) => {
                    optionRefs.current[index] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => selectOption(option.value)}
                  onKeyDown={(e) => handleOptionKeyDown(e, index)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/25 ${
                    fullWidth ? 'text-sm' : 'text-xs'
                  } ${
                    isSelected
                      ? 'bg-indigo-50 font-semibold text-indigo-700'
                      : 'font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus-visible:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{option.label}</span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
