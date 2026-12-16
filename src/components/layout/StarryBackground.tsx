export default function StarryBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-night"
    >
      <div className="nebula nebula--indigo" />
      <div className="nebula nebula--gold" />
      <div className="nebula nebula--violet" />

      <div className="star-field star-field--small" />
      <div className="star-field star-field--medium" />
      <div className="star-field star-field--large" />

      <div className="absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-night via-night/70 to-transparent" />
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-night/80 to-transparent" />
    </div>
  );
}
