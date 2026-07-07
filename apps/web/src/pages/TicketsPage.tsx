import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { BottomSheet } from '@/components/ui/bottom-sheet'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { SegmentedControl } from '@/components/ui/segmented-control'
import {
  buyTicket,
  formatPrice,
  getTicketProducts,
  getTickets,
  payTicket,
  validateTicket,
  type TicketProduct,
  type Ticket,
  type ValidationResult,
} from '@/lib/api'
import { useApp } from '@/store/app'

const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

type Tab = 'store' | 'mine'

const kindLabel = (product: TicketProduct, lang: 'UA' | 'EN') => {
  if (product.concession) return lang === 'UA' ? 'Пільговий' : 'Concession'
  const labels: Record<string, { ua: string; en: string }> = {
    single_ride: { ua: 'Разовий', en: 'Single ride' },
    concession_ride: { ua: 'Пільговий', en: 'Concession' },
  }
  const label = labels[product.kind]
  if (label) return lang === 'UA' ? label.ua : label.en
  return product.kind.replace(/_/g, ' ')
}

export default function TicketsPage() {
  const { cityId, lang } = useApp()
  const [products, setProducts] = useState<TicketProduct[]>([])
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [tab, setTab] = useState<Tab>('store')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<ValidationResult | null>(null)
  const [pass, setPass] = useState<Ticket | null>(null)

  const reload = () =>
    getTickets()
      .then(setTickets)
      .catch(() => {})

  useEffect(() => {
    reload()
  }, [])

  useEffect(() => {
    setProducts([])
    getTicketProducts(cityId)
      .then(setProducts)
      .catch(() => {})
  }, [cityId])

  const buy = async (productId: string) => {
    setBusy(true)
    try {
      const ticket = await buyTicket(cityId, productId)
      await payTicket(ticket.id)
      await reload()
      setTab('mine')
    } finally {
      setBusy(false)
    }
  }

  const active = tickets.find((ticket) => ticket.status === 'active' && ticket.pass)

  return (
    <div className="h-full overflow-auto bg-muted/40">
      <div className="bg-brand p-4 text-brand-foreground">
        <div className="mx-auto max-w-md space-y-3">
          <h1 className="text-xl font-semibold">{lang === 'UA' ? 'Квитки' : 'Tickets'}</h1>
          <SegmentedControl
            items={[
              { id: 'store', label: lang === 'UA' ? 'Магазин' : 'Store' },
              { id: 'mine', label: lang === 'UA' ? 'Ваші квитки' : 'Your tickets' },
            ]}
            value={tab}
            onChange={setTab}
          />
        </div>
      </div>

      <div className="mx-auto max-w-md space-y-4 p-4">
        {tab === 'store' && (
          <section className="space-y-3">
            <div className="text-sm font-semibold text-muted-foreground">
              {lang === 'UA' ? 'Доступні квитки' : 'Available tickets'}
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {products.map((product) => (
                <Card key={product.id} className="flex w-48 shrink-0 flex-col overflow-hidden">
                  <div className="bg-ticket p-4 text-ticket-foreground">
                    <div className="text-xs font-medium uppercase leading-snug tracking-wide text-orange-200">
                      {kindLabel(product, lang)}
                    </div>
                    <div className="mt-4 text-4xl font-semibold">{product.quantity}</div>
                    <div className="text-xs">
                      {lang === 'UA'
                        ? product.quantity === 1
                          ? 'поїздка'
                          : 'поїздок'
                        : product.quantity === 1
                          ? 'ride'
                          : 'rides'}
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-3">
                    <div>
                      <div className="text-sm font-medium">
                        {lang === 'UA' ? product.name : product.nameEn}
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {lang === 'UA' ? product.description : product.descriptionEn}
                      </div>
                    </div>
                    <div className="mt-auto pt-3">
                      <div className="mb-3 text-xl font-semibold">
                        {formatPrice(product.price, product.currency)}
                      </div>
                      <Button
                        size="sm"
                        className="w-full"
                        disabled={busy}
                        onClick={() => buy(product.id)}
                      >
                        {lang === 'UA' ? 'Купити' : 'Buy'}
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
            {products.length === 0 && (
              <Card className="p-4 text-sm text-muted-foreground">
                {lang === 'UA' ? 'Завантажуємо квитки...' : 'Loading tickets...'}
              </Card>
            )}
          </section>
        )}

        {tab === 'mine' && (
          <section className="space-y-3">
            {active && (
              <Card className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm text-muted-foreground">
                      {lang === 'UA' ? 'Активний квиток' : 'Active ticket'}
                    </div>
                    <div className="text-lg font-semibold">{active.tariff}</div>
                    <div className="text-xs text-muted-foreground">
                      {active.pass &&
                        `${lang === 'UA' ? 'діє до' : 'valid until'} ${hhmm(active.pass.validTo)}`}
                    </div>
                  </div>
                  <Button onClick={() => setPass(active)}>
                    {lang === 'UA' ? 'Показати QR' : 'Show QR'}
                  </Button>
                </div>
              </Card>
            )}

            {tickets.map((ticket) => (
              <Card key={ticket.id} className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(ticket.purchasedAt).toLocaleDateString()}
                    </div>
                    <div className="font-semibold">{ticket.tariff}</div>
                    <div className="text-sm text-muted-foreground">
                      {formatPrice(ticket.price, ticket.currency)}
                    </div>
                  </div>
                  <div className="space-y-2 text-right">
                    <div className="text-xs text-muted-foreground">{ticket.status}</div>
                    <Button size="sm" variant="outline" onClick={() => buy(ticket.tariff)}>
                      {lang === 'UA' ? 'Купити ще' : 'Buy again'}
                    </Button>
                  </div>
                </div>
              </Card>
            ))}

            {tickets.length === 0 && (
              <Card className="p-4 text-sm text-muted-foreground">
                {lang === 'UA' ? 'Квитків ще немає.' : 'No tickets yet.'}
              </Card>
            )}
          </section>
        )}
      </div>

      <BottomSheet
        open={!!pass}
        title={lang === 'UA' ? 'QR-квиток' : 'QR pass'}
        onClose={() => setPass(null)}
      >
        {pass?.pass && (
          <div className="flex flex-col items-center gap-4 pb-4">
            <div className="rounded-xl bg-white p-4">
              <QRCodeSVG value={pass.pass.qrPayload} size={220} />
            </div>
            <div className="text-center">
              <div className="font-semibold">{pass.tariff}</div>
              <div className="text-xs text-muted-foreground">
                {lang === 'UA' ? 'діє до' : 'valid until'} {hhmm(pass.pass.validTo)}
              </div>
            </div>
            <Button
              variant="outline"
              className="w-full"
              onClick={async () => setResult(await validateTicket(pass.pass!.qrPayload))}
            >
              {lang === 'UA' ? 'Показати інспектору' : 'Show to inspector'}
            </Button>
            {result && (
              <div className={result.valid ? 'text-sm text-primary' : 'text-sm text-destructive'}>
                {result.valid
                  ? lang === 'UA'
                    ? 'Квиток дійсний'
                    : 'Valid pass'
                  : `Rejected: ${result.reason}`}
              </div>
            )}
          </div>
        )}
      </BottomSheet>
    </div>
  )
}
