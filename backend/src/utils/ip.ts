import { Request } from 'express';

export function getClientIp(req: Request): string {
  // req.ip respects Express's 'trust proxy' setting,
  // which correctly handles X-Forwarded-For behind a reverse proxy.
  // When trust proxy is not set, req.ip falls back to the socket address.
  return req.ip || req.socket.remoteAddress || 'unknown';
}
