export function hasValidOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  const url = new URL(request.url);
  if (origin === url.origin) return true;
  // Next dev may normalize request.url to localhost while Host is 127.0.0.1.
  // Only trust the actual HTTP Host, never a client-provided forwarded host.
  const host = request.headers.get('host');
  return !!host && origin === `${url.protocol}//${host}`;
}
