import React, { useState, useEffect } from 'react'
import { Button, Input} from '@dhis2/ui'
import { IFormFieldPluginProps } from '../Plugin.types'

const HealthIdCreate = ({
    values,
}: IFormFieldPluginProps) => {

    const [enteredId, setEnteredId] = useState('')
    const [message,   setMessage]   = useState('')
    const [loading,   setLoading]   = useState(true)

    useEffect(() => {

    }, [])

    const handleCreate = async () => {
        setLoading(true)
        setMessage('Done')
    }

    if (loading) return <span style={{ color: '#ccc', margin: '15px' }}>Loading...</span>

    return (
        <div style={{
            display: 'flex', flexDirection: 'column', gap: '8px',
            padding: '15px', border: '2px solid #9ec5ec',
            background: '#eef', margin: '0 5px', borderRadius: '10px'
        }}>
            <div>Create Health ID for patient.</div>
            <div style={{ display: 'flex', flexDirection: 'row', gap: '8px' }}>
                <Input
                    placeholder="Enter ID"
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