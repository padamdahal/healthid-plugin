import fs from 'fs'
import path from 'path'
import { createRequire } from 'module'

const require = createRequire(import.meta.url)
const httpProxy = require('http-proxy')

const PROXY_PREFIX = '/dhis2-proxy'
const DOWNLOAD_PREFIX = '/download/'
const BUNDLE_DIR = path.resolve(process.cwd(), 'build', 'bundle')
const DEFAULT_PROXY_TARGET =
    process.env.DHIS2_PROXY_TARGET || 'https://ocl.hmis.gov.np/ephc'

const BLOCKED_HOSTS = new Set([
    '169.254.169.254',
    'metadata.google.internal',
    'metadata.goog',
])

const DHIS2_ENDPOINT_RE =
    /\/(?:api|dhis-web-[^/]*|icons|manifest\.webapp|favicon\.ico|staticContent|uaa|oauth2)(?:\/|$)/i

const stripTrailingSlash = (value) => value.replace(/\/+$/, '')

const parseProxyRequest = (rawUrl) => {
    const queryIdx = rawUrl.indexOf('?')
    const pathname = queryIdx >= 0 ? rawUrl.slice(0, queryIdx) : rawUrl
    const search = queryIdx >= 0 ? rawUrl.slice(queryIdx) : ''

    const rest = pathname.slice(PROXY_PREFIX.length).replace(/^\/+/, '')

    if (/^https?(?::\/+|\/)/i.test(rest)) {
        const normalized = rest.replace(/^(https?)(?::\/+|\/)/i, '$1://')
        const match = DHIS2_ENDPOINT_RE.exec(normalized)

        if (match) {
            const targetBase = stripTrailingSlash(
                normalized.slice(0, match.index)
            )
            const forwardPath = normalized.slice(match.index) + search
            return {
                targetBase,
                forwardPath,
                proxyBase: `${PROXY_PREFIX}/${targetBase}`,
            }
        }

        return {
            targetBase: stripTrailingSlash(normalized),
            forwardPath: '/' + search,
            proxyBase: `${PROXY_PREFIX}/${stripTrailingSlash(normalized)}`,
        }
    }

    return {
        targetBase: stripTrailingSlash(DEFAULT_PROXY_TARGET),
        forwardPath: '/' + rest + search,
        proxyBase: PROXY_PREFIX,
    }
}

const rewriteCookie = (cookie, isHttps) => {
    const parts = cookie
        .split(';')
        .map((part) => part.trim())
        .filter((part) => {
            const lower = part.toLowerCase()
            return (
                Boolean(part) &&
                !lower.startsWith('domain=') &&
                !lower.startsWith('path=') &&
                !lower.startsWith('samesite=') &&
                lower !== 'secure'
            )
        })

    parts.push('Path=/')
    if (isHttps) {
        parts.push('SameSite=None')
        parts.push('Secure')
    } else {
        parts.push('SameSite=Lax')
    }
    return parts.join('; ')
}

const rewriteLocation = (location, targetBase, proxyBase) => {
    try {
        const locUrl = new URL(location)
        const targetUrl = new URL(targetBase)
        const targetPath = stripTrailingSlash(targetUrl.pathname)

        if (
            locUrl.host === targetUrl.host &&
            locUrl.pathname.startsWith(targetPath)
        ) {
            const relativePath =
                locUrl.pathname.slice(targetPath.length) || '/'
            return `${proxyBase}${relativePath}${locUrl.search}${locUrl.hash}`
        }
    } catch {
        // Keep relative or non-URL locations intact
    }
    return location
}

const dhis2DevProxyPlugin = () => ({
    name: 'dhis2-same-origin-dev-proxy',
    configureServer(server) {
        const proxy = httpProxy.createProxyServer({
            changeOrigin: true,
            secure: false,
            autoRewrite: false,
            cookieDomainRewrite: '',
            cookiePathRewrite: '/',
        })

        proxy.on('proxyRes', (proxyRes, req) => {
            const meta = req._dhis2ProxyMeta
            const forwardedProto = req.headers['x-forwarded-proto']
            const isHttps =
                (typeof forwardedProto === 'string' &&
                    forwardedProto.split(',')[0].trim() === 'https') ||
                Boolean(req.socket?.encrypted)

            const setCookie = proxyRes.headers['set-cookie']
            if (Array.isArray(setCookie)) {
                proxyRes.headers['set-cookie'] = setCookie.map((cookie) =>
                    rewriteCookie(cookie, isHttps)
                )
            }

            if (proxyRes.headers.location && meta) {
                proxyRes.headers.location = rewriteLocation(
                    proxyRes.headers.location,
                    meta.targetBase,
                    meta.proxyBase
                )
            }

            delete proxyRes.headers['x-frame-options']
            delete proxyRes.headers['strict-transport-security']
        })

        proxy.on('error', (err, _req, res) => {
            if (!res.headersSent) {
                res.statusCode = 502
                res.setHeader('Content-Type', 'application/json')
                res.end(
                    JSON.stringify({
                        httpStatus: 'Bad Gateway',
                        httpStatusCode: 502,
                        status: 'ERROR',
                        message: `Could not reach remote DHIS2 instance: ${err.message}`,
                    })
                )
            }
        })

        server.middlewares.use((req, res, next) => {
            if (!req.url || !req.url.startsWith(DOWNLOAD_PREFIX)) {
                return next()
            }

            const rawName = decodeURIComponent(
                req.url.slice(DOWNLOAD_PREFIX.length).split('?')[0]
            )
            const fileName = path.basename(rawName)

            if (!fileName || !fileName.endsWith('.zip')) {
                res.statusCode = 404
                res.end('Not found')
                return
            }

            const filePath = path.join(BUNDLE_DIR, fileName)
            if (!fs.existsSync(filePath)) {
                res.statusCode = 404
                res.end('Bundle not found. Run npm run build first.')
                return
            }

            const stat = fs.statSync(filePath)
            res.statusCode = 200
            res.setHeader('Content-Type', 'application/zip')
            res.setHeader('Content-Length', String(stat.size))
            res.setHeader(
                'Content-Disposition',
                `attachment; filename="${fileName}"`
            )
            res.setHeader('Cache-Control', 'no-cache')

            if (req.method === 'HEAD') {
                res.end()
                return
            }

            fs.createReadStream(filePath).pipe(res)
        })

        server.middlewares.use((req, res, next) => {
            if (
                !req.url ||
                !(
                    req.url === PROXY_PREFIX ||
                    req.url.startsWith(`${PROXY_PREFIX}/`)
                )
            ) {
                return next()
            }

            const { targetBase, forwardPath, proxyBase } = parseProxyRequest(
                req.url
            )

            let parsedTarget
            try {
                parsedTarget = new URL(targetBase)
            } catch {
                res.statusCode = 400
                res.setHeader('Content-Type', 'application/json')
                res.end(
                    JSON.stringify({
                        status: 'ERROR',
                        message: `Invalid DHIS2 proxy target URL: ${targetBase}`,
                    })
                )
                return
            }

            if (
                (parsedTarget.protocol !== 'http:' &&
                    parsedTarget.protocol !== 'https:') ||
                BLOCKED_HOSTS.has(parsedTarget.hostname.toLowerCase())
            ) {
                res.statusCode = 403
                res.setHeader('Content-Type', 'application/json')
                res.end(
                    JSON.stringify({
                        status: 'ERROR',
                        message: 'Disallowed proxy target host.',
                    })
                )
                return
            }

            req._dhis2ProxyMeta = { targetBase, proxyBase }
            req.url = forwardPath

            proxy.web(req, res, { target: targetBase })
        })
    },
})

export default ({ command }) => {
    if (command !== 'serve') {
        return {}
    }

    return {
        plugins: [dhis2DevProxyPlugin()],
    }
}
