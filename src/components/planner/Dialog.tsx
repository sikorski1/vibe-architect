import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { t } from '../../i18n.ts'
import { IconButton } from '../hud/IconButton.tsx'

export function Dialog({ title, className = '', children, close }: {
  title: string
  className?: string
  children: ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} aria-label={title} className={'planner-dialog ' + className} onCancel={close}
    onClick={event => { if (event.target === event.currentTarget) close() }}>
    <div className="dialog-inner">
      <div className="panel-title dialog-header"><h2>{title}</h2>
        <IconButton icon={X} label={t('Close')} onClick={close}/>
      </div>
      {children}
    </div>
  </dialog>
}
