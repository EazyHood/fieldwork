/** Portable Sites Worker factory. Static assets and a source ZIP are embedded at build time. */
export function createSiteWorker({ assets, sourceArchive }) {
  const headers = {
    'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; worker-src 'none'",
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Cache-Control': 'no-store',
  };
  return {
    async fetch(request) {
      const url = new URL(request.url);
      const head = request.method === 'HEAD';
      const send = (status, body, type = 'text/plain; charset=utf-8', extra = {}) => new Response(head ? null : body, {
        status, headers: { ...headers, 'Content-Type': type, ...extra },
      });
      if (request.headers.has('origin') && request.headers.get('origin') !== url.origin) return send(403, 'Cross-origin requests are not accepted.');
      if (!['GET', 'HEAD'].includes(request.method)) return send(405, 'Only GET and HEAD are supported.', undefined, { Allow: 'GET, HEAD' });
      if (request.body || Number(request.headers.get('content-length')) > 0) return send(400, 'This site does not accept request bodies.');
      if (url.pathname === '/source.zip') {
        const bytes = Uint8Array.from(atob(sourceArchive), character => character.charCodeAt(0));
        return send(200, bytes, 'application/zip', { 'Content-Disposition': 'attachment; filename="fieldwork-source.zip"', 'Content-Length': String(bytes.length) });
      }
      const path = url.pathname === '/' ? '/index.html' : url.pathname;
      if (!Object.hasOwn(assets, path)) return send(404, 'File not found.');
      const asset = assets[path];
      return send(200, asset.text, asset.type);
    },
  };
}
