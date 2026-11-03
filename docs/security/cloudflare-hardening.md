# Cloudflare edge hardening (B10)

These settings live in the Cloudflare dashboard, not in this repository, so they
are documented here for the operator. They apply to the zone that serves the
frontend (`checkprice.sabrey.xyz`) and, for transport settings, to the API zone
as well. Nothing below is applied automatically by the app.

## 1. Force HTTPS

Dashboard → **SSL/TLS → Edge Certificates**

| Setting | Value |
| --- | --- |
| Always Use HTTPS | **On** |
| Automatic HTTPS Rewrites | **On** |
| Minimum TLS Version | **TLS 1.2** |
| TLS 1.3 | **On** |

Optionally enable **Opportunistic Encryption**.

## 2. HTTP Strict Transport Security (HSTS)

Dashboard → **SSL/TLS → Edge Certificates → HSTS**

| Field | Value |
| --- | --- |
| Enable HSTS | **On** |
| Max Age | **6 months** (raise to 12 once confirmed) |
| Include subdomains | **On** only if every subdomain is HTTPS-only |
| Preload | **Off** until the domain is ready for permanent inclusion |
| No-SNI | leave off unless required |

HSTS cannot be undone quickly — the browser honours `max-age` until it expires.
Roll it out zone-wide first, then extend the max age.

## 3. Response security headers

Dashboard → **Rules → Transform Rules → Modify Response Header → Create rule**
(one rule, action *Set static*, applied to all incoming requests). If the zone is
on a plan without Transform Rules, add the same headers in the frontend Worker /
Pages `_headers` file and in the API Worker's response middleware.

Set the following headers:

| Header | Value |
| --- | --- |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |
| `Content-Security-Policy` | see below |

### Content-Security-Policy

```
default-src 'self';
script-src 'self';
style-src 'self' 'unsafe-inline';
img-src 'self' data:;
font-src 'self' data:;
connect-src 'self' https://<api-host>;
object-src 'none';
base-uri 'self';
form-action 'self';
frame-ancestors 'none';
upgrade-insecure-requests
```

Notes:

- `style-src 'unsafe-inline'` is required because PrimeVue injects its theme
  styles at runtime. Do not add `unsafe-inline` to `script-src`.
- Replace `https://<api-host>` with the real API origin if it differs from the
  frontend origin; otherwise omit the extra source. Axios calls in this app are
  same-origin (`/api/...`), so `'self'` is normally enough.
- `frame-ancestors 'none'` is the modern replacement for `X-Frame-Options`
  (both are sent for older browsers).
- If the app later adds a third-party script, font, or image CDN, whitelist only
  that origin explicitly rather than loosening `script-src`.

## 4. Optional origin protection

- **SSL/TLS → Overview**: set the encryption mode to **Full (strict)** so
  Cloudflare verifies the origin certificate.
- **Security → WAF**: enable the managed ruleset and rate limiting at the edge
  as a second layer in front of the application-level login limiter.
- **Caching → Cache Rules**: make sure `/api/*` is bypassed by cache, so
  authenticated responses are never stored or served to another user.

## 5. Verify

After saving, confirm from a machine outside the dashboard:

```bash
curl -sI https://checkprice.sabrey.xyz/
```

Expected:

- `HTTP/2 200` after an `http://` request redirects (`301`/`308`).
- `strict-transport-security: max-age=...; includeSubDomains`
- `x-content-type-options: nosniff`
- `x-frame-options: DENY`
- `referrer-policy: strict-origin-when-cross-origin`
- `content-security-policy: ...`

Also open the app in a browser and check **DevTools → Console** for CSP
violations after deployment. Fix blocked-resource directives before tightening
further.

## Rollback

Disable the Transform Rule and the HSTS toggle. Remember that HSTS stays in
effect in browsers that already received it until `max-age` elapses.
