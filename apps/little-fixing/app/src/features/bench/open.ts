import type { Page } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import { taught } from '@ld/little-fixing-core'

export type BenchPage = Extract<Page, { kind: 'bench' }>

/**
 * Opens the page for a skill, once whoever teaches it has said their three lines, if you have not heard them. From a
 * printer, the printer's page stays where it is underneath, to come back to. From measuring, this one takes its place.
 */
export function openBench(play: Pick<PageProps['play'], 'act'>, page: BenchPage) {
  play.act(before => ({ ...taught(before, page.skill), then: page }), page.at !== undefined)
}
