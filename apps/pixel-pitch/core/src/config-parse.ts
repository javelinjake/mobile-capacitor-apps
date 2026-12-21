import type { GameConfig } from './config'
import { gameConfigSchema } from './config'

/** Throws a readable error if a config from the admin is unusable (for example, upgrade costs for the wrong number of levels). */
export function parseConfig(raw: unknown): GameConfig {
  const config = gameConfigSchema.parse(raw)
  if (config.match.report.minChances > config.match.report.maxMoments)
    throw new Error('match.report.minChances is more than match.report.maxMoments.')
  for (const stand of config.stadium.stands) {
    if (stand.cost.length !== stand.coinsPerHour.length)
      throw new Error(`stadium.stands ${stand.id} needs a cost for every level it pays for.`)
  }
  if (config.stadium.upgradeCost.length !== config.stadium.coinsPerHour.length - 1)
    throw new Error('stadium.upgradeCost needs one entry per level after the first.')
  for (const [league, row] of config.packs.oddsByLeague.entries()) {
    const total = row.reduce((sum, value) => sum + value, 0)
    if (Math.abs(total - 100) > 0.01)
      throw new Error(`packs.oddsByLeague row ${league + 1} adds up to ${total}, not 100.`)
  }
  if (new Set(config.shop.products.map(product => product.id)).size !== config.shop.products.length)
    throw new Error('shop.products has two products with the same id.')
  const kits = new Set(config.cosmetics.kits.map(kit => kit.id))
  if (kits.size !== config.cosmetics.kits.length)
    throw new Error('cosmetics.kits has two kits with the same id.')
  const rewards = [...config.quests.steps.flatMap(step => step.rewards), ...config.pass.free, ...config.pass.premium, ...config.calendar.rewards, ...config.league.promotionRewards, ...config.league.titleRewards, ...config.comeback.rewards, ...config.shop.products.flatMap(product => product.rewards)]
  for (const reward of rewards) {
    if (reward?.kind === 'kit' && !kits.has(reward.id ?? ''))
      throw new Error(`A reward names the kit "${reward.id}", which is not in cosmetics.kits.`)
  }
  if (new Set(config.grounds.buildings.map(building => building.id)).size !== config.grounds.buildings.length)
    throw new Error('grounds.buildings has two buildings with the same id.')
  // The assistant warms up as well as a decent kick at most: the player's own warm-up must stay worth playing.
  const assistant = config.grounds.buildings.flatMap(building => building.levels).find(level => level.warmup > config.match.warmupGreen)
  if (assistant)
    throw new Error(`grounds: an office level's warmup (${assistant.warmup}) is above match.warmupGreen (${config.match.warmupGreen}).`)
  if (config.grounds.buildings.some(building => building.id === 'academy' && building.levels.some(level => level.youth.length === 0)))
    throw new Error('grounds: every Youth Academy level needs at least one youth rarity.')
  if (new Set(config.quests.steps.map(step => step.id)).size !== config.quests.steps.length)
    throw new Error('quests.steps has two steps with the same id.')
  if (config.quests.guidedSteps > config.quests.steps.length)
    throw new Error('quests.guidedSteps is more than the number of steps.')
  if (new Set(config.league.levels.map(level => level.id)).size !== config.league.levels.length)
    throw new Error('league.levels has two levels with the same id.')
  if (config.league.teams % 2 !== 0)
    throw new Error('league.teams must be even, so every club plays in every round.')
  if (config.onboarding.starterPros > config.onboarding.starterPositions.length)
    throw new Error('onboarding.starterPros is more than the number of starter players.')
  for (const [rarity, [low, high]] of Object.entries(config.cards.ratingBands)) {
    if (low > high)
      throw new Error(`cards.ratingBands.${rarity} has its low end above its high end.`)
  }
  const tiers = config.pass.premium.length
  if (config.pass.free.length !== tiers)
    throw new Error('pass.free and pass.premium need one entry per tier.')
  if (new Set(config.daily.goals.map(goal => goal.id)).size !== config.daily.goals.length)
    throw new Error('daily.goals has two goals with the same id.')
  if (new Set(config.daily.goals.map(goal => goal.kind)).size < config.daily.goalsPerDay)
    throw new Error('daily.goals needs at least as many different kinds as goalsPerDay.')
  const { kick, keepy, warmup, keeper, dribble } = config.minigames
  if (kick.minSpeed > kick.maxSpeed || warmup.green > warmup.gold || keepy.minPeak > keepy.maxPeak || keeper.minDelayMs > keeper.maxDelayMs || dribble.tackleFrom > dribble.tackleTo)
    throw new Error('A minigames range has its low end above its high end.')
  for (const [cabinet, shares] of Object.entries(config.mastery.shares)) {
    if (!(shares[0] <= shares[1] && shares[1] <= shares[2]))
      throw new Error(`mastery.shares.${cabinet} must rise from bronze to gold.`)
  }
  const pairs = new Set<string>()
  for (const edge of config.formations.edges) {
    if (edge.formation === edge.over)
      throw new Error(`formations.edges has ${edge.formation} with an edge over itself.`)
    const pair = [edge.formation, edge.over].sort().join(' v ')
    if (pairs.has(pair))
      throw new Error(`formations.edges lists ${pair} more than once. Give one side the edge.`)
    pairs.add(pair)
  }
  return config
}
