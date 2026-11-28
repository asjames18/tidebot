import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { LlmProvider, ShaderStyle, Toolkit } from '@shared/types';
import { BotAvatarFor } from '../../avatar/BotAvatar';
import { configApi, type ComputerDetails } from '../../lib/configApi';
import { api, ApiError } from '../../lib/api';
import { desktopUpdateChecker } from '../../lib/desktop';
import { relativeShort } from '../../lib/time';
import { useConfigUI, type AppSection, type Theme } from '../../configStore';
import { useStore } from '../../store';
import { computerStatusText } from '../DetailsPanel';
import { Icon } from '../Icon';
import { DesktopUpdateButton } from '../DesktopUpdateButton';
import { ShaderCanvas } from '../ShaderCanvas';
import { ToolkitLogo } from '../ToolkitLogo';
import { Glyph } from './glyphs';
import { ConfirmButton } from './ui';
import { ProjectsSection } from './ProjectsSection';
import { SetupSection } from './SetupSection';

const SECTIONS: { id: AppSection; label: string }[] = [
  { id: 'setup', label: 'Setup' },
  { id: 'projects', label: 'Projects' },
  { id: 'general', label: 'General & Shaders' },
  { id: 'models', label: 'Models & OpenRouter' },
  { id: 'computer', label: 'Computer' },
  { id: 'permissions', label: 'Permissions' },
  { id: 'apps', label: 'Connected apps' },
  { id: 'account', label: 'Account' },
];

const SHADER_STYLES: { id: ShaderStyle; label: string; desc: string }[] = [
  { id: 'aurora', label: 'Aurora Flow', desc: 'Domain-warped oceanic silk ribbons' },
  { id: 'plasma', label: 'Plasma Tide', desc: 'Chromatic harmonic interference field' },
  { id: 'obsidian', label: 'Obsidian Mesh', desc: 'Dark metallic liquid glass with caustics' },
  { id: 'vortex', label: 'Singularity', desc: 'Kinetic radial orbital vortex' },
  { id: 'grid', label: '3D Horizon', desc: 'Perspective cybernetic wave grid' },
];

/** Full-window settings page, opened from the account menu or BYOM pills. */
export function AppSettings() {
  const section = useConfigUI((s) => s.appSettings);
  const close = useConfigUI((s) => s.closeAppSettings);
  const open = useConfigUI((s) => s.openAppSettings);
  const navRef = useRef<HTMLElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const mainTouchStartYRef = useRef<number | null>(null);
  const swipeRef = useRef<{ x: number; y: number; locked: boolean | null } | null>(null);
  const [dragX, setDragX] = useState(0);

  const blurActiveOnMobile = () => {
    if (typeof window !== 'undefined' && window.innerWidth <= 900) {
      const ae = document.activeElement;
      if (ae instanceof HTMLElement && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT')) {
        ae.blur();
      }
    }
  };

  const handleClose = useCallback(() => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(8); } catch {}
    }
    blurActiveOnMobile();
    setDragX(0);
    close();
  }, [close]);

  const handleNav = (id: AppSection) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(8); } catch {}
    }
    blurActiveOnMobile();
    open(id);
  };

  useEffect(() => {
    if (!section) return;
    // Keep the active tab visible in the horizontal mobile nav strip and reset page scroll.
    const activeBtn = navRef.current?.querySelector<HTMLElement>('.cfg-nav__item.is-active');
    activeBtn?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    if (mainRef.current) mainRef.current.scrollTop = 0;
  }, [section]);

  useEffect(() => {
    if (!section) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('.modal-root')) {
        e.preventDefault();
        close();
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [section, close]);

  const onTouchStart = (e: React.TouchEvent) => {
    if (window.innerWidth > 900 || e.touches.length !== 1) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('.app-settings__nav, .byom-filter-tabs')) return;
    const t = e.touches[0];
    if (!t || t.clientX > 28) return;
    swipeRef.current = { x: t.clientX, y: t.clientY, locked: null };
  };

  const onTouchMove = (e: React.TouchEvent) => {
    const s = swipeRef.current;
    const t = e.touches[0];
    if (!s || !t) return;
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    if (s.locked === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      s.locked = dx > 0 && Math.abs(dx) > Math.abs(dy) * 1.2;
      if (!s.locked) { swipeRef.current = null; return; }
      blurActiveOnMobile();
    }
    if (s.locked && dx > 0) setDragX(dx);
  };

  const onTouchEnd = () => {
    const s = swipeRef.current;
    swipeRef.current = null;
    if (s?.locked && dragX > 72) {
      handleClose();
      return;
    }
    setDragX(0);
  };

  const onTouchCancel = () => {
    swipeRef.current = null;
    setDragX(0);
  };

  if (!section) return null;
  return createPortal(
    <div
      className="app-settings"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchCancel}
      style={dragX > 0 ? { transform: `translate3d(${dragX}px, 0, 0)`, transition: 'none' } : undefined}
    >
      <aside ref={navRef} className="app-settings__nav">
        <button type="button" className="app-settings__back" onClick={handleClose}>
          <Glyph name="arrow_left" size={14} /> Back
        </button>
        <div className="app-settings__heading">TideBot Settings</div>
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`cfg-nav__item${section === s.id ? ' is-active' : ''}`}
            onClick={() => handleNav(s.id)}
            aria-current={section === s.id || undefined}
          >
            {s.label}
          </button>
        ))}
      </aside>
      <div
        ref={mainRef}
        className="app-settings__main"
        onTouchStart={(e) => {
          const target = e.target as HTMLElement | null;
          if (target?.closest('textarea')) { mainTouchStartYRef.current = null; return; }
          mainTouchStartYRef.current = e.touches[0]?.clientY ?? null;
        }}
        onTouchMove={(e) => {
          if (mainTouchStartYRef.current === null || window.innerWidth > 900) return;
          const y = e.touches[0]?.clientY;
          if (y !== undefined && Math.abs(y - mainTouchStartYRef.current) > 18) {
            mainTouchStartYRef.current = null;
            const active = document.activeElement;
            if (active instanceof HTMLElement && mainRef.current?.contains(active) && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
              active.blur();
            }
          }
        }}
        onTouchEnd={() => { mainTouchStartYRef.current = null; }}
        onTouchCancel={() => { mainTouchStartYRef.current = null; }}
      >
        <button
          type="button"
          className="app-settings__close icon-btn"
          onClick={handleClose}
          aria-label="Close settings"
          title="Close (Esc)"
        >
          <Icon name="close" opacity={0.8} />
        </button>
        <div className="app-settings__page">
          {section === 'setup' && <SetupSection />}
          {section === 'projects' && <ProjectsSection />}
          {section === 'general' && <GeneralSection />}
          {section === 'models' && <AccountModelsSection />}
          {section === 'computer' && <ComputerSection />}
          {section === 'permissions' && <PermissionsSection />}
          {section === 'apps' && <AppsSection />}
          {section === 'account' && <AccountSection />}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function PageHead({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="app-settings__head">
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------

function ThemeTile({ value, label, current, onPick }: { value: Theme; label: string; current: Theme; onPick: (t: Theme) => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={current === value}
      className={`theme-tile${current === value ? ' is-active' : ''}`}
      onClick={() => {
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try { navigator.vibrate(8); } catch {}
        }
        onPick(value);
      }}
    >
      <span className={`theme-tile__art is-${value}`} aria-hidden>
        <span className="theme-tile__side" />
        <span className="theme-tile__pane"><i /><i /><b /></span>
      </span>
      <span className="theme-tile__label">{label}</span>
    </button>
  );
}

function GeneralSection() {
  const theme = useConfigUI((s) => s.theme);
  const setTheme = useConfigUI((s) => s.setTheme);
  const llmConfig = useConfigUI((s) => s.llmConfig);
  const setLlmConfig = useConfigUI((s) => s.setLlmConfig);
  const openAppSettings = useConfigUI((s) => s.openAppSettings);
  const [sysStatus, setSysStatus] = useState<Awaited<ReturnType<typeof api.systemStatus>> | null>(null);

  useEffect(() => {
    let alive = true;
    api.systemStatus().then((d) => { if (alive) setSysStatus(d); }).catch(() => {});
    return () => { alive = false; };
  }, [llmConfig?.provider, llmConfig?.defaultModel, llmConfig?.isConfigured, llmConfig?.hasComposioKey]);

  const currentShader: ShaderStyle = llmConfig?.shaderStyle ?? 'aurora';

  const pickShader = async (s: ShaderStyle) => {
    if (s === currentShader || !sysStatus?.canManageStudio) return;
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(8); } catch {}
    }
    const prev = llmConfig;
    if (prev) setLlmConfig({ ...prev, shaderStyle: s });
    try {
      const updated = await configApi.saveLlmConfig({ shaderStyle: s });
      setLlmConfig(updated);
    } catch {
      if (prev) setLlmConfig(prev);
      useStore.getState().notify('Could not save shader style — check connection');
    }
  };

  const p = llmConfig;
  return (
    <>
      <PageHead title="General & Shaders" sub="Customize TideBot workspace appearance, real-time WebGL shaders, and system integrations." />
      {desktopUpdateChecker() && <section className="cfg-section">
        <h2 className="cfg-section__label">Desktop updates</h2>
        <DesktopUpdateButton className="cfg-btn cfg-btn--secondary" />
      </section>}
      <section className="cfg-section">
        <div className="cfg-section__label">Interface Theme</div>
        <div className="theme-tiles" role="radiogroup" aria-label="Theme">
          <ThemeTile value="dark" label="Obsidian Dark" current={theme} onPick={setTheme} />
          <ThemeTile value="light" label="Alabaster Light" current={theme} onPick={setTheme} />
          <ThemeTile value="system" label="System" current={theme} onPick={setTheme} />
        </div>
        <div className="cfg-field__hint">Obsidian Dark is TideBot’s signature high-contrast glass studio theme.</div>
      </section>

      <section className="cfg-section">
        <div className="cfg-section__label">Ambient WebGL Shader Engine</div>
        <div className="shader-preview-card">
          <ShaderCanvas style={currentShader} className="shader-preview-card__canvas" opacity={0.9} />
          <div className="shader-preview-card__overlay">
            <span className="tideos-pill tideos-pill--glow">REAL-TIME GLSL FRAGMENT SHADER</span>
            <div className="shader-preview-card__title">
              {SHADER_STYLES.find((x) => x.id === currentShader)?.label ?? 'Aurora Flow'}
            </div>
            <div className="shader-preview-card__sub">
              {SHADER_STYLES.find((x) => x.id === currentShader)?.desc}
            </div>
          </div>
        </div>
        <div className="shader-grid">
          {SHADER_STYLES.map((st) => (
            <button
              key={st.id}
              type="button"
              className={`shader-Option${currentShader === st.id ? ' is-active' : ''}`}
              aria-pressed={currentShader === st.id}
              disabled={!sysStatus?.canManageStudio}
              onClick={() => void pickShader(st.id)}
            >
              <span className="shader-Option__name">{st.label}</span>
              <span className="shader-Option__desc">{st.desc}</span>
            </button>
          ))}
        </div>
      </section>

      {(p || sysStatus) && (
        <section className="cfg-section">
          <div className="cfg-section__label">System Telemetry & Providers</div>
          {sysStatus && (
            <div className="sys-telemetry-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(105px, 1fr))', gap: 8, marginBottom: 12 }}>
              {[
                { label: 'Operators', val: sysStatus.botsCount },
                { label: 'Memories', val: sysStatus.memoriesCount },
                { label: 'Open Tasks', val: sysStatus.tasksOpen },
                { label: 'Completed Tasks', val: sysStatus.tasksDone },
                { label: 'Routines', val: sysStatus.routinesCount },
              ].map((stat) => (
                <div key={stat.label} className="cfg-card" style={{ padding: '10px 12px', textAlign: 'center' }}>
                  <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--color-text)' }}>{stat.val}</div>
                  <div style={{ fontSize: 11, color: 'var(--color-text-tertiary)', marginTop: 2 }}>{stat.label}</div>
                </div>
              ))}
            </div>
          )}
          <div className="cfg-card">
            <div className="cfg-row">
              <div className="cfg-row__text">
                <div className="cfg-row__title">
                  {p ? `Bring Your Own Model (${p.provider.toUpperCase()} · ${p.defaultModel})` : 'Bring Your Own Model'}
                </div>
                <div className="cfg-row__sub">
                  Route operators through OpenRouter (Claude, Gemini, GPT-4.1, DeepSeek, Llama, Grok) or any OpenAI-compatible endpoint.
                </div>
              </div>
              <button
                type="button"
                className="cfg-btn cfg-btn--primary"
                onClick={() => {
                  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) { try { navigator.vibrate(8); } catch {} }
                  openAppSettings('models');
                }}
              >
                Configure BYOM
              </button>
            </div>
            <div className="cfg-row">
              <div className="cfg-row__text">
                <div className="cfg-row__title">Composio App Marketplace & Triggers</div>
                <div className="cfg-row__sub">Powers 1,000+ app connectors, OAuth sign-in, and event triggers via <code className="cfg-code">COMPOSIO_API_KEY</code>.</div>
              </div>
              <span className={`cfg-chip${p?.hasComposioKey ? '' : ' cfg-chip--muted'}`}>{p?.hasComposioKey ? 'Configured' : 'Catalog preview'}</span>
            </div>
            <div className="cfg-row">
              <div className="cfg-row__text">
                <div className="cfg-row__title">Orgo Cloud Computer</div>
                <div className="cfg-row__sub">Provides persistent Linux desktops and isolated Xvfb screens via <code className="cfg-code">ORGO_API_KEY</code>.</div>
              </div>
              <span className={`cfg-chip${p?.hasOrgoKey ? '' : ' cfg-chip--muted'}`}>{p?.hasOrgoKey ? 'Configured' : 'Not configured'}</span>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------

function AccountModelsSection() {
  const [personal, setPersonal] = useState<Awaited<ReturnType<typeof configApi.personalModel>>>();
  const [key, setKey] = useState('');
  const [model, setModel] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const loadConfig = useConfigUI((s) => s.loadLlmConfig);
  const checkAuth = useStore((s) => s.checkAuth);
  useEffect(() => {
    let alive = true;
    void configApi.personalModel().then((result) => {
      if (alive) { setPersonal(result); setModel(result.defaultModel); }
    }).catch((error: Error) => { if (alive) setStatus(error.message); });
    return () => { alive = false; };
  }, []);
  const save = async (remove = false) => {
    setBusy(true);
    setStatus('');
    try {
      const next = await configApi.savePersonalModel(model.trim(), remove ? '' : key.trim() || undefined);
      setPersonal(next);
      setKey('');
      setStatus(remove ? 'Personal key removed.' : 'Personal OpenRouter settings saved.');
      await Promise.all([loadConfig(), checkAuth()]);
    } catch (error) { setStatus((error as Error).message); }
    finally { setBusy(false); }
  };
  const test = async () => {
    setBusy(true);
    setStatus('');
    try {
      const result = await configApi.testPersonalModel();
      setStatus(result.ok ? `Connected using ${result.model}.` : result.error ?? 'Could not connect to OpenRouter.');
    } catch (error) { setStatus((error as Error).message); }
    finally { setBusy(false); }
  };
  return <>
    <PageHead title="Personal OpenRouter" sub="Use your own OpenRouter key for your chats, routines, and memories." />
    <section className="cfg-section">
      {personal && <form className="signin__dev" onSubmit={(event) => { event.preventDefault(); void save(); }}>
        <input className="text-input" aria-label="Personal OpenRouter API key" type="password"
          placeholder={personal.hasKey ? 'OpenRouter key saved' : 'OpenRouter API key'}
          value={key} onChange={(event) => setKey(event.target.value)} autoComplete="off" />
        <input className="text-input" aria-label="Personal default model" placeholder="OpenRouter model ID"
          value={model} onChange={(event) => setModel(event.target.value)} />
        <button className="cfg-btn" type="submit" disabled={busy || (!personal.active && !key.trim())}>Save personal settings</button>
        {personal.hasKey && <>
          <button className="cfg-btn cfg-btn--secondary" type="button" disabled={busy} onClick={() => void test()}>Test saved key</button>
          <ConfirmButton className="cfg-btn cfg-btn--secondary" confirmLabel="Confirm remove key" onConfirm={async () => { if (!busy) await save(true); }}>Remove key</ConfirmButton>
        </>}
      </form>}
      {status && <p role="status" className="cfg-row__sub">{status}</p>}
    </section>
    {personal?.canManageStudio && <ModelsSection />}
  </>;
}

function ModelsSection() {
  const [llmConfig, setLlmConfig] = useState<Awaited<ReturnType<typeof configApi.studioLlmConfig>>>();
  const loadEffectiveConfig = useConfigUI((s) => s.loadLlmConfig);
  const curatedModels = useConfigUI((s) => s.curatedModels);
  const remoteModels = useConfigUI((s) => s.remoteModels);
  const loadModels = useConfigUI((s) => s.loadModels);

  const [provider, setProvider] = useState<LlmProvider>(llmConfig?.provider ?? 'openrouter');
  const [defaultModel, setDefaultModel] = useState(llmConfig?.defaultModel ?? 'anthropic/claude-3.7-sonnet');
  const [openrouterKey, setOpenrouterKey] = useState('');
  const [customBaseUrl, setCustomBaseUrl] = useState(llmConfig?.customBaseUrl ?? '');
  const [customApiKey, setCustomApiKey] = useState('');
  const [xaiKey, setXaiKey] = useState('');
  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'free' | 'vision' | 'fast'>('all');
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => {
    let alive = true;
    void configApi.studioLlmConfig().then((result) => { if (alive) setLlmConfig(result); })
      .catch((error: Error) => { if (alive) setStatusMsg({ ok: false, text: error.message }); });
    return () => { alive = false; };
  }, []);
  const customApiKeyRef = useRef<HTMLInputElement>(null);
  const defaultModelRef = useRef<HTMLInputElement>(null);

  const blurMobileKeyboard = () => {
    if (typeof window !== 'undefined' && window.innerWidth <= 900) {
      const ae = document.activeElement;
      if (ae instanceof HTMLElement && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) {
        ae.blur();
      }
    }
  };

  useEffect(() => {
    if (!curatedModels.length) void loadModels();
  }, [curatedModels.length, loadModels]);

  useEffect(() => {
    if (llmConfig) {
      setProvider(llmConfig.provider);
      setDefaultModel(llmConfig.defaultModel);
      setCustomBaseUrl(llmConfig.customBaseUrl);
    }
  }, [llmConfig]);

  const save = async (overrideModel?: string) => {
    if (saving) return;
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(12); } catch {}
    }
    blurMobileKeyboard();
    setSaving(true);
    setStatusMsg(null);
    try {
      const payload: Parameters<typeof configApi.saveLlmConfig>[0] = {
        provider,
        defaultModel: (overrideModel ?? defaultModel).trim(),
        customBaseUrl: customBaseUrl.trim(),
      };
      if (openrouterKey.trim()) payload.openrouterKey = openrouterKey.trim();
      if (customApiKey.trim()) payload.customApiKey = customApiKey.trim();
      if (xaiKey.trim()) payload.xaiKey = xaiKey.trim();

      const updated = await configApi.saveLlmConfig(payload);
      setLlmConfig(updated);
      await loadEffectiveConfig();
      setOpenrouterKey('');
      setCustomApiKey('');
      setXaiKey('');
      setStatusMsg({ ok: true, text: `Saved BYOM configuration (${updated.provider.toUpperCase()} · ${updated.defaultModel})` });
      return true;
    } catch (e: any) {
      setStatusMsg({ ok: false, text: e?.message ?? 'Failed to save configuration' });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const testConn = async () => {
    if (testing || saving) return;
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(10); } catch {}
    }
    blurMobileKeyboard();
    setTesting(true);
    setStatusMsg(null);
    try {
      // Save any pending inputs first so the test uses them
      if (openrouterKey.trim() || customApiKey.trim() || xaiKey.trim() || defaultModel !== llmConfig?.defaultModel || provider !== llmConfig?.provider || customBaseUrl.trim() !== (llmConfig?.customBaseUrl ?? '')) {
        if (!await save()) return;
      }
      const res = await configApi.testLlm();
      if (res.ok) {
        setStatusMsg({ ok: true, text: `Connected to ${res.model} (${res.latencyMs}ms): "${res.reply}"` });
      } else {
        setStatusMsg({ ok: false, text: `Connection test failed: ${res.error}` });
      }
    } catch (e: any) {
      setStatusMsg({ ok: false, text: e?.message ?? 'Test failed' });
    } finally {
      setTesting(false);
    }
  };

  const { allModels, totalCount, freeCount } = useMemo(() => {
    const q = search.trim().toLowerCase();
    const seen = new Set<string>();
    const unique = [...curatedModels, ...remoteModels].filter((m) => {
      if (seen.has(m.id)) return false;
      seen.add(m.id);
      return true;
    });

    const isFree = (m: (typeof unique)[0]) => m.id.includes(':free') || (m.badge && m.badge.toLowerCase().includes('free'));
    const freeTotal = unique.filter(isFree).length;

    let filtered = unique;
    if (filterTab === 'free') {
      filtered = filtered.filter(isFree);
    } else if (filterTab === 'vision') {
      filtered = filtered.filter((m) => m.vision);
    } else if (filterTab === 'fast') {
      filtered = filtered.filter((m) => m.name.toLowerCase().includes('flash') || m.name.toLowerCase().includes('mini') || m.id.includes('flash') || m.id.includes('mini'));
    }

    if (q) {
      filtered = filtered.filter((m) =>
        m.id.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.provider.toLowerCase().includes(q) ||
        (m.badge && m.badge.toLowerCase().includes(q))
      );
    }

    return {
      allModels: filtered.slice(0, 80),
      totalCount: unique.length,
      freeCount: freeTotal,
    };
  }, [curatedModels, remoteModels, search, filterTab]);

  return (
    <>
      <PageHead
        title="Models & OpenRouter (BYOM)"
        sub="Bring Your Own Model to TideBot. Use OpenRouter for 250+ frontier models (Claude, Gemini, GPT-4.1, DeepSeek, Llama, Grok) or connect any custom OpenAI-compatible server."
      />

      <section className="cfg-section">
        <div className="cfg-section__label">1. Select Model Provider</div>
        <div className="byom-provider-grid">
          <button
            type="button"
            className={`byom-provider-card${provider === 'openrouter' ? ' is-active' : ''}`}
            aria-pressed={provider === 'openrouter'}
            onClick={() => {
              if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                try { navigator.vibrate(8); } catch {}
              }
              blurMobileKeyboard();
              setProvider('openrouter');
              setStatusMsg(null);
              if (defaultModel === 'grok-4.7') setDefaultModel('anthropic/claude-3.7-sonnet');
            }}
          >
            <div className="byom-provider-card__top">
              <span className="byom-provider-card__title">OpenRouter</span>
              <span className="tideos-pill tideos-pill--glow">Recommended</span>
            </div>
            <div className="byom-provider-card__sub">
              One API key for Claude 3.7/4, Gemini 2.5 Pro, GPT-4.1, DeepSeek R1/V3, Llama 4, and Grok 3.
            </div>
          </button>

          <button
            type="button"
            className={`byom-provider-card${provider === 'custom' ? ' is-active' : ''}`}
            aria-pressed={provider === 'custom'}
            onClick={() => {
              if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                try { navigator.vibrate(8); } catch {}
              }
              blurMobileKeyboard();
              setProvider('custom');
              setStatusMsg(null);
            }}
          >
            <div className="byom-provider-card__top">
              <span className="byom-provider-card__title">Custom Endpoint</span>
              <span className="tideos-pill">OpenAI API</span>
            </div>
            <div className="byom-provider-card__sub">
              Connect Ollama, LM Studio, vLLM, OpenAI, Together, or Groq via Base URL.
            </div>
          </button>

          <button
            type="button"
            className={`byom-provider-card${provider === 'xai' ? ' is-active' : ''}`}
            aria-pressed={provider === 'xai'}
            onClick={() => {
              if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                try { navigator.vibrate(8); } catch {}
              }
              blurMobileKeyboard();
              setProvider('xai');
              setStatusMsg(null);
              if (defaultModel.includes('/')) setDefaultModel('grok-4.7');
            }}
          >
            <div className="byom-provider-card__top">
              <span className="byom-provider-card__title">xAI Direct</span>
              <span className="tideos-pill">Responses API</span>
            </div>
            <div className="byom-provider-card__sub">
              Direct xAI `/v1/responses` engine with native Grok models.
            </div>
          </button>
        </div>
      </section>

      <section className="cfg-section">
        <div className="cfg-section__label">2. Credentials & Default Model</div>
        <div className="cfg-card cfg-card--padded">
          {provider === 'openrouter' && (
            <div className="cfg-field">
              <label className="cfg-field__label">
                OpenRouter API Key
                {llmConfig?.hasOpenrouterKey && (
                  <span className="cfg-chip" style={{ marginLeft: 8 }}>Active: {llmConfig.openrouterKeyHint}</span>
                )}
              </label>
              <input
                type="password"
                className="cfg-input"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="off"
                enterKeyHint="next"
                placeholder={llmConfig?.hasOpenrouterKey ? 'Paste new key to replace saved key (sk-or-v1-...)' : 'sk-or-v1-...'}
                value={openrouterKey}
                onChange={(e) => { setOpenrouterKey(e.target.value); if (statusMsg) setStatusMsg(null); }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    defaultModelRef.current?.focus();
                  }
                }}
              />
              <div className="cfg-field__hint">
                Get an API key at <a href="https://openrouter.ai/keys" target="_blank" rel="noreferrer">openrouter.ai/keys</a>. Stored locally in your TideBot SQLite database (or set <code className="cfg-code">OPENROUTER_API_KEY</code> in <code className="cfg-code">.env</code>).
              </div>
            </div>
          )}

          {provider === 'custom' && (
            <>
              <div className="cfg-field">
                <label className="cfg-field__label">OpenAI-Compatible Base URL</label>
                <input
                  type="url"
                  inputMode="url"
                  className="cfg-input"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  placeholder="e.g. http://localhost:11434/v1 or https://api.openai.com/v1"
                  value={customBaseUrl}
                  onChange={(e) => { setCustomBaseUrl(e.target.value); if (statusMsg) setStatusMsg(null); }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      customApiKeyRef.current?.focus();
                    }
                  }}
                />
              </div>
              <div className="cfg-field">
                <label className="cfg-field__label">
                  API Key (optional for local Ollama/LM Studio)
                  {llmConfig?.hasCustomKey && (
                    <span className="cfg-chip" style={{ marginLeft: 8 }}>Active: {llmConfig.customKeyHint}</span>
                  )}
                </label>
                <input
                  ref={customApiKeyRef}
                  type="password"
                  className="cfg-input"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  autoComplete="off"
                  enterKeyHint="next"
                  placeholder="sk-..."
                  value={customApiKey}
                  onChange={(e) => { setCustomApiKey(e.target.value); if (statusMsg) setStatusMsg(null); }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      defaultModelRef.current?.focus();
                    }
                  }}
                />
              </div>
            </>
          )}

          {provider === 'xai' && (
            <div className="cfg-field">
              <label className="cfg-field__label">
                xAI API Key
                {llmConfig?.hasXaiKey && (
                  <span className="cfg-chip" style={{ marginLeft: 8 }}>Active: {llmConfig.xaiKeyHint}</span>
                )}
              </label>
              <input
                type="password"
                className="cfg-input"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="off"
                enterKeyHint="next"
                placeholder={llmConfig?.hasXaiKey ? 'Paste new xAI key to replace saved key' : 'xai-...'}
                value={xaiKey}
                onChange={(e) => { setXaiKey(e.target.value); if (statusMsg) setStatusMsg(null); }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    defaultModelRef.current?.focus();
                  }
                }}
              />
            </div>
          )}

          <div className="cfg-field" style={{ marginTop: 14 }}>
            <label className="cfg-field__label">Global Default Model ID</label>
            <input
              ref={defaultModelRef}
              type="text"
              className="cfg-input"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="done"
              placeholder="e.g. anthropic/claude-3.7-sonnet"
              value={defaultModel}
              onChange={(e) => { setDefaultModel(e.target.value); if (statusMsg) setStatusMsg(null); }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void save();
                }
              }}
            />
            <div className="cfg-field__hint">
              Every operator uses this model unless you assign a specific model override in that operator’s settings or chat header.
            </div>
          </div>

          <div className="byom-actions">
            <button type="button" className="cfg-btn cfg-btn--primary" disabled={saving || testing} onClick={() => void save()}>
              {saving ? 'Saving…' : 'Save Configuration'}
            </button>
            <button type="button" className="cfg-btn cfg-btn--secondary" disabled={testing || saving} onClick={() => void testConn()}>
              {testing ? 'Pinging Model…' : 'Test Connection'}
            </button>
          </div>

          {statusMsg && (
            <div className={`byom-status ${statusMsg.ok ? 'is-ok' : 'is-err'}`} role={statusMsg.ok ? 'status' : 'alert'}>
              {statusMsg.text}
            </div>
          )}
        </div>
      </section>

      <section className="cfg-section">
        <div className="cfg-section__label-row">
          <span className="cfg-section__label">3. OpenRouter Model Catalog ({totalCount || curatedModels.length + remoteModels.length} available)</span>
          <input
            type="search"
            enterKeyHint="search"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="cfg-input byom-search"
            placeholder="Filter models (e.g. claude, gemini, deepseek, gpt-4.1, llama)…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && window.innerWidth <= 900) {
                e.preventDefault();
                e.currentTarget.blur();
              }
            }}
          />
        </div>

        <div className="byom-filter-tabs" role="tablist" aria-label="Model filters">
          <button
            type="button"
            role="tab"
            aria-selected={filterTab === 'all'}
            className={`byom-filter-tab${filterTab === 'all' ? ' is-active' : ''}`}
            onClick={(e) => {
              if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                try { navigator.vibrate(8); } catch {}
              }
              if (window.innerWidth <= 900 && document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
              setFilterTab('all');
              e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
            }}
          >
            All Models ({totalCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filterTab === 'free'}
            className={`byom-filter-tab byom-filter-tab--free${filterTab === 'free' ? ' is-active' : ''}`}
            onClick={(e) => {
              if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                try { navigator.vibrate(8); } catch {}
              }
              if (window.innerWidth <= 900 && document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
              setFilterTab('free');
              e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
            }}
          >
            🎁 100% Free (:free) ({freeCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filterTab === 'vision'}
            className={`byom-filter-tab${filterTab === 'vision' ? ' is-active' : ''}`}
            onClick={(e) => {
              if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                try { navigator.vibrate(8); } catch {}
              }
              if (window.innerWidth <= 900 && document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
              setFilterTab('vision');
              e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
            }}
          >
            👁️ Vision
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filterTab === 'fast'}
            className={`byom-filter-tab${filterTab === 'fast' ? ' is-active' : ''}`}
            onClick={(e) => {
              if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                try { navigator.vibrate(8); } catch {}
              }
              if (window.innerWidth <= 900 && document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
              setFilterTab('fast');
              e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
            }}
          >
            ⚡ Fast
          </button>
        </div>

        <div className="byom-model-grid">
          {allModels.length === 0 ? (
            <div className="cfg-empty" style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <span>No models match “{search || filterTab}”.</span>
              <button
                type="button"
                className="cfg-btn cfg-btn--secondary"
                onClick={() => {
                  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) { try { navigator.vibrate(8); } catch {} }
                  setSearch('');
                  setFilterTab('all');
                }}
              >
                Clear filters
              </button>
            </div>
          ) : allModels.map((m) => {
            const active = defaultModel === m.id;
            const isFree = m.id.includes(':free') || (m.badge && m.badge.toLowerCase().includes('free'));
            return (
              <button
                key={m.id}
                type="button"
                className={`byom-model-card${active ? ' is-active' : ''}${isFree ? ' is-free' : ''}`}
                aria-pressed={active}
                disabled={saving}
                onClick={() => {
                  if (saving) return;
                  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                    try { navigator.vibrate(10); } catch {}
                  }
                  setDefaultModel(m.id);
                  void save(m.id);
                }}
              >
                <div className="byom-model-card__top">
                  <span className="byom-model-card__name">
                    {active && <span className="byom-model-card__check" aria-hidden="true">✓ </span>}
                    {m.name}
                  </span>
                  <div className="byom-model-card__badges">
                    {isFree && <span className="byom-model-card__free-tag">FREE</span>}
                    {m.badge && <span className="byom-model-card__badge">{m.badge}</span>}
                  </div>
                </div>
                <div className="byom-model-card__id">{m.id}</div>
                <div className="byom-model-card__meta">
                  <span>{m.provider}</span>
                  <span>•</span>
                  <span>{Math.round(m.contextLength / 1000)}k ctx</span>
                  {m.vision && (
                    <>
                      <span>•</span>
                      <span>Vision</span>
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}

// ---------------------------------------------------------------------------

const screenLabel = (id: string) => (id === 'default' ? 'Main screen' : `Screen ${Number(id.replace('screen-', '')) - 98 || id}`);

function ComputerSection() {
  const computer = useStore((s) => s.computer);
  const bots = useStore((s) => s.bots);
  const [details, setDetails] = useState<ComputerDetails | null>(null);
  const [busy, setBusy] = useState<'wake' | 'sleep' | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const load = useCallback(() => { configApi.computerDetails().then(setDetails).catch(() => {}); }, []);
  useEffect(() => { load(); }, [load, computer?.status, computer?.screens.length]);

  const status = computer?.status ?? details?.computer.status;
  const running = status === 'running';
  const transitioning = status === 'starting' || status === 'resuming' || status === 'creating' || status === 'suspending';
  const act = async (kind: 'wake' | 'sleep') => {
    if (busy) return;
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(10); } catch {}
    }
    setBusy(kind); setNote(null);
    try { kind === 'wake' ? await configApi.wake() : await configApi.sleep(); }
    catch (e) { setNote((e as Error).message); }
    finally { setBusy(null); }
  };
  const byId = new Map(bots.map((b) => [b.id, b]));

  return (
    <>
      <PageHead title="Computer" sub="Your Operators share one cloud computer. Each Operator works on its own isolated screen." />
      <section className="cfg-section">
        <div className="cfg-card">
          <div className="cfg-row">
            <span className={`computer-status-dot is-${running ? 'on' : transitioning ? 'busy' : 'off'}`} aria-hidden />
            <div className="cfg-row__text">
              <div className="cfg-row__title">Operators’ computer · {computerStatusText(computer ?? null)}</div>
              <div className="cfg-row__sub">
                {details ? `Goes to sleep after ${details.hibernation.idleMinutes} idle minutes when nobody is watching. Starts again on its own once an Operator has work.` : 'Checking…'}
              </div>
            </div>
            {running || status === 'suspending' ? (
              <button type="button" className="cfg-btn cfg-btn--secondary" disabled={!running || !!busy} onClick={() => act('sleep')}>{busy === 'sleep' || status === 'suspending' ? 'Going to sleep…' : 'Sleep'}</button>
            ) : (
              <button type="button" className="cfg-btn cfg-btn--primary" disabled={transitioning || !!busy} onClick={() => act('wake')}>{busy === 'wake' || transitioning ? 'Waking…' : 'Wake'}</button>
            )}
          </div>
          {computer?.error && status === 'error' && <div className="cfg-error cfg-error--inset" role="alert">{computer.error}</div>}
          {note && <div className="cfg-error cfg-error--inset" role="alert">{note}</div>}
        </div>
      </section>

      <section className="cfg-section">
        <div className="cfg-section__label">Screens in use</div>
        <div className="cfg-card">
          {!details ? <div className="cfg-empty cfg-empty--flat">Loading…</div> : details.screens.length === 0 ? (
            <div className="cfg-empty cfg-empty--flat">No Operator has used the computer yet.</div>
          ) : details.screens.map((s) => {
            const bot = byId.get(s.botId);
            return (
              <div key={s.botId} className="cfg-row">
                {bot ? <BotAvatarFor bot={bot} size={28} /> : <span className="cfg-row__ph" />}
                <div className="cfg-row__text">
                  <div className="cfg-row__title">{bot?.name ?? 'Removed Operator'}</div>
                  <div className="cfg-row__sub">{screenLabel(s.screenId)} · used {relativeShort(s.lastUsedAt) === 'now' ? 'just now' : `${relativeShort(s.lastUsedAt)}${/^\d/.test(relativeShort(s.lastUsedAt)) ? ' ago' : ''}`}</div>
                </div>
                <ConfirmButton
                  className="cfg-btn cfg-btn--secondary"
                  confirmLabel="Reset screen"
                  disabled={!running}
                  title={running ? 'Closes everything open on this screen' : 'Wake the computer first'}
                  onConfirm={async () => {
                    try { await configApi.resetScreen(s.botId); setNote(null); load(); } catch (e) { setNote((e as Error).message); }
                  }}
                >
                  Reset
                </ConfirmButton>
              </div>
            );
          })}
        </div>
        <div className="cfg-field__hint">Reset closes every window on that Operator’s screen, so it starts clean next time. Up to 4 Operators can have a screen at once.</div>
      </section>
    </>
  );
}

// ---------------------------------------------------------------------------

function humanizeTool(slug: string): { app: string; action: string } {
  const parts = slug.split(/[_:]/).filter(Boolean);
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
  if (parts.length < 2) return { app: cap(slug), action: '' };
  return { app: cap(parts[0]), action: cap(parts.slice(1).join(' ')) };
}

function PermissionsSection() {
  const [policies, setPolicies] = useState<{ tool: string; mode: string }[] | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const load = useCallback(() => { configApi.policies().then((r) => setPolicies(r.policies)).catch(() => setPolicies([])); }, []);
  useEffect(() => { load(); }, [load]);
  return (
    <>
      <PageHead title="Permissions" sub="Actions your Operators can take without asking first. Remove one and they’ll ask again next time." />
      <section className="cfg-section">
        <div className="cfg-card">
          {policies === null ? <div className="cfg-empty cfg-empty--flat">Loading…</div> : policies.length === 0 ? (
            <div className="cfg-empty cfg-empty--flat">Nothing here yet. When you choose “Always allow” on an approval, it shows up here.</div>
          ) : policies.map((p) => {
            const h = humanizeTool(p.tool);
            const busy = removing === p.tool;
            return (
              <div key={p.tool} className="cfg-row">
                <div className="cfg-row__text">
                  <div className="cfg-row__title">{h.app}{h.action ? ` · ${h.action}` : ''}</div>
                  <div className="cfg-row__sub">{p.mode === 'always_allow' ? 'Always allowed' : p.mode === 'blocked' ? 'Never allowed' : 'Asks first'} · <code className="cfg-code">{p.tool}</code></div>
                </div>
                <button
                  type="button"
                  className="cfg-btn cfg-btn--secondary"
                  disabled={busy}
                  onClick={() => {
                    if (busy) return;
                    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                      try { navigator.vibrate(8); } catch {}
                    }
                    setRemoving(p.tool);
                    configApi.deletePolicy(p.tool)
                      .then(load)
                      .catch(() => useStore.getState().notify('Could not update permission — check connection'))
                      .finally(() => setRemoving(null));
                  }}
                >
                  {busy ? 'Removing…' : 'Ask again'}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}

// ---------------------------------------------------------------------------

function AppsSection() {
  const version = useStore((s) => s.connectionsVersion);
  const llmConfig = useConfigUI((s) => s.llmConfig);
  const setLlmConfig = useConfigUI((s) => s.setLlmConfig);
  const [apps, setApps] = useState<Toolkit[] | null>(null);
  const [canManageStudio, setCanManageStudio] = useState<boolean | 'unavailable'>();
  const [composioKey, setComposioKey] = useState('');
  const [savingKey, setSavingKey] = useState(false);
  const [testingKey, setTestingKey] = useState(false);
  const [keyNote, setKeyNote] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => { configApi.connectedApps().then((r) => setApps(r.connectedApps ?? [])).catch(() => setApps([])); }, [version]);
  useEffect(() => {
    let active = true;
    configApi.personalModel()
      .then(({ canManageStudio }) => { if (active) setCanManageStudio(canManageStudio === true); })
      .catch((error: unknown) => {
        if (active) setCanManageStudio(error instanceof ApiError && error.status === 403 ? false : 'unavailable');
      });
    return () => { active = false; };
  }, []);
  const openApps = () => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(8); } catch {}
    }
    useConfigUI.getState().closeAppSettings();
    useStore.getState().setModal('apps');
  };

  const blurMobileKeyboard = () => {
    if (typeof window !== 'undefined' && window.innerWidth <= 900) {
      const ae = document.activeElement;
      if (ae instanceof HTMLElement && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) {
        ae.blur();
      }
    }
  };

  const saveComposioKey = async () => {
    if (canManageStudio !== true || !composioKey.trim() || savingKey || testingKey) return;
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(12); } catch {}
    }
    blurMobileKeyboard();
    setSavingKey(true);
    setKeyNote(null);
    try {
      const updated = await configApi.saveLlmConfig({ composioKey: composioKey.trim() });
      setLlmConfig(updated);
      setComposioKey('');
      const st = useStore.getState();
      st.set({ connectionsVersion: st.connectionsVersion + 1 });
      setKeyNote({ ok: true, text: 'Saved Composio API key to .env and reloaded catalog.' });
    } catch (e: any) {
      setKeyNote({ ok: false, text: e?.message ?? 'Failed to save key' });
    } finally {
      setSavingKey(false);
    }
  };

  const testComposio = async () => {
    if (canManageStudio !== true || testingKey || savingKey) return;
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(10); } catch {}
    }
    blurMobileKeyboard();
    setTestingKey(true);
    setKeyNote(null);
    try {
      if (composioKey.trim()) {
        const updated = await configApi.saveLlmConfig({ composioKey: composioKey.trim() });
        setLlmConfig(updated);
        setComposioKey('');
      }
      const res = await configApi.testComposio();
      if (res.ok) {
        setKeyNote({ ok: true, text: `Composio connection verified (${res.latencyMs}ms).` });
        const st = useStore.getState();
        st.set({ connectionsVersion: st.connectionsVersion + 1 });
      } else {
        setKeyNote({ ok: false, text: res.error ?? 'Composio test failed' });
      }
    } catch (e: any) {
      setKeyNote({ ok: false, text: e?.message ?? 'Composio test failed' });
    } finally {
      setTestingKey(false);
    }
  };

  return (
    <>
      <PageHead title="Connected apps (Composio)" sub="Apps your Operators can use for you, like Gmail, Google Calendar, GitHub, Slack, Notion, and Linear." />
      <section className="cfg-section">
        <div className="cfg-section__label">Composio Engine Status</div>
        <div className="cfg-card cfg-card--padded">
          <div className="cfg-field">
            <div className="cfg-field__label">
              Composio API Key
              {llmConfig?.hasComposioKey ? (
                <span className="cfg-chip" style={{ marginLeft: 8 }}>{canManageStudio === true ? `Active: ${llmConfig.composioKeyHint}` : 'Configured'}</span>
              ) : (
                <span className="cfg-chip" style={{ marginLeft: 8, opacity: 0.7 }}>Unconfigured</span>
              )}
            </div>
            {canManageStudio === true ? <>
              <input
                aria-label="Composio API key"
                type="password"
                className="cfg-input"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="off"
                enterKeyHint="done"
                placeholder={llmConfig?.hasComposioKey ? 'Paste new key to replace saved COMPOSIO_API_KEY (ak_...)' : 'ak_...'}
                value={composioKey}
                onChange={(e) => { setComposioKey(e.target.value); if (keyNote) setKeyNote(null); }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (window.innerWidth <= 900) e.currentTarget.blur();
                    if (composioKey.trim()) void saveComposioKey();
                  }
                }}
              />
              <div className="cfg-field__hint">
                Get your key at <a href="https://app.composio.dev" target="_blank" rel="noreferrer">app.composio.dev</a>. Hot-reloads immediately without restarting the server.
              </div>
            </> : <p className="cfg-field__hint" role="status">
              {canManageStudio === false ? 'The studio owner or administrator manages the shared Composio key. You can connect your own apps once it is configured.'
                : canManageStudio === 'unavailable' ? 'Could not check studio permissions. Reopen Settings to try again.'
                : 'Checking studio permissions…'}
            </p>}
          </div>
          <div className="byom-actions">
            {canManageStudio === true && composioKey.trim() && (
              <button type="button" className="cfg-btn cfg-btn--primary" disabled={savingKey || testingKey} onClick={() => void saveComposioKey()}>
                {savingKey ? 'Saving…' : 'Save Key'}
              </button>
            )}
            {canManageStudio === true && <button type="button" className="cfg-btn cfg-btn--secondary" disabled={testingKey || savingKey} onClick={() => void testComposio()}>
              {testingKey ? 'Verifying…' : 'Test Composio Catalog'}
            </button>}
            <button type="button" className="cfg-btn cfg-btn--primary" onClick={openApps}>
              Browse & Connect Apps
            </button>
          </div>
          {keyNote && (
            <div className={`byom-status ${keyNote.ok ? 'is-ok' : 'is-err'}`} role={keyNote.ok ? 'status' : 'alert'}>
              {keyNote.text}
            </div>
          )}
        </div>
      </section>

      <section className="cfg-section">
        <div className="cfg-section__label">Active App Connections</div>
        <div className="cfg-card">
          <div className="cfg-row">
            <div className="cfg-row__text">
              <div className="cfg-row__title">{apps === null ? 'Checking…' : apps.length ? `${apps.length} app${apps.length === 1 ? '' : 's'} connected` : 'No apps connected yet'}</div>
              <div className="cfg-row__sub">Operators ask before doing anything that changes data in an app.</div>
            </div>
            <button type="button" className="cfg-btn cfg-btn--primary" onClick={openApps}>{apps?.length ? 'Manage apps' : 'Connect apps'}</button>
          </div>
          {apps?.map((a) => (
            <div key={a.slug} className="cfg-row">
              <ToolkitLogo name={a.name} logo={a.logo} size={28} radius={7} />
              <div className="cfg-row__text">
                <div className="cfg-row__title">{a.name}</div>
                {a.description && <div className="cfg-row__sub">{a.description}</div>}
              </div>
              <span className="cfg-chip">Connected</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

// ---------------------------------------------------------------------------

function AccountSection() {
  const user = useStore((s) => s.user);
  const [canInvite, setCanInvite] = useState(false);
  const [email, setEmail] = useState('');
  const [invite, setInvite] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    void configApi.personalModel().then((result) => { if (alive) setCanInvite(result.canInvite); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const initials = (user?.name ?? user?.email ?? '?').trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  return (
    <>
      <PageHead title="Account" />
      <section className="cfg-section">
        <div className="cfg-card">
          <div className="cfg-row">
            <span className="account__initials">{initials}</span>
            <div className="cfg-row__text">
              <div className="cfg-row__title">{user?.name}</div>
              <div className="cfg-row__sub">{user?.email}</div>
            </div>
            <ConfirmButton
              className="cfg-btn cfg-btn--secondary"
              confirmLabel="Confirm sign out"
              onConfirm={async () => {
                try {
                  await configApi.logout();
                  location.reload();
                } catch {
                  useStore.getState().notify('Could not sign out. Try again.');
                }
              }}
            >
              Sign out
            </ConfirmButton>
          </div>
        </div>
      </section>
      {canInvite && <section className="cfg-section">
        <span className="cfg-section__label">Invite a user</span>
        <form className="signin__dev" onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setInvite('');
          setStatus('');
          try {
            const result = await api.createInvite(email.trim());
            setInvite(result.code);
            setStatus('This code expires in 24 hours and can be used once.');
          } catch (error) { setStatus((error as Error).message); }
          finally { setBusy(false); }
        }}>
          <input className="text-input" type="email" aria-label="Invitee email" placeholder="Email address"
            value={email} onChange={(event) => setEmail(event.target.value)} required />
          <button className="cfg-btn" type="submit" disabled={busy}>Create invite code</button>
        </form>
        {invite && <input className="text-input" aria-label="Invite code to share" readOnly value={invite} onFocus={(event) => event.target.select()} />}
        {status && <p className="cfg-row__sub" role="status">{status}</p>}
      </section>}
    </>
  );
}
