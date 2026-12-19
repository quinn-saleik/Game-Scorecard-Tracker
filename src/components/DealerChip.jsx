// The dealer marker on phone scoreboards: a small card chip LEFT of the avatar,
// so it never collides with an earned hat.
export default function DealerChip() {
  return (
    <span className="dealer-chip" role="img" aria-label="Dealer" title="Dealer">
      🃏
    </span>
  );
}
