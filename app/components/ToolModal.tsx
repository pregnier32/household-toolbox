'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import { DynamicIcon } from './DynamicIcon';
import { useTheme } from './AppThemeProvider';

type ToolIcon = {
  id: string;
  icon_url: string | null;
  has_icon_data: boolean;
};

type Tool = {
  id: string;
  name: string;
  tool_tip: string | null;
  description: string | null;
  price: number;
  status: string;
  trialEligible?: boolean;
  offers_trial?: boolean;
  offerNote?: string | null;
  includedFree?: boolean;
  icons: {
    default?: ToolIcon;
    coming_soon?: ToolIcon;
    available?: ToolIcon;
  };
};

type ToolModalProps = {
  tool: Tool | null;
  isOpen: boolean;
  onClose: () => void;
  onBuy: (toolId: string) => Promise<void>;
  isBuying?: boolean;
  buyMessage?: { type: 'success' | 'error'; text: string } | null;
  toolboxToolCount?: number;
};

export function ToolModal({ tool, isOpen, onClose, onBuy, isBuying = false, buyMessage, toolboxToolCount = 0 }: ToolModalProps) {
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === 'light';
  const trialNoticeWrapClass = isLight
    ? 'mb-4 rounded-lg border border-amber-300 bg-amber-100 px-3 py-2'
    : 'mb-4 rounded-lg border border-amber-500/50 bg-amber-500/10 px-3 py-2';
  const trialNoticeTextClass = isLight
    ? 'text-sm text-amber-900 text-center'
    : 'text-sm text-amber-300 text-center';
  const trialNotice = !tool
    ? ''
    : tool.offerNote === ''
      ? ''
      : tool.offerNote ||
      (tool.offers_trial === false
        ? `Expected cost $${tool.price.toFixed(2)} per month. Payment setup will be required later. No payment is collected now.`
        : tool.trialEligible === false
          ? 'Not eligible for 7-day free trial due to prior usage.'
          : '7-day free trial. No payment is required to start.');
  const showFreeToolsLine = trialNotice === '7-day free trial. No payment is required to start.' && toolboxToolCount < 2;
  const includedFree = Boolean(tool?.includedFree);
  const showIncludedFreeToolsLine = toolboxToolCount < 2;

  // Close modal on Escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen || !tool) {
    return null;
  }

  // Use default icon first, then fallback to available/coming_soon for backward compatibility
  const icon = tool.icons.default || tool.icons.available || tool.icons.coming_soon;
  // Get icon name/URL - if it's a URL (starts with http or /), use it, otherwise use icon name
  // Handle empty strings by checking for truthy and non-empty values
  const iconUrl = icon?.icon_url && icon.icon_url.trim() !== '' ? icon.icon_url : null;
  const iconSrc = iconUrl || (icon?.id ? `/api/tools/icons/${icon.id}` : null);

  const handleBuy = async () => {
    await onBuy(tool.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative my-auto flex w-full max-w-lg max-h-[90vh] flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-6 pt-6">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
          aria-label="Close modal"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>

        {/* Tool Icon */}
        {iconSrc && (
          <div className="mb-4 flex justify-center">
            <DynamicIcon 
              iconName={iconSrc} 
              size={80} 
              className="text-slate-300"
            />
          </div>
        )}

        {/* Tool Name */}
        <h2 className="text-2xl font-semibold text-slate-50 mb-2 text-center">
          {tool.name}
        </h2>

        {/* Price / trial: $0 Home Maintenance is included — do not pair $0.00/month with a 7-day trial. */}
        {tool.name === 'Home Maintenance Schedule' && Number(tool.price) <= 0 ? (
          <p className="text-lg font-medium text-emerald-400 mb-4 text-center">
            Included — no monthly charge
          </p>
        ) : includedFree ? (
          <>
            <p className={`text-4xl font-medium text-emerald-400 text-center ${showIncludedFreeToolsLine ? 'mb-2' : 'mb-4'}`}>
              Free
            </p>
            {showIncludedFreeToolsLine && (
              <p className="mb-4 text-center text-sm text-slate-300">
                Your first 2 tools are always free.
              </p>
            )}
          </>
        ) : (
          <>
            <p className="text-lg font-medium text-emerald-400 mb-4 text-center">
              ${tool.price.toFixed(2)} / month
            </p>
            {tool.status !== 'coming_soon' && tool.status !== 'custom' && (
              <>
                {trialNotice && (
                  <div className={trialNoticeWrapClass}>
                    <p className={trialNoticeTextClass}>{trialNotice}</p>
                  </div>
                )}
                {showFreeToolsLine && (
                  <p className="-mt-2 mb-4 text-center text-sm text-slate-300">
                    Your first 2 tools are always free.
                  </p>
                )}
              </>
            )}
          </>
        )}

        {/* Buy Message */}
        {buyMessage && (
          <div
            className={`mb-4 rounded-lg border px-3 py-2 text-sm ${
              buyMessage.type === 'success'
                ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                : 'border-red-500/50 bg-red-500/10 text-red-300'
            }`}
          >
            {buyMessage.text}
          </div>
        )}

        {/* Buy Button - Only show for tools that are not "coming_soon" */}
        {tool.status !== 'coming_soon' && (
          <div className="pb-4">
            <button
              onClick={handleBuy}
              disabled={isBuying}
              className="w-full rounded-lg bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isBuying ? 'Adding...' : 'Add to your Tool Box'}
            </button>
          </div>
        )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">
        {/* Tool Tip */}
        {tool.tool_tip && (
          <div className="mb-4">
            <p className="text-sm text-slate-300">{tool.tool_tip}</p>
          </div>
        )}

        {/* Description */}
        {tool.description && (
          <div className="mb-2">
            <p className="text-sm text-slate-400 whitespace-pre-line">{tool.description}</p>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}

