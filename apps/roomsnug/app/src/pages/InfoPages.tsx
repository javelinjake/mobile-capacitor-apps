import { HOW_IT_WORKS, PRIVACY, ROOM_RULES } from '@/config/info-copy'
import { InfoScreen } from '@/features/info/InfoScreen'

export const HowPage = () => <InfoScreen title="How it works" sections={HOW_IT_WORKS} />
export const RulesPage = () => <InfoScreen title="Room rules" sections={ROOM_RULES} />
export const PrivacyPage = () => <InfoScreen title="Privacy" sections={PRIVACY} />
