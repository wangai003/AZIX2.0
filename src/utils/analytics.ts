export function trackEvent(name: string, props: Record<string, unknown> = {}) {
  try {
    if (typeof window !== 'undefined' && (window as any).dataLayer) {
      (window as any).dataLayer.push({ event: name, ...props });
      return;
    }

    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', name, props);
      return;
    }

    // Fallback: console for local/dev environments
    // eslint-disable-next-line no-console
    console.log('analytics:', name, props);
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('analytics error', e);
  }
}

export default trackEvent;
