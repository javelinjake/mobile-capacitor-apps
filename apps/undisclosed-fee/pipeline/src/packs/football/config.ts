import type { PipelineConfig } from '@ld/ingest'
import type { FeeConfig } from '../../config'
import { defineConfig } from '../../config'

// Which sources are on, and every number the tool uses. All of the rules' numbers are starting values to tune.
const config: FeeConfig = defineConfig({
  // The order is the order records are matched in: sources that only point at others go after them.
  sources: {
    wikidata: { enabled: true, trust: 2 },
    // Reads what Wikipedia says about the people, clubs and countries Wikidata has named, so it comes after it. Its
    // names, birth dates and careers win: checked against other sources it was right more often.
    wikipedia: { enabled: true, trust: 4, settles: true },
    seed: { enabled: true, trust: 3 },
    lists: { enabled: true, trust: 3 },
    pageviews: { enabled: true },
    sitelinks: { enabled: true },
    apiFootball: { enabled: false, trust: 2, keyEnv: 'API_FOOTBALL_KEY' },
  } satisfies PipelineConfig['sources'],
  verification: { minSources: 1 },
  // The seed's hand-set fame wins, so the people already in the game keep theirs.
  // Page views where they have been fetched; the count of Wikipedias, which comes free with each entity, until then.
  // Floors and ceilings were fitted to the seed's hand-set fame: 10 Wikipedias or fewer reads 1 and 110 reads 100
  // (557 people, out by 11 on average); 500,000 monthly views reads 100 (98 people, out by 8). Fixed ceilings, so
  // loading more never moves anyone already scored.
  fame: { priority: ['seed', 'pageviews', 'sitelinks'], floor: 100, floors: { sitelinks: 10 }, ceilings: { pageviews: 500_000, sitelinks: 110 }, ceilingQuantile: 0.999 },
  // Page view lookups a run: the most prominent first, the rest on later runs. Without a contact address Wikimedia
  // allows about ten requests a minute.
  pageviews: { maxLookups: 300 },
  gate: {
    minAnswers: 10,
    obvious: { count: 1, fame: 75 },
    marquee: { count: 2, share: 0.1 },
    longTail: { count: 5, share: 0.01 },
    easyTopFive: 80,
  },
  shares: {
    famePower: 3,
    relevance: { 1: 0.05, 2: 0.2, 3: 1, 4: 3, 5: 8 },
    correctRate: { easy: 0.85, medium: 0.75 },
    floor: 0.0001,
  },
  // Tuned against the first full load: with three obvious answers, one medium question a day and a 21-day gap, only
  // 75 questions passed and 3 days could be filled. Most questions are medium, so a day may be all medium.
  schedule: { perDay: 5, minTopics: 3, maxListBased: 1, maxMedium: 5, cooldownDays: 3 },
  export: { kinds: ['player', 'manager'], poolMinFame: 35, poolMax: 8000, maxAliases: 6 },
})

export default config
