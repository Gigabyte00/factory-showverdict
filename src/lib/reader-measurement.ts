// Optional site measurement is off unless the visitor explicitly opts in.
function optedIn(headers: Headers, key: string) {
  const cookies = (headers.get('cookie') || '').split(';').map(part => part.trim());
  const matches = cookies.filter(pair => pair.startsWith(key + '='));
  return matches.length === 1 && matches[0] === key + '=v1.allow';
}

export function speculative(req: Request) {
  const h = req.headers;
  return h.get('next-router-prefetch') === '1' || /prefetch/i.test(h.get('purpose') || '') || /prefetch/i.test(h.get('sec-purpose') || '');
}

export function measurementAllowed(req: Request) {
  const h = req.headers;
  return ![h.get('sec-gpc'), h.get('dnt')].some(v => v?.split(',').some(n => n.trim() === '1'))
    && optedIn(h, '__Host-site_choice');
}

export function adsAllowed(req: Request) {
  return measurementAllowed(req) && optedIn(req.headers, '__Host-site_ads');
}

// Only keep the referring article path for this site. Never keep search queries or fragments.
export function referringPage(req: Request) {
  if (!measurementAllowed(req)) return '';
  try {
    const page = new URL(req.headers.get('referer') || '');
    if (!['http:', 'https:'].includes(page.protocol)) return '';
    return page.origin === new URL(req.url).origin ? page.origin + page.pathname : page.origin;
  } catch {
    return '';
  }
}
