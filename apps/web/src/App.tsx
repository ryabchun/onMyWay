import { cn } from '@/lib/utils'

export default function App() {
  return (
    <main className={cn('grid min-h-screen place-items-center bg-background text-foreground')}>
      <div className="text-center">
        <h1 className="text-2xl font-semibold">onMyWay</h1>
        <p className="text-sm text-muted-foreground">scaffold ready</p>
      </div>
    </main>
  )
}
