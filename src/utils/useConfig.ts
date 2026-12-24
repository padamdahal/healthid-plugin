import { useState, useEffect } from 'react'
import { useConfig as useDhis2Config, useDataEngine } from '@dhis2/app-runtime'

export interface IdentifierConfig {
    label: string
    system: string
    routeId?: string
    baseUrl?: string
    authHeader?: string
    method?: string
    contentType?: string
    queryString?: string
    successAction?: string
    fhirMap?: Record<string, string>
    attributeMap?: Record<string, string>
}

export interface PluginConfig {
    healthIdSystemKey: string
    routeId?: string | null
    customUrl?: {
        authHeader?: string
        fhirBaseUrl?: string
    }
    identifiers: Record<string, IdentifierConfig>
    fieldMappings?: Record<string, string>
}

const useConfig = () => {
    const { baseUrl } = useDhis2Config()
    const engine = useDataEngine()

    const basePath = (baseUrl || '').replace(/\/+$/, '')

    const [config, setConfig] = useState<PluginConfig | null>(null)
    const [loading, setLoading] = useState<boolean>(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        let cancelled = false

        const fetchConfig = async () => {
            setLoading(true)
            setError(null)

            try {
                const result = (await engine.query({
                    pluginConfig: {
                        resource: 'dataStore/healthidconnect/config',
                    },
                })) as { pluginConfig?: PluginConfig }

                if (cancelled) return

                const data = result?.pluginConfig

                if (!data || !data.healthIdSystemKey) {
                    setError('Health ID system is not configured...')
                    return
                }

                setConfig(data)
            } catch (err: any) {
                if (cancelled) return
                const detail = err?.message ? `: ${err.message}` : '...'
                setError(`Failed to fetch config${detail}`)
            } finally {
                if (!cancelled) {
                    setLoading(false)
                }
            }
        }

        fetchConfig()

        return () => {
            cancelled = true
        }
    }, [engine])

    return { config, basePath, loading, error }
}

export default useConfig