import type { PipelineConfig } from '@ld/ingest'

export interface FeeConfig extends PipelineConfig {
  gate: {
    minAnswers: number
    obvious: { count: number, fame: number }
    marquee: { count: number, share: number }
    longTail: { count: number, share: number }
    easyTopFive: number
  }
  shares: {
    famePower: number
    relevance: Record<1 | 2 | 3 | 4 | 5, number>
    /** `hard` falls back to `medium` when a sport gives none. */
    correctRate: { easy: number, medium: number, hard?: number }
    floor: number
  }
  pageviews: { maxLookups: number }
  schedule: { perDay: number, minTopics: number, maxListBased: number, maxMedium: number, cooldownDays: number }
  export: { kinds: string[], poolMinFame: number, poolMax: number, maxAliases: number }
}

export const defineConfig = (config: FeeConfig): FeeConfig => config
