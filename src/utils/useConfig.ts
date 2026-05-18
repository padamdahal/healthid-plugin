import { useState, useEffect } from 'react'

interface Config {
    healthIdSystemKey: string
    identifiers: Record<string, {
        label: string
        system: string
        routeId?: string
        baseUrl?: string
        authHeader?: string
        method?: string
        queryString?: string
        successAction?: string
        fhirMap?: Record<string, string>
    }>
    fieldMappings?: Record<string, string>
}

const useConfig = () => {
    const [config,   setConfig]   = useState<Config | null>(null)
    const [basePath, setBasePath] = useState<string>('')
    const [loading,  setLoading]  = useState<boolean>(true)
    const [error,    setError]    = useState<string | null>(null)

    useEffect(() => {
        const pathname = window.location.pathname
        let base = '/' + pathname.split('/').filter(Boolean)[0]
        base = base === '/' ? '' : base
        if (base === '/api') base = null

        setBasePath(base)

        const fetchConfig = async () => {
            try {
                const response = await fetch(`${base}/api/dataStore/healthidconnect/config`)

                if (!response.ok) {
                    setError('Failed to fetch config: ' + response.statusText)
                    return
                }

                const data = await response.json()

                if (!data.healthIdSystemKey) {
                    setError('Health ID system is not configured...')
                    return
                }

                setConfig(data)

            } catch (err) {
                setError('Failed to fetch config...')
            } finally {
                setLoading(false)
            }
        }

        fetchConfig()
    }, [])

    return { config, basePath, loading, error }
}

export default useConfig