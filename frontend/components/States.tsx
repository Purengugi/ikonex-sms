export function LoadingSpinner({ size = 20 }: { size?: number }) {
  return (
    <div style={{
      width: size, height: size, border: `2px solid var(--border)`,
      borderTopColor: 'var(--navy)', borderRadius: '50%',
      animation: 'spin 0.6s linear infinite', display: 'inline-block'
    }} />
  );
}

export function PageLoader() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 80 }}>
      <LoadingSpinner size={28} />
    </div>
  );
}

export function EmptyState({ message, description }: { message: string; description?: string }) {
  return (
    <div style={{ textAlign: 'center', padding: '60px 20px' }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)', marginBottom: 6 }}>{message}</div>
      {description && <div style={{ fontSize: 12, color: 'var(--muted)' }}>{description}</div>}
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div style={{ textAlign: 'center', padding: '60px 20px' }}>
      <div style={{ fontSize: 13, color: 'var(--red)', fontWeight: 500 }}>{message}</div>
    </div>
  );
}
