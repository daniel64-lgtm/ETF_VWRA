// Aurora-Hintergrund mit drei langsam driftenden Farbflächen und feinem Raster.
// Bewegungsreduktion wird über CSS (prefers-reduced-motion) berücksichtigt.

export default function Background() {
  return (
    <>
      <div className="aurora-root" aria-hidden="true">
        <div className="aurora-blob b1" />
        <div className="aurora-blob b2" />
        <div className="aurora-blob b3" />
      </div>
      <div className="grid-texture" aria-hidden="true" />
    </>
  );
}
