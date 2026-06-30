import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  buyTicket,
  getTickets,
  payTicket,
  validateTicket,
  type Ticket,
  type ValidationResult,
} from '@/lib/api'

const CITY = 'zhytomyr'
const TARIFFS = [
  { id: 'single', label: 'Single ride', price: 15 },
  { id: 'day', label: 'Day pass', price: 60 },
]
const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

export default function TicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<ValidationResult | null>(null)

  const reload = () =>
    getTickets()
      .then(setTickets)
      .catch(() => {})

  useEffect(() => {
    reload()
  }, [])

  const buy = async (tariff: string) => {
    setBusy(true)
    try {
      const ticket = await buyTicket(CITY, tariff)
      await payTicket(ticket.id)
      await reload()
    } finally {
      setBusy(false)
    }
  }

  const active = tickets.find((t) => t.status === 'active' && t.pass)

  return (
    <div className="h-full overflow-auto">
      <div className="mx-auto max-w-md space-y-4 p-4">
        <h1 className="text-xl font-semibold">Tickets</h1>

        {active && active.pass && (
          <Card className="flex flex-col items-center gap-3 p-5">
            <div className="rounded-lg bg-white p-3">
              <QRCodeSVG value={active.pass.qrPayload} size={168} />
            </div>
            <div className="text-center">
              <div className="font-medium capitalize">{active.tariff} pass</div>
              <div className="text-xs text-muted-foreground">
                valid until {hhmm(active.pass.validTo)}
              </div>
            </div>
            <Button
              variant="outline"
              className="w-full"
              onClick={async () => setResult(await validateTicket(active.pass!.qrPayload))}
            >
              Validate at gate
            </Button>
            {result && (
              <div className={result.valid ? 'text-sm text-primary' : 'text-sm text-destructive'}>
                {result.valid ? 'Valid pass' : `Rejected: ${result.reason}`}
              </div>
            )}
          </Card>
        )}

        <div>
          <div className="mb-2 text-sm font-medium text-muted-foreground">Buy a ticket</div>
          <div className="grid grid-cols-2 gap-2">
            {TARIFFS.map((t) => (
              <Card key={t.id} className="flex flex-col gap-2 p-4">
                <div className="font-medium">{t.label}</div>
                <div className="text-2xl font-semibold">
                  {t.price} <span className="text-sm font-normal text-muted-foreground">UAH</span>
                </div>
                <Button size="sm" disabled={busy} onClick={() => buy(t.id)}>
                  Buy
                </Button>
              </Card>
            ))}
          </div>
        </div>

        {tickets.length > 0 && (
          <div>
            <div className="mb-2 text-sm font-medium text-muted-foreground">My tickets</div>
            <div className="space-y-2">
              {tickets.map((t) => (
                <Card key={t.id} className="flex items-center justify-between p-3 text-sm">
                  <span className="capitalize">{t.tariff}</span>
                  <span className="text-muted-foreground">{t.status}</span>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
