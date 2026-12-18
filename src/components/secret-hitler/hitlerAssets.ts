import fascistPolicy from '../../assets/hitler/fascist-policy.png'
import fascistRole from '../../assets/hitler/fascist-role.png'
import fuhrerRole from '../../assets/hitler/fuhrer-role.png'
import liberalPolicy from '../../assets/hitler/liberal-policy.png'
import liberalRole from '../../assets/hitler/liberal-role.png'
import policyBack from '../../assets/hitler/policy-back.png'
import roleBack from '../../assets/hitler/role-back.png'

export const HITLER_ROLE_CARDS = {
  liberal: liberalRole,
  fascist: fascistRole,
  fuhrer: fuhrerRole,
} as const

export const HITLER_ROLE_BACK = roleBack

export const HITLER_POLICY_CARDS = {
  liberal: liberalPolicy,
  fascist: fascistPolicy,
} as const

export const HITLER_POLICY_BACK = policyBack
