/**
 * Background for a dark homepage band: two slow-drifting blurred sunset blobs
 * and a fine grain. Purely decorative; place it as the band's first child.
 */
export default function BandDecor() {
  return (
    <div className="band-decor" aria-hidden="true">
      <span />
      <span />
    </div>
  );
}
