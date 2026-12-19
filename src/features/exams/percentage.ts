/** One decimal place, as shown everywhere a teacher sees a percentage. */
const round = (n: number) => Math.round(n * 10) / 10;

export const percentageOf = (score: number, maxScore: number) => (maxScore > 0 ? round((score / maxScore) * 100) : 0);

export const averageOf = (values: number[]) => (values.length ? round(values.reduce((sum, v) => sum + v, 0) / values.length) : null);
