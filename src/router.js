import { useEffect, useState } from 'react';

/**
 * Detects whether the app is hosted under a subdirectory like /OCEP (XAMPP Apache)
 * or root / (Vite dev server).
 */
export function getBasePath() {
  if (typeof window === 'undefined') return '';
  const pathname = window.location.pathname;
  const match = pathname.match(/^\/ocep(?:\/|$)/i);
  return match ? '/OCEP' : '';
}

/**
 * Extracts the clean normalized application route from window.location.
 * Handles subpaths (/login, /dashboard, /register) and hash fallbacks.
 */
export function getCurrentRoute() {
  if (typeof window === 'undefined') return '/';

  // Check hash-based routing first if present (e.g. #/login, #login)
  const hash = window.location.hash || '';
  if (hash.startsWith('#/')) {
    const cleanHash = hash.slice(1).toLowerCase();
    if (cleanHash === '/login' || cleanHash === '/dashboard' || cleanHash === '/register') {
      return cleanHash;
    }
  } else if (hash === '#login') {
    return '/login';
  } else if (hash === '#register') {
    return '/register';
  } else if (hash === '#dashboard') {
    return '/dashboard';
  }

  const base = getBasePath();
  let pathname = window.location.pathname;

  if (base && pathname.toLowerCase().startsWith(base.toLowerCase())) {
    pathname = pathname.slice(base.length);
  }

  if (!pathname.startsWith('/')) {
    pathname = '/' + pathname;
  }

  // Remove trailing slash for consistency (except root /)
  if (pathname.length > 1 && pathname.endsWith('/')) {
    pathname = pathname.slice(0, -1);
  }

  const normalized = pathname.toLowerCase();
  if (normalized === '/login') return '/login';
  if (normalized === '/register') return '/register';
  if (normalized === '/dashboard' || normalized.startsWith('/dashboard/')) return normalized;

  return '/';
}

/**
 * Programmatically navigate to a route path with HTML5 History API.
 * e.g. navigateTo('/login') -> sets URL to /OCEP/login or /login.
 */
export function navigateTo(targetPath, replace = false) {
  if (typeof window === 'undefined') return;

  const base = getBasePath();
  let clean = targetPath.startsWith('/') ? targetPath : '/' + targetPath;

  // Preserve anchor if navigating within landing page
  let fullUrl = base + clean;
  if (clean === '/' && window.location.hash && !window.location.hash.startsWith('#/')) {
    fullUrl += window.location.hash;
  }

  if (replace) {
    window.history.replaceState({}, '', fullUrl);
  } else {
    window.history.pushState({}, '', fullUrl);
  }

  window.dispatchEvent(new Event('popstate'));
}

/**
 * React hook that subscribes to route changes.
 * Returns [currentRoute, navigateTo].
 */
export function useRoute() {
  const [route, setRoute] = useState(() => getCurrentRoute());

  useEffect(() => {
    const onLocationChange = () => {
      setRoute(getCurrentRoute());
    };

    window.addEventListener('popstate', onLocationChange);
    window.addEventListener('hashchange', onLocationChange);

    return () => {
      window.removeEventListener('popstate', onLocationChange);
      window.removeEventListener('hashchange', onLocationChange);
    };
  }, []);

  return [route, navigateTo];
}

