import ambassadorImg from '../../assets/coup/ambassador.png'
import assassinImg from '../../assets/coup/assassin.png'
import captainImg from '../../assets/coup/captain.png'
import cardBackImg from '../../assets/coup/card-back.png'
import contessaImg from '../../assets/coup/contessa.png'
import dukeImg from '../../assets/coup/duke.png'
import woodTabletopSvg from '../../assets/coup/wood-tabletop.svg'
import type { CoupRole } from '../../lib/coupEngine'

export const COUP_CARD_BACK = cardBackImg
export const COUP_WOOD_TABLETOP = woodTabletopSvg

export const COUP_CARD_IMAGES: Record<CoupRole, string> = {
  duke: dukeImg,
  assassin: assassinImg,
  captain: captainImg,
  ambassador: ambassadorImg,
  contessa: contessaImg,
}

export function getCoupCardCropClass(role?: CoupRole): string {
  if (role === 'duke') {
    return 'absolute h-[147.29%] left-[-32.61%] max-w-none top-[-23.64%] w-[165.13%]'
  }
  return 'absolute h-[124.79%] left-[-18.22%] max-w-none top-[-12.39%] w-[136.45%]'
}
