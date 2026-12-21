import type { Accounts } from './config.ts'
import { StopError } from './context.ts'

export function assertWritable(slug: string, accounts: Accounts) {
  if (accounts.deniedForWrite.includes(slug))
    throw new StopError(`${slug} is read-only for this script. Only --dry-run and --check are allowed.`)
}

/** "Create, never adopt": a resource with the site's name that is not recorded for this site stops the run. */
export function refuseUnrecorded(what: string, where: string): never {
  throw new StopError(`${what} already exists in ${where} but is not recorded in this app's provision.json. The script never adopts existing resources. Check who owns it, then record its ID by hand or rename.`)
}
