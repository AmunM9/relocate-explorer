export function scoreColor(score: number): string {
  if (score < 4) return '#f43f5e';
  if (score < 7) return '#eab308';
  if (score < 9) return '#22c55e';
  return '#06b6d4';
}

export function scoreLabel(score: number): string {
  if (score < 4) return 'Low';
  if (score < 7) return 'Average';
  if (score < 9) return 'Good';
  return 'Excellent';
}
