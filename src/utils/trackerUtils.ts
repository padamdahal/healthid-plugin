
export interface EnrollmentDetails {
    enrollmentId: string
    programId: string
    orgUnitId: string
    teiId: string
}

export const extractEnrollmentData = async (
    trackedEntities: Record<string, any>
): Promise<EnrollmentDetails | null> => {

    
    try {
        const teiId         = trackedEntities["trackedEntity"]
        const enrollmentId = trackedEntities["enrollment"]
        const programId = trackedEntities["program"]
        const orgUnitId = trackedEntities["orgUnit"]
        
        return {
            enrollmentId: enrollmentId  || '',
            programId:    programId     || '',
            orgUnitId:    orgUnitId     || '',
            teiId:        teiId      || ''
        }
    } catch (err) {
        console.error('dhisUtils: error extracting enrollment data', err)
        return null
    }
}