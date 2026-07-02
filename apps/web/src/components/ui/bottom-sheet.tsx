import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface Props {
  open: boolean
  title?: string
  children: React.ReactNode
  footer?: React.ReactNode
  className?: string
  onClose: () => void
}

export function BottomSheet({ open, title, children, footer, className, onClose }: Props) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-40">
      <button className="absolute inset-0 bg-black/35" aria-label="Close" onClick={onClose} />
      <section
        className={cn(
          'absolute inset-x-0 bottom-0 max-h-[88vh] overflow-hidden rounded-t-2xl bg-background shadow-2xl',
          className,
        )}
      >
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-muted-foreground/25" />
        <header className="flex items-center justify-between px-4 py-3">
          <div className="text-base font-semibold">{title}</div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X size={18} />
          </Button>
        </header>
        <div className="max-h-[66vh] overflow-auto px-4 pb-4">{children}</div>
        {footer && <footer className="border-t p-4">{footer}</footer>}
      </section>
    </div>
  )
}
