// Resolves a post-login redirect target. Only same-site relative paths are
// allowed; anything else (external, protocol-relative, backslash, non-strings)
// falls back to '/' so a crafted ?redirect= can never leave the origin.
export function resolveRedirect(target) {
  if (typeof target !== 'string') return '/'
  if (!target.startsWith('/')) return '/'
  if (target.startsWith('//') || target.startsWith('/\\')) return '/'
  return target
}
