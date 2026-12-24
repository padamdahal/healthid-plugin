import React, { useState } from 'react'
import { Button, Input, Radio } from '@dhis2/ui'
import { IFormFieldPluginProps } from '../Plugin.types'
import { extractPersonFromRawJSON, extractPersonFromFHIR } from '../utils/fhirUtils'
import { extractEnrollmentData } from '../utils/trackerUtils'
import useConfig from '../utils/useConfig'

const HealthIdSearch = ({
    setFieldValue,
}: IFormFieldPluginProps) => {
    const { config, basePath, loading, error } = useConfig()
    const [enteredId, setEnteredId] = useState('')
    const [idType, setIdType] = useState<string>('')
    const [message, setMessage] = useState<string>('')
    const [searching, setSearching] = useState<boolean>(false)
    const [actionLink, setActionLink] = useState<React.ReactNode>(null)

    const fetchExternalData = async () => {
        const selectedIdentifier = config?.identifiers?.[idType]
        if (!selectedIdentifier) {
            throw new Error('Selected identifier type is not configured.')
        }

        const routeId = selectedIdentifier.routeId || config?.routeId || null
        const queryString = selectedIdentifier.queryString || ''
        const idSystem = selectedIdentifier.system || ''
        const baseUrl =
            selectedIdentifier.baseUrl || config?.customUrl?.fhirBaseUrl || null
        const authHeader =
            selectedIdentifier.authHeader || config?.customUrl?.authHeader || ''

        let response: Response

        if (routeId) {
            // DHIS2 routes api - priority 1
            const fetchUrl = `${basePath}/api/routes/${routeId}/run?${queryString}`
                .replaceAll('{system}', idSystem)
                .replaceAll('{id}', enteredId)
            response = await fetch(fetchUrl, {
                credentials: 'include',
                headers: {
                    Accept: 'application/json',
                },
            })
        } else if (baseUrl) {
            // baseUrl from config - priority 2
            const headers: Record<string, string> = {
                'Content-Type': 'application/json',
                Accept: 'application/json',
            }
            if (authHeader) {
                headers['Authorization'] = authHeader
            }
            const fetchUrl = `${baseUrl}?${queryString}`
                .replaceAll('{system}', idSystem)
                .replaceAll('{id}', enteredId)

            const isDhis2Url =
                fetchUrl.startsWith('/') ||
                (Boolean(basePath) && fetchUrl.startsWith(basePath))

            response = await fetch(fetchUrl, {
                headers,
                ...(isDhis2Url ? { credentials: 'include' as RequestCredentials } : {}),
            })
        } else {
            throw new Error('Either routeId or baseUrl must exist.')
        }

        if (!response.ok) {
            throw new Error(`Request failed (${response.status} ${response.statusText})`)
        }

        return response.json()
    }

    const populateAttributeFields = async (person: Record<string, any>) => {
        const healthIdSystemFromConfig =
            config?.identifiers?.[config.healthIdSystemKey]?.system

        if (!healthIdSystemFromConfig) {
            setMessage('Health ID system is not configured properly.')
            return
        }

        const givenParts = String(person.firstName || '').trim().split(/\s+/)

        setFieldValue({
            fieldId: 'healthId',
            value: person.identifiers?.[healthIdSystemFromConfig] || '',
        })

        setFieldValue({
            fieldId: 'firstName',
            value: givenParts[0] || '',
        })

        setFieldValue({
            fieldId: 'middleName',
            value: givenParts[1] || '',
        })

        setFieldValue({
            fieldId: 'lastName',
            value: person.lastName || '',
        })

        setFieldValue({
            fieldId: 'birthDate',
            value: person.birthDate ? { date: person.birthDate } : '',
        })

        setFieldValue({
            fieldId: 'gender',
            value: person.gender || '',
        })

        setFieldValue({
            fieldId: 'address',
            value: person.address || '',
        })

        setFieldValue({
            fieldId: 'phone',
            value: person.phone || '',
        })

        setFieldValue({
            fieldId: 'email',
            value: person.email || '',
        })

        setMessage('Match found, data loaded...')

        setTimeout(() => {
            setMessage('')
        }, 5000)
    }

    const handleSearch = async () => {
        setActionLink(null)
        setMessage('')

        if (!idType) {
            setMessage('Please select ID type.')
            return
        }

        if (!enteredId.trim()) {
            setMessage('Please enter a valid ID number of selected type.')
            return
        }

        setSearching(true)
        setMessage('Working...')

        try {
            const rawData = await fetchExternalData()

            let person: Record<string, any> | null = null

            if (rawData?.resourceType === 'Bundle') {
                person = extractPersonFromFHIR(rawData)
            } else {
                const selectedConfig = config?.identifiers?.[idType]
                const attributeMap = selectedConfig?.attributeMap || null
                person = extractPersonFromRawJSON(rawData, attributeMap || {})
            }

            if (!person) {
                setMessage('No match found...')
                clearFields()
                return
            }

            setMessage('Match found, running action...')
            const successAction = config?.identifiers?.[idType]?.successAction || null
            const colonIndex = successAction ? successAction.indexOf(':') : -1
            const actionName =
                colonIndex >= 0
                    ? successAction?.slice(0, colonIndex)
                    : successAction
            const actionArgs =
                colonIndex >= 0 ? successAction?.slice(colonIndex + 1) : null

            if (!actionName) {
                setMessage('No action configured.')
                return
            }

            switch (actionName.toLowerCase()) {
                case 'populateattributedata':
                    await populateAttributeFields(person)
                    break
                case 'showlink': {
                    const linkUrl = actionArgs || ''

                    if (linkUrl) {
                        const firstEntity = rawData?.trackedEntities?.[0]
                        const firstEnrollment = firstEntity?.enrollments?.[0]

                        if (!firstEntity || !firstEnrollment) {
                            setMessage('No enrollment found for this person.')
                            return
                        }

                        const enrollmentData =
                            await extractEnrollmentData(firstEnrollment)

                        if (!enrollmentData) {
                            setMessage('Could not extract enrollment details.')
                            return
                        }

                        const finalLinkUrl = linkUrl
                            .replaceAll('{id}', enteredId)
                            .replaceAll('{enrollmentId}', enrollmentData.enrollmentId)
                            .replaceAll('{programId}', enrollmentData.programId)
                            .replaceAll('{orgUnitId}', enrollmentData.orgUnitId)
                            .replaceAll('{teiId}', enrollmentData.teiId)

                        setActionLink(
                            <span>
                                <span>🔗</span>
                                <a
                                    href={finalLinkUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    style={{
                                        color: '#1a6bb5',
                                        fontWeight: 600,
                                        fontSize: '13px',
                                    }}
                                >
                                    View Patient Dashboard
                                </a>
                            </span>
                        )
                    }
                    break
                }
                default:
                    setMessage('Unknown success action: ' + actionName)
            }
        } catch (err: any) {
            setMessage(err?.message || 'Failed to fetch patient data.')
        } finally {
            setSearching(false)
        }
    }

    const clearFields = () => {
        setFieldValue({ fieldId: 'healthId', value: '' })
        setFieldValue({ fieldId: 'firstName', value: '' })
        setFieldValue({ fieldId: 'middleName', value: '' })
        setFieldValue({ fieldId: 'lastName', value: '' })
        setFieldValue({ fieldId: 'birthDate', value: '' })
        setFieldValue({ fieldId: 'gender', value: '' })
        setFieldValue({ fieldId: 'address', value: '' })
        setFieldValue({ fieldId: 'phone', value: '' })
        setFieldValue({ fieldId: 'email', value: '' })
    }

    if (loading) return <span style={{ color: '#666', margin: '15px' }}>Loading...</span>
    if (error) return <span style={{ color: 'red', margin: '15px' }}>{error}</span>

    return (
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                padding: '15px',
                border: '2px solid #c5ec9e',
                background: '#efe',
                margin: '0 5px',
                borderRadius: '10px',
            }}
        >
            <div style={{ display: 'flex', flexDirection: 'row', gap: '8px' }}>
                Search for health ID with available ID numbers below.
            </div>
            <div style={{ display: 'flex', flexDirection: 'row', gap: '16px', flexWrap: 'wrap' }}>
                {config &&
                    Object.entries(config.identifiers).map(([key, identifier]) => (
                        <React.Fragment key={key}>
                            <Radio
                                label={identifier.label}
                                value={key}
                                name="healthid-type"
                                checked={idType === key}
                                onChange={({ value }) => setIdType(value)}
                            />
                        </React.Fragment>
                    ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'row', gap: '8px' }}>
                <Input
                    type="text"
                    placeholder="Enter ID"
                    value={enteredId}
                    onChange={({ value }) => setEnteredId(value || '')}
                />
                <Button onClick={handleSearch} disabled={searching}>
                    {' '}
                    खोज्नुहोस{' '}
                </Button>
            </div>

            {message && (
                <div style={{ display: 'flex', flexDirection: 'row', gap: '8px' }}>
                    {message}
                </div>
            )}

            {actionLink && (
                <div style={{ display: 'flex', flexDirection: 'row', gap: '8px' }}>
                    {actionLink}
                </div>
            )}
        </div>
    )
}

export default HealthIdSearch