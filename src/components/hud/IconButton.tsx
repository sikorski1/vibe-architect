import type { ComponentProps } from 'react'
import type { LucideIcon } from 'lucide-react'

type Props = ComponentProps<'button'> & { label: string, icon: LucideIcon, size?: number }

export function IconButton({ label, icon: Icon, className = '', size = 18, ...props }: Props) {
  return <button type="button" className={'icon ' + className} title={label} aria-label={label} {...props}>
    <Icon size={size} aria-hidden />
  </button>
}
