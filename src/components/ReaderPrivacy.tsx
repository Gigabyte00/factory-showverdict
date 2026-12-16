'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';

const CHOICE = '__Host-site_choice';
const ADS = '__Host-site_ads';
const YES = 'v1.allow';
const NO = 'v1.decline';
const AGE = 180 * 86400;
type State = 'ask' | 'allow' | 'decline' | 'signal' | 'blocked';
type Preference = { state: State; ads: boolean };
type Controls = Preference & { advertising: boolean; choose: (key: string, value: string) => void };
const initial: Preference = { state: 'ask', ads: false };
const Choices = createContext<Controls | null>(null);

function read(name: string) {
  const entries = document.cookie.split(';').map(part => part.trim()).filter(part => part.startsWith(name + '='));
  return entries.length === 1 ? entries[0].slice(name.length + 1) : '';
}

function preferences(advertising: boolean): Preference {
  try {
    const browser = navigator as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };
    if (browser.globalPrivacyControl || [browser.doNotTrack, browser.msDoNotTrack, (window as Window & { doNotTrack?: string }).doNotTrack]
      .some(value => value === '1' || value === 'yes')) return { state: 'signal', ads: false };
    if (navigator.cookieEnabled) {
      const value = read(CHOICE);
      const state = value === YES ? 'allow' : value === NO ? 'decline' : 'ask';
      return { state, ads: state === 'allow' && advertising && read(ADS) === YES };
    }
  } catch { /* Unavailable storage never grants permission. */ }
  return { state: 'blocked', ads: false };
}

// Optional client telemetry checks the live choice at the point of use.
export function analyticsAllowed() {
  return preferences(false).state === 'allow';
}

function setCookie(name: string, value: string, domain = '') {
  document.cookie = name + '=' + value + '; Path=/; Max-Age=' + (value ? AGE : 0) + '; Secure; SameSite=Lax' + domain;
}

function clearOptional({ state, ads }: Preference) {
  const analytics = /^(_ga(?:_.*)?|_gid|_gat.*|_gac_.*|__fattr)$/;
  const marketing = /^(__adclick|_fbp|_fbc|_uetvid|_uetsid|_uetmsclkid|_ttp|_tt_enable_cookie|ttcsid.*|_pin_unauth|_derived_epik|_gcl_.*)$/;
  try {
    const host = location.hostname;
    for (const entry of document.cookie.split(';')) {
      const name = entry.trim().split('=')[0];
      if (name === CHOICE && state === 'signal' && read(CHOICE) === YES) setCookie(CHOICE, '');
      if (name === ADS && state !== 'allow') setCookie(ADS, '');
      if ((state !== 'allow' && analytics.test(name)) || (!ads && marketing.test(name))) {
        setCookie(name, '');
        for (const domain of new Set([host, host.replace(/^www\./, '')])) setCookie(name, '', '; Domain=' + domain);
      }
    }
  } catch { /* Restricted browser cookie jar. */ }
  if (!ads) {
    try {
      for (const key of ['_uetvid', '_uetsid', '_uetmsclkid', '_uetvid_exp', '_uetsid_exp', '_uetmsclkid_exp', '_pin_unauth', '_derived_epik']) {
        if (localStorage.getItem(key) !== null) localStorage.removeItem(key);
      }
    } catch { /* No storage access. */ }
  }
}

export function ReaderPrivacy({ gaId, advertising = false, children }: {
  gaId?: string; advertising?: boolean; children: ReactNode;
}) {
  const [choice, setChoice] = useState<Preference>(initial);
  const active = useRef(initial);
  const channel = useRef<BroadcastChannel | null>(null);
  const sync = useCallback((blocked = false) => {
    const next: Preference = blocked ? { state: 'blocked', ads: false } : preferences(advertising);
    const old = active.current;
    active.current = next;
    if (gaId) Reflect.set(window, 'ga-disable-' + gaId, next.state !== 'allow');
    clearOptional(next);
    if (old.state !== next.state || old.ads !== next.ads) {
      setChoice(next);
      // Unmounting cannot dispose already-running scripts and document listeners.
      if ((old.state === 'allow' && next.state !== 'allow') || (old.ads && !next.ads)) location.reload();
    }
  }, [advertising, gaId]);

  useEffect(() => {
    const refresh = () => sync();
    refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', refresh);
    try {
      channel.current = new BroadcastChannel('site-privacy-v1');
      channel.current.onmessage = refresh;
    } catch { /* Focus and visibility changes also refresh choices. */ }
    const timer = window.setInterval(() => { if (active.current.state === 'allow') refresh(); }, 15000);
    return () => {
      channel.current?.close();
      channel.current = null;
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pageshow', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [sync]);

  function choose(key: string, value: string) {
    const before = preferences(advertising);
    if (before.state === 'signal' || before.state === 'blocked' || (key === ADS && (!advertising || before.state !== 'allow'))) {
      sync();
      return;
    }
    let failed = true;
    try {
      setCookie(key, value);
      failed = read(key) !== value;
      if (failed) setCookie(key, '');
      channel.current?.postMessage('refresh');
    } catch { /* The default is off when a choice cannot be saved. */ }
    sync(failed);
  }

  return <Choices.Provider value={{ ...choice, advertising, choose }}>{children}</Choices.Provider>;
}

// No optional script, preload or analytics component mounts during server rendering.
export function Measurement({ children, ads = false }: { children: ReactNode; ads?: boolean }) {
  const choice = useContext(Choices);
  return choice?.state === 'allow' && (!ads || choice.ads) ? <>{children}</> : null;
}

export function PrivacyChoices() {
  const choice = useContext(Choices);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  if (!choice) return null;
  const { state, ads, advertising, choose } = choice;
  const canChoose = state !== 'signal' && state !== 'blocked';
  const status = {
    ask: 'Analytics off. Allow cookies to measure visits and shopping link clicks?',
    allow: 'Analytics on',
    decline: 'Analytics off',
    signal: 'Analytics off by browser request',
    blocked: 'Analytics off. Cookie preferences unavailable.',
  }[state];
  function save(e: MouseEvent<HTMLButtonElement>, key: string, value: string) {
    if (!e.isTrusted) return;
    choose(key, value);
    setOpen(false);
    toggle.current?.focus({ preventScroll: true });
  }

  return (
    <section aria-label="Privacy choices" data-privacy-root="" data-state={state}>
      <style>{`
        [data-privacy-root] { color-scheme:light; background:#f4f7f8; color:#172d38; text-align:center; font:400 14px/1.4 system-ui,sans-serif; padding:4px 10px; }
        [data-privacy-root] .privacy-row { display:flex; justify-content:center; flex-wrap:wrap; align-items:center; column-gap:8px; row-gap:4px; }
        [data-privacy-root] button { appearance:none; border:1px solid #536772; border-radius:6px; background:#fff; color:#172d38; padding:6px 10px; font:600 14px/1.3 system-ui,sans-serif; text-decoration:none; min-height:36px; cursor:pointer; }
        [data-privacy-root] button:hover { background:#e0e9ec; }
        [data-privacy-root] button:focus-visible { outline:3px solid #005b86; outline-offset:1px; }
        [data-privacy-root] button[data-privacy-action=settings] { background:transparent; border-color:transparent; text-decoration:underline; padding-inline:4px; }
        [data-privacy-root] p { font:inherit; color:inherit; margin:6px auto; max-width:70ch; }
      `}</style>
      <div className="privacy-row">
        <span data-privacy-status="" role="status">{status}{advertising && state === 'allow' && (ads ? ' · Ad measurement on' : ' · Ad measurement off')}</span>
        {canChoose && (state === 'ask' || open) && <>
          <button type="button" data-privacy-action="allow" onClick={e => save(e, CHOICE, YES)}>Allow analytics</button>
          <button type="button" data-privacy-action="decline" onClick={e => save(e, CHOICE, NO)}>Decline</button>
        </>}
        <button type="button" ref={toggle} data-privacy-action="settings" aria-expanded={open} aria-controls="privacy-details" onClick={() => setOpen(!open)}>Privacy settings</button>
      </div>
      <div id="privacy-details" hidden={!open}>
        <p>With permission, we use Google Analytics and site measurement tools to understand visits, page performance and shopping clicks. Reading and following links work either way. We remember your choice on this site for up to 180 days. Change it here anytime.</p>
        {state === 'signal' && <p>Your browser sends a privacy signal. We keep optional measurement off while it is enabled.</p>}
        {advertising && <p>Ad measurement is a separate choice after allowing analytics. It lets us save campaign identifiers and share activity with configured ad networks such as Microsoft, Meta, TikTok and Pinterest.</p>}
        {advertising && state === 'allow' && <div className="privacy-row">
          <button type="button" data-privacy-action="ads-allow" onClick={e => save(e, ADS, YES)}>Allow ad measurement</button>
          <button type="button" data-privacy-action="ads-decline" onClick={e => save(e, ADS, NO)}>Decline ad measurement</button>
        </div>}
      </div>
    </section>
  );
}
