import { useState } from 'react'
import { formatPrice } from '../api'

export interface DayTotal {
  date: string
  total: number
  orders: number
}

const dayLabel = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

/** A nice round top for the axis: 0, then 1/2/5 × 10ⁿ above the max. */
function niceMax(max: number) {
  if (max <= 0) return 10
  const p = 10 ** Math.floor(Math.log10(max))
  return ([1, 2, 5, 10].find((m) => m * p >= max) ?? 10) * p
}

/**
 * Daily sales as thin bars. One series, so one colour and no legend.
 * Hover (or keyboard focus) on a day shows its numbers; a table view is below.
 */
export function SalesChart({ days }: { days: DayTotal[] }) {
  const [active, setActive] = useState<number | null>(null)
  const top = niceMax(Math.max(...days.map((d) => d.total)))
  const shown = active === null ? null : days[active]

  return (
    <div className="chart">
      <div className="chart-plot" onMouseLeave={() => setActive(null)}>
        <div className="chart-axis" aria-hidden="true">
          <span>{formatPrice(top)}</span>
          <span>{formatPrice(top / 2)}</span>
          <span>€0</span>
        </div>
        <div className="chart-bars" role="list" aria-label="Sales per day, last 30 days">
          <div className="chart-grid" aria-hidden="true" />
          {days.map((d, i) => (
            <div
              key={d.date}
              role="listitem"
              tabIndex={0}
              className={`chart-col ${active === i ? 'active' : ''}`}
              aria-label={`${dayLabel(d.date)}: ${formatPrice(d.total)} from ${d.orders} order${d.orders === 1 ? '' : 's'}`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
            >
              {d.total > 0 && <span className="chart-bar" style={{ height: `${(d.total / top) * 100}%` }} />}
            </div>
          ))}
          {shown && active !== null && (
            <div
              className="chart-tip"
              // Near the edges, open the tip inwards so it stays inside the chart
              style={{
                left: `${((active + 0.5) / days.length) * 100}%`,
                transform: `translateX(${active < 4 ? '-10%' : active > days.length - 5 ? '-90%' : '-50%'})`,
              }}
              role="status"
            >
              <strong>{dayLabel(shown.date)}</strong>
              <span>{formatPrice(shown.total)}</span>
              <span className="muted">
                {shown.orders} order{shown.orders === 1 ? '' : 's'}
              </span>
            </div>
          )}
        </div>
      </div>
      <div className="chart-x" aria-hidden="true">
        <span>{dayLabel(days[0].date)}</span>
        <span>{dayLabel(days[Math.floor(days.length / 2)].date)}</span>
        <span>Today</span>
      </div>
      <details className="chart-table">
        <summary className="small">Show as a table</summary>
        <table>
          <thead>
            <tr>
              <th>Day</th>
              <th className="right">Orders</th>
              <th className="right">Sales</th>
            </tr>
          </thead>
          <tbody>
            {days
              .filter((d) => d.orders > 0)
              .reverse()
              .map((d) => (
                <tr key={d.date}>
                  <td>{dayLabel(d.date)}</td>
                  <td className="right">{d.orders}</td>
                  <td className="right">{formatPrice(d.total)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
