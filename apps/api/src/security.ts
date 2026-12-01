/** Stateless security helpers. Kept separate so they can be tested without a database. */
export const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
export function allowedOrigins(value: string): Set<string> {
  return new Set(value.split(',').map(v => v.trim()).filter(Boolean).map(v => new URL(v).origin));
}
/** Browser cookie-auth requests must come from the configured web application. */
export function isAllowedMutation(method: string, origin: string | undefined, referer: string | undefined, allowed: Set<string>): boolean {
  if (!MUTATING_METHODS.has(method.toUpperCase())) return true;
  try {
    const source = origin || (referer ? new URL(referer).origin : '');
    return Boolean(source) && allowed.has(new URL(source).origin);
  } catch { return false; }
}
export function validateProductionConfig(env: NodeJS.ProcessEnv): string[] {
  if (env.NODE_ENV !== 'production') return [];
  const issues: string[] = [];
  if (!env.DATABASE_URL?.startsWith('postgresql://') && !env.DATABASE_URL?.startsWith('postgres://')) issues.push('DATABASE_URL deve apontar para PostgreSQL');
  if (!env.WEB_ORIGIN || env.WEB_ORIGIN.split(',').some(v => !v.trim().startsWith('https://'))) issues.push('WEB_ORIGIN deve conter origem(ns) HTTPS');
  if (env.TRUST_PROXY !== '1') issues.push('TRUST_PROXY=1 é obrigatório atrás de proxy HTTPS');
  return issues;
}
