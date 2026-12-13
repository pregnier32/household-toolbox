'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { UserMenu } from '../components/UserMenu';
import { SideLogo } from '../components/SideLogo';
import { useTheme } from '../components/AppThemeProvider';
import { AdminMenu } from '../components/AdminMenu';
import { ToolModal } from '../components/ToolModal';
import { GoalsProvider } from '../components/goals-tracking-context';
import { completeSignOut } from '@/lib/client-sign-out';
import { CalendarPanel } from './components/CalendarPanel';
import { ToolboxPanel } from './components/ToolboxPanel';
import { StorePanel } from './components/StorePanel';
import { AdminOverviewPanel } from './components/AdminOverviewPanel';
import { TOOL_ACCESS_UNVERIFIED_MESSAGE } from '@/lib/tool-access-policy';
import { shouldLandOnStore } from '@/lib/dashboard-landing';
import type { DashboardTab, Tool, User } from './types';

export function DashboardClient({ user }: { user: User }) {
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === 'light';
  const tabActiveClass = isLight
    ? 'border-b-2 border-emerald-600 text-emerald-900 font-semibold'
    : 'border-b-2 border-emerald-500 text-emerald-300';
  const tabInactiveClass = isLight
    ? 'text-slate-600 hover:text-slate-900'
    : 'text-slate-400 hover:text-slate-300';
  const navChromeBorderClass = isLight
    ? 'border-b-2 border-slate-400'
    : 'border-b-2 border-slate-600';

  const [activeTab, setActiveTab] = useState<DashboardTab>('tools');
  const [activeToolId, setActiveToolId] = useState<string | null>(null);
  const [openedToolIds, setOpenedToolIds] = useState<Set<string>>(new Set());
  const [tools, setTools] = useState<Tool[]>([]);
  const [isLoadingTools, setIsLoadingTools] = useState(false);
  const [selectedTool, setSelectedTool] = useState<Tool | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBuying, setIsBuying] = useState(false);
  const [buyMessage, setBuyMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [accessNotice, setAccessNotice] = useState<{ locked: boolean; unverified: boolean; message: string | null } | null>(null);

  const isSuperAdmin = user.userStatus === 'superadmin';
  const isHouseholdAdmin = user.householdRole !== 'user';
  const initialLandingAppliedRef = useRef(false);
  const userChoseTabRef = useRef(false);

  const loadTools = useCallback(() => {
    setIsLoadingTools(true);
    fetch('/api/tools')
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || data.error || !Array.isArray(data.tools)) {
          setAccessNotice({ locked: false, unverified: true, message: TOOL_ACCESS_UNVERIFIED_MESSAGE });
          setIsLoadingTools(false);
          return;
        }
        setTools(data.tools);
        const notice = data.accessNotice;
        const accessNoticeUnverified = !(notice && typeof notice.unverified === 'boolean') || notice.unverified;
        setAccessNotice(notice && typeof notice.unverified === 'boolean'
          ? notice
          : { locked: false, unverified: true, message: TOOL_ACCESS_UNVERIFIED_MESSAGE });
        if (!initialLandingAppliedRef.current && !accessNoticeUnverified) {
          initialLandingAppliedRef.current = true;
          const params = new URLSearchParams(window.location.search);
          if (shouldLandOnStore({
            canOpenStore: isHouseholdAdmin,
            tools: data.tools,
            requestedToolsTab: params.get('tab') === 'tools' || params.get('open') === 'address-book',
            userChoseTab: userChoseTabRef.current,
            accessUnverified: false,
          })) {
            setActiveTab('store');
            setActiveToolId(null);
          }
        }
        setIsLoadingTools(false);
      })
      .catch((error) => {
        console.error('Error fetching tools:', error);
        setAccessNotice({ locked: false, unverified: true, message: TOOL_ACCESS_UNVERIFIED_MESSAGE });
        setIsLoadingTools(false);
      });
  }, [isHouseholdAdmin]);

  useEffect(() => {
    loadTools();
  }, [loadTools]);

  const deepLinkAppliedRef = useRef(false);
  const toolsLoadStartedRef = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('tab') === 'tools' || params.get('open') === 'address-book') {
      setActiveTab('tools');
    }
  }, []);

  useEffect(() => {
    if (isLoadingTools) {
      toolsLoadStartedRef.current = true;
    }
  }, [isLoadingTools]);

  useEffect(() => {
    if (deepLinkAppliedRef.current) return;
    if (new URLSearchParams(window.location.search).get('open') !== 'address-book') return;
    if (activeTab !== 'tools' || isLoadingTools || !toolsLoadStartedRef.current) return;

    const addressBook = tools.find((t) => t.name === 'Address Book');
    if (addressBook?.isOwned && addressBook.isActive !== false && !addressBook.accessLocked && !addressBook.accessUnverified) {
      setActiveToolId(addressBook.id);
      setOpenedToolIds((prev) => new Set(prev).add(addressBook.id));
    }
    deepLinkAppliedRef.current = true;
  }, [activeTab, tools, isLoadingTools]);

  const handleSignOut = async () => {
    await completeSignOut();
  };

  const handleToolClick = (tool: Tool) => {
    if (accessNotice?.unverified || tool.accessUnverified) {
      setBuyMessage({ type: 'error', text: TOOL_ACCESS_UNVERIFIED_MESSAGE });
      setActiveTab('tools');
      setActiveToolId(null);
      return;
    }
    if (tool.isOwned && tool.isActive === false) {
      setBuyMessage({ type: 'error', text: 'This tool is being removed. Open My Tools to try the removal again.' });
      setActiveTab('tools');
      setActiveToolId(null);
      return;
    }
    if (tool.isOwned && tool.accessLocked) {
      setBuyMessage({ type: 'error', text: tool.accessMessage || accessNotice?.message || 'Tool access is paused because your account needs payment attention. All household tools, including free tools, are temporarily unavailable. Update your payment or remove the tools requiring payment to restore access. Your saved data is safe.' });
      setActiveTab('tools');
      setActiveToolId(null);
      return;
    }
    if (tool.isOwned) {
      setActiveTab('tools');
      setActiveToolId(tool.id);
      setOpenedToolIds((prev) => new Set(prev).add(tool.id));
      return;
    }
    setSelectedTool(tool);
    setIsModalOpen(true);
    setBuyMessage(null);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedTool(null);
    setBuyMessage(null);
    setIsBuying(false);
  };

  const handleBuy = async (toolId: string) => {
    setIsBuying(true);
    setBuyMessage(null);

    try {
      const response = await fetch('/api/tools/buy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ toolId }),
      });

      const data = await response.json();

      if (!response.ok) {
        setBuyMessage({ type: 'error', text: data.error || 'Failed to purchase tool' });
        setIsBuying(false);
        return;
      }

      setBuyMessage({ type: 'success', text: data.message || 'Tool purchased successfully!' });

      setTimeout(() => {
        setIsBuying(false);
        loadTools();
        handleCloseModal();
      }, 1500);
    } catch (error) {
      console.error('Error purchasing tool:', error);
      setBuyMessage({ type: 'error', text: 'An error occurred while purchasing the tool' });
      setIsBuying(false);
    }
  };

  const goalsToolId = tools.find((t) => t.name === 'Goals Tracking')?.id ?? null;

  return (
    <main className="min-h-screen min-w-0 bg-slate-950 text-slate-100">
      <GoalsProvider goalsToolId={goalsToolId}>
        <header className={`${navChromeBorderClass} bg-slate-900/50`}>
          <div className="mx-auto flex max-w-7xl min-w-0 flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
            <div className="relative flex min-w-0 items-center">
              <SideLogo priority className="h-auto w-auto max-w-[9.5rem] sm:max-w-[12.5rem]" />
            </div>

            <div className="flex min-w-0 items-center gap-3">
              {isSuperAdmin && (
                <AdminMenu
                  onOverviewClick={() => {
                    userChoseTabRef.current = true;
                    setActiveTab('overview');
                    setActiveToolId(null);
                  }}
                />
              )}
              <UserMenu
                userName={`${user.firstName} ${user.lastName || ''}`.trim()}
                householdRole={user.householdRole === 'user' ? 'user' : 'admin'}
                onSignOut={handleSignOut}
              />
            </div>
          </div>
        </header>

        <div className={`${navChromeBorderClass} bg-slate-950`}>
          <div className="mx-auto flex min-w-0 max-w-7xl flex-wrap px-4 sm:px-6 lg:px-8">
            <button
              onClick={() => {
                userChoseTabRef.current = true;
                setActiveTab('tools');
              }}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === 'tools' ? tabActiveClass : tabInactiveClass
              }`}
            >
              Tool Box
            </button>
            <button
              onClick={() => {
                userChoseTabRef.current = true;
                setActiveTab('calendar');
                setActiveToolId(null);
              }}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === 'calendar' ? tabActiveClass : tabInactiveClass
              }`}
            >
              Calendar
            </button>
            {isHouseholdAdmin && (
              <button
                onClick={() => {
                  userChoseTabRef.current = true;
                  setActiveTab('store');
                  setActiveToolId(null);
                }}
                className={`px-4 py-2 text-sm font-medium transition-colors ${
                  activeTab === 'store' ? tabActiveClass : tabInactiveClass
                }`}
              >
                Store
              </button>
            )}
          </div>
        </div>

        {activeTab === 'tools' && openedToolIds.size > 0 && (
          <div className={`${navChromeBorderClass} bg-slate-950`}>
            <div className="mx-auto flex min-w-0 max-w-7xl flex-wrap px-4 sm:px-6 lg:px-8">
              <button
                onClick={() => setActiveToolId(null)}
                className={`px-4 py-2 text-sm font-medium transition-colors ${
                  activeToolId === null ? tabActiveClass : tabInactiveClass
                }`}
              >
                All Tools
              </button>
              {tools
                .filter((t) => t.isOwned === true && openedToolIds.has(t.id))
                .map((tool) => (
                  <div key={tool.id} className="group relative min-w-0 max-w-full">
                    <button
                      onClick={() => setActiveToolId(tool.id)}
                      className={`max-w-full px-4 py-2 text-left text-sm font-medium break-words transition-colors ${
                        activeToolId === tool.id ? tabActiveClass : tabInactiveClass
                      }`}
                    >
                      {tool.name}
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenedToolIds((prev) => {
                          const next = new Set(prev);
                          next.delete(tool.id);
                          return next;
                        });
                        if (activeToolId === tool.id) {
                          setActiveToolId(null);
                        }
                      }}
                      className="absolute right-1 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 opacity-0 transition-opacity hover:bg-slate-700 hover:text-slate-200 group-hover:opacity-100"
                      aria-label={`Close ${tool.name}`}
                      title={`Close ${tool.name}`}
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}

        <div className="mx-auto min-w-0 max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {accessNotice?.unverified ? (
            <div className={`rounded border px-4 py-4 ${isLight ? 'border-slate-300 bg-white text-slate-900' : 'border-slate-700 bg-slate-900 text-slate-100'}`}>
              <p className="text-sm font-medium">{TOOL_ACCESS_UNVERIFIED_MESSAGE}</p>
              <button
                type="button"
                onClick={() => loadTools()}
                disabled={isLoadingTools}
                className={`mt-3 rounded px-3 py-2 text-sm font-medium disabled:opacity-60 ${isLight ? 'bg-slate-900 text-white' : 'bg-emerald-500 text-slate-950'}`}
              >
                {isLoadingTools ? 'Checking...' : 'Retry'}
              </button>
            </div>
          ) : (
          <>
          {accessNotice?.message && (
            <p className={`mb-4 text-sm ${isLight ? 'text-amber-800' : 'text-amber-200'}`}>
              {accessNotice.message}
            </p>
          )}
          <div hidden={activeTab !== 'tools'}>
            <ToolboxPanel
              tools={tools}
              isLoadingTools={isLoadingTools}
              activeToolId={activeToolId}
              openedToolIds={openedToolIds}
              onToolClick={handleToolClick}
            />
          </div>
          {activeTab === 'calendar' && <CalendarPanel />}
          {activeTab === 'store' && isHouseholdAdmin && (
            <StorePanel
              tools={tools}
              isLoadingTools={isLoadingTools}
              isSuperAdmin={isSuperAdmin}
              activeToolId={activeToolId}
              onToolClick={handleToolClick}
            />
          )}
          {activeTab === 'overview' && isSuperAdmin && <AdminOverviewPanel />}
          </>
          )}
        </div>

        <ToolModal
          tool={selectedTool}
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          onBuy={handleBuy}
          isBuying={isBuying}
          buyMessage={buyMessage}
          toolboxToolCount={tools.filter((item) => item.isOwned === true && item.isActive === true).length}
        />
      </GoalsProvider>
    </main>
  );
}
