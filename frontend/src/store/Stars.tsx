/** Shows a rating as 5 stars, filled to the nearest half. */
export function Stars({ rating, size = 'normal' }: { rating: number; size?: 'normal' | 'big' }) {
  const percent = Math.max(0, Math.min(100, (Math.round(rating * 2) / 2 / 5) * 100))
  return (
    <span className={`stars ${size}`} role="img" aria-label={`${rating} out of 5 stars`}>
      <span className="stars-empty">★★★★★</span>
      <span className="stars-full" style={{ width: `${percent}%` }}>
        ★★★★★
      </span>
    </span>
  )
}
