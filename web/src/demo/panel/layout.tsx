import type { ReactNode } from 'react'
import { Dentro } from '@/demo/panel/Dentro'

export default function Marco({ children }: { children: ReactNode }) {
  return <Dentro>{children}</Dentro>
}
