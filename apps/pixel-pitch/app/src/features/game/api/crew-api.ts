import * as clash from './clash.mock'
import * as wall from './crew-wall.mock'
import * as live from './crew.live'
import * as mock from './crew.mock'
import * as superComputer from './super.mock'

// A compile-time constant, so the build keeps only one of them.
export const crewApi = import.meta.env.VITE_DATA_MODE === 'live' ? live.crewApi : { ...mock.crewApi, ...superComputer.superCalls, ...clash.clashCalls, ...wall.wallCalls(mock.crewApi.status) }
