import React, { useState } from 'react'
import { useConfig as useDhis2Config } from '@dhis2/app-runtime'
import { Button, ButtonStrip } from '@dhis2/ui'
import HealthIdSearch from './components/HealthIdSearch'
import HealthIdCreate from './components/HealthIdCreate'
import { IFormFieldPluginProps, SetFieldValueProps } from './Plugin.types'

const FIELD_LABELS: Array<{ id: string; label: string }> = [
    { id: 'healthId', label: 'Health ID' },
    { id: 'firstName', label: 'First Name' },
    { id: 'middleName', label: 'Middle Name' },
    { id: 'lastName', label: 'Last Name' },
    { id: 'birthDate', label: 'Birth Date' },
    { id: 'gender', label: 'Gender' },
    { id: 'phone', label: 'Phone' },
    { id: 'email', label: 'Email' },
    { id: 'address', label: 'Address' },
]

const formatFieldValue = (val: any): string => {
    if (val === null || val === undefined || val === '') return '—'
    if (typeof val === 'object' && 'date' in val) return String(val.date || '—')
    return String(val)
}

const MyApp = () => {
    const { baseUrl } = useDhis2Config()
    const [mode, setMode] = useState<'search' | 'create'>('search')
    const [fieldValues, setFieldValues] = useState<Record<string, any>>({})

    const handleSetFieldValue = ({ fieldId, value }: SetFieldValueProps) => {
        setFieldValues((prev) => ({
            ...prev,
            [fieldId]: value,
        }))
    }

    const pluginProps: IFormFieldPluginProps = {
        values: fieldValues,
        errors: {},
        warnings: {},
        fieldsMetadata: {},
        setFieldValue: handleSetFieldValue,
        setContextFieldValue: () => {},
        viewMode: false,
        formSubmitted: false,
    }

    return (
        <div
            style={{
                maxWidth: '760px',
                margin: '24px auto',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                fontFamily: 'Roboto, sans-serif',
            }}
        >
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '14px',
                    borderBottom: '1px solid #e0e6ed',
                    paddingBottom: '14px',
                }}
            >
                <img
                    src="./dhis2-app-icon.png"
                    alt="Health ID Plugin icon"
                    width={48}
                    height={48}
                    style={{ borderRadius: '8px', flexShrink: 0 }}
                />
                <div style={{ flex: 1 }}>
                    <h2 style={{ margin: 0, fontSize: '20px', color: '#1b365d' }}>
                        Health ID Plugin
                    </h2>
                    <div style={{ fontSize: '13px', color: '#4a5768', marginTop: '4px' }}>
                        Connected DHIS2 server:{' '}
                        <strong>{baseUrl || 'Current instance'}</strong>
                    </div>
                </div>
                <ButtonStrip>
                    <Button
                        small
                        primary={mode === 'search'}
                        onClick={() => setMode('search')}
                    >
                        Search
                    </Button>
                    <Button
                        small
                        primary={mode === 'create'}
                        onClick={() => setMode('create')}
                    >
                        Create
                    </Button>
                </ButtonStrip>
            </div>

            {mode === 'search' ? (
                <HealthIdSearch {...pluginProps} />
            ) : (
                <HealthIdCreate {...pluginProps} />
            )}

            <div
                style={{
                    border: '1px solid #d5dde5',
                    borderRadius: '8px',
                    padding: '14px 16px',
                    background: '#fafbfc',
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '10px',
                    }}
                >
                    <strong style={{ fontSize: '14px', color: '#212934' }}>
                        Populated Tracker Fields
                    </strong>
                    <Button small secondary onClick={() => setFieldValues({})}>
                        Clear
                    </Button>
                </div>
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                        gap: '10px',
                    }}
                >
                    {FIELD_LABELS.map(({ id, label }) => (
                        <div
                            key={id}
                            style={{
                                background: '#fff',
                                border: '1px solid #e8edf2',
                                borderRadius: '6px',
                                padding: '8px 10px',
                            }}
                        >
                            <div style={{ fontSize: '11px', color: '#6e7a8a' }}>
                                {label} ({id})
                            </div>
                            <div
                                style={{
                                    fontSize: '13px',
                                    color: '#212934',
                                    marginTop: '2px',
                                    wordBreak: 'break-word',
                                }}
                            >
                                {formatFieldValue(fieldValues[id])}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}

export default MyApp
