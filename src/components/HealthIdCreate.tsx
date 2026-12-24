import React, { useState } from 'react'
import { Button, Input } from '@dhis2/ui'
import { IFormFieldPluginProps } from '../Plugin.types'
import useConfig from '../utils/useConfig'

const HealthIdCreate = ({
    values,
}: IFormFieldPluginProps) => {
    const { loading, error } = useConfig()
    const [enteredId, setEnteredId] = useState('')
    const [message, setMessage] = useState('')

    const handleCreate = async () => {
        if (!enteredId.trim()) {
            setMessage('Please enter a valid National ID number.')
            return
        }

        setMessage('Creating Health ID...')

        const payload = {
            firstName: values['firstName'] || '',
            middleName: values['middleName'] || '',
            lastName: values['lastName'] || '',
            phone: values['phone'] || '',
            email: values['email'] || '',
            address: values['address'] || '',
            dateOfBirth: values['dateOfBirth'] || values['birthDate'] || '',
            gender: values['gender'] || '',
            nationalID: enteredId,
            addresscode: values['addresscode'] || '',
            Nationality: values['nationality'] || 'Nepal',
            bloodType: values['bloodType'] || '',
            citizenship: values['citizenship'] || '',
            emergencyContactName: values['emergencyContactName'] || 'NA',
            emergencyContactPhone: values['emergencyContactPhone'] || 'NA',
        }

        const requiredFields: (keyof typeof payload)[] = [
            'firstName',
            'lastName',
            'dateOfBirth',
            'gender',
            'nationalID',
        ]

        const missingFields = requiredFields.filter((field) => !payload[field])
        if (missingFields.length > 0) {
            setMessage(`Missing required fields: ${missingFields.join(', ')}`)
            return
        }

        setMessage('Health ID created successfully.')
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
                border: '2px solid #9ec5ec',
                background: '#eef',
                margin: '5px',
                borderRadius: '10px',
            }}
        >
            <div>Create Health ID for patient.</div>
            <div style={{ display: 'flex', flexDirection: 'row', gap: '8px' }}>
                <Input
                    placeholder="Enter National ID"
                    value={enteredId}
                    onChange={({ value }) => setEnteredId(value || '')}
                />
                <Button onClick={handleCreate}>Create Health ID</Button>
            </div>
            {message && <div>{message}</div>}
        </div>
    )
}

export default HealthIdCreate