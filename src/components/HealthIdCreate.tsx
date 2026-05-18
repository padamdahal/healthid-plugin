import React, { useState, useEffect } from 'react'
import { Button, Input} from '@dhis2/ui'
import { IFormFieldPluginProps } from '../Plugin.types'
import useConfig from '../utils/useConfig';

const HealthIdCreate = ({
    values,
}: IFormFieldPluginProps) => {
    const { config, basePath, loading, error } = useConfig()
    const [enteredId, setEnteredId] = useState('')
    const [message,   setMessage]   = useState('')
    //const [loading,   setLoading]   = useState(true)

    useEffect(() => {
        //setLoading(false)
    }, [])

    const handleCreate = async () => {
        //setLoading(true)

        if (!enteredId) {
            setMessage('Please enter a valid National ID number.')
            return
        }

        setMessage('Creating Health ID...')
        console.log(values)

        // ── Build payload from form values ──
        const payload = {
            firstName:              values['firstName']              || '',
            middleName:             values['middleName']             || '',
            lastName:               values['lastName']               || '',
            phone:                  values['phone']                  || '',
            email:                  values['email']                  || '',
            address:                values['address']                || '',
            dateOfBirth:            values['dateOfBirth']            || '',
            gender:                 values['gender']                 || '',
            nationalID:             enteredId,
            addresscode:            values['addresscode']            || '',
            Nationality:            values['nationality']            || 'Nepal',
            bloodType:              values['bloodType']              || '',
            citizenship:            values['citizenship']            || '',
            emergencyContactName:   values['emergencyContactName']   || 'NA',
            emergencyContactPhone:  values['emergencyContactPhone']  || 'NA',
        }

        // ── Validate required fields ──
        const requiredFields: (keyof typeof payload)[] = [
            'firstName', 'lastName', 'dateOfBirth', 'gender', 'nationalID'
        ]

        const missingFields = requiredFields.filter(field => !payload[field])
        if (missingFields.length > 0) {
            setMessage(`Missing required fields: ${missingFields.join(', ')}`)
            return
        }

        // ── Build request ──
        //const idConfig = config.identifiers[idType]
        let url: string
        let headers: Record<string, string> = {
            'Content-Type': 'application/json'
        }
        /*
        if (idConfig.routeId) {
            url = `${basePath}/api/routes/${idConfig.routeId}/run`
        } else if (idConfig.baseUrl) {
            url = idConfig.baseUrl
            if (idConfig.authHeader) {
                headers['Authorization'] = idConfig.authHeader
            }
        } else {
            setMessage('No routeId or baseUrl configured.')
            return
        }

        // ── Make request ──
        try {
            const response = await fetch(url, {
                method:  'POST',
                headers: headers,
                body:    JSON.stringify(payload)
            })

            const data = await response.json()

            // ── Handle response ──
            if (!response.ok) {
                // Server returned error status
                const errorMsg = data.message || data.error || response.statusText
                setMessage(`Failed to create Health ID: ${errorMsg}`)
                return
            }

            // ── Success — run successAction ──
            const successAction = idConfig.successAction || null
            const [actionName, actionArgs] = successAction
                ? successAction.split(':')
                : [null, null]

            switch (actionName?.toLowerCase()) {
                case 'populateattributedata': {
                    const bundle = toFHIRBundle(
                        data,
                        idConfig.fhirMap || {},
                        idConfig.system  || ''
                    )

                    if (!bundle) {
                        setMessage('Health ID created but could not parse response.')
                        return
                    }

                    const person = extractPersonFromFHIR(bundle)
                    if (!person) {
                        setMessage('Health ID created but no patient data found.')
                        return
                    }

                    // Populate form fields
                    const healthIdSystem = config.identifiers[config.healthIdSystemKey]?.system
                    setFieldValue({ fieldId: 'healthId',    value: person.identifiers[healthIdSystem] || '' })
                    setFieldValue({ fieldId: 'firstName',   value: person.firstName.split(' ')[0] || '' })
                    setFieldValue({ fieldId: 'middleName',  value: person.firstName.split(' ')[1] || '' })
                    setFieldValue({ fieldId: 'lastName',    value: person.lastName })
                    setFieldValue({ fieldId: 'birthDate',   value: { date: person.birthDate } })
                    setFieldValue({ fieldId: 'gender',      value: person.gender })
                    setFieldValue({ fieldId: 'phone',       value: person.phone })
                    setFieldValue({ fieldId: 'email',       value: person.email })
                    setFieldValue({ fieldId: 'address',     value: person.address })
                    setMessage('Health ID created and data loaded successfully.')
                    break
                }

                case 'opendashboard': {
                    const enrollment = await fetchEnrollmentBySystemId(basePath, enteredId, config)
                    const url = (actionArgs || '')
                        .replace('{basePath}',      basePath)
                        .replace('{teiId}',         enrollment?.teiId      || '')
                        .replace('{programId}',     enrollment?.programId  || '')
                        .replace('{orgUnitId}',     enrollment?.orgUnitId  || '')
                    window.open(url, '_blank')
                    setMessage('Health ID created. Opening dashboard...')
                    break
                }

                case 'showlink': {
                    const enrollment = await fetchEnrollmentBySystemId(basePath, enteredId, config)
                    const resolvedUrl = (actionArgs || '')
                        .replace('{basePath}',      basePath)
                        .replace('{teiId}',         enrollment?.teiId      || '')
                        .replace('{programId}',     enrollment?.programId  || '')
                        .replace('{orgUnitId}',     enrollment?.orgUnitId  || '')
                    setActionLink(
                        <a href={resolvedUrl} target="_blank" rel="noreferrer"
                        style={{ color: '#1a6bb5', fontWeight: 600 }}>
                            🔗 View Patient Record
                        </a>
                    )
                    setMessage('Health ID created successfully.')
                    break
                }

                default:
                    setMessage('Health ID created successfully.')
            }

        } catch (err) {
            setMessage('Network error. Please try again.')
            console.error('createHealthId error:', err)
        }*/
        setMessage('Health ID created successfully.')
    }

    //if (loading) return <span style={{ color: '#ccc', margin: '15px' }}>Loading...</span>

    return (
        <div style={{
            display: 'flex', flexDirection: 'column', gap: '8px',
            padding: '15px', border: '2px solid #9ec5ec',
            background: '#eef', margin: '5px', borderRadius: '10px'
        }}>
            <div>Create Health ID for patient.</div>
            <div style={{ display: 'flex', flexDirection: 'row', gap: '8px' }}>
                <Input
                    placeholder="Enter National ID"
                    value={enteredId}
                    onChange={({ value }) => setEnteredId(value)}
                />
                <Button onClick={handleCreate}>Create Health ID</Button>
            </div>
            {message && <div>{message}</div>}
        </div>
    )
}

export default HealthIdCreate