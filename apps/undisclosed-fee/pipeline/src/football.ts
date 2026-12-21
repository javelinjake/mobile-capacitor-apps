import { runPipeline } from './cli'
import { footballPack } from './packs/football'

// `pnpm --filter @ld/undisclosed-fee-pipeline pipeline <command>`: the pipeline for football.
void runPipeline(footballPack)
