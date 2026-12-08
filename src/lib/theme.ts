/** Shanghai metro line colours, one per station / track segment. */
export const LINE_COLORS = ['#e4002b', '#97d700', '#ffd100', '#5f259f', '#ac4fc6', '#d71671', '#ff6900', '#0094d8', '#71c5e8', '#c1a7e2', '#76232f', '#007b5f', '#ef95cf', '#827a04', '#bba786', '#98d1c0', '#bc796f', '#c4984f']

export const lineColor = (n: number) => LINE_COLORS[(n - 1) % LINE_COLORS.length]
