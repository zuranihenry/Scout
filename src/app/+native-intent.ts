const tabs = ['', 'scan', 'settings'];

// A link only chooses the tab the app starts on. Once the app runs it is ignored
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  if (!initial) return null;
  const route = path
    .replace(/^[^:/]+:\/\//, '')
    .replace(/[?#].*$/, '')
    .replace(/^\/+|\/+$/g, '');
  return tabs.includes(route) ? `/${route}` : '/';
}
