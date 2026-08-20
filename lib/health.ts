export interface HealthCheckResult {
  ok: true;
  timestamp: string;
}

export function healthCheck(): HealthCheckResult {
  return {
    ok: true,
    timestamp: new Date().toISOString(),
  };
}
