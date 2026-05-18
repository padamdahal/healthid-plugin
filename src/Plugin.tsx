import React from 'react';
import { IFormFieldPluginProps } from './Plugin.types';
import HealthIdSearch from './components/HealthIdSearch'
import HealthIdCreate from './components/HealthIdCreate'

const Plugin = (props: IFormFieldPluginProps) => {

    const params = new URLSearchParams(window.location.search)
    const mode   = params.get('mode')?.toLowerCase() || 'search'

    if(mode === 'search' || !mode){
        return <HealthIdSearch {...props} />
    }
        
    if (mode === 'create'){
        return <HealthIdCreate {...props} />
    }
}

export default Plugin