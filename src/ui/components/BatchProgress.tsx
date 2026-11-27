/** "Story 2 of 3" with plain segments. The text carries the meaning; the segments are decoration. */
export function BatchProgress({ current, total, noun = 'Story' }: { /** 1-based. */ current: number; total: number; noun?: string }) {
  return (
    <div className="progress">
      <p className="meta">
        {noun} {current} of {total}
      </p>
      <div className="progress__segments" aria-hidden="true">
        {Array.from({ length: total }, (_, index) => (
          <span key={index} data-filled={index < current ? '' : undefined} />
        ))}
      </div>
    </div>
  );
}
