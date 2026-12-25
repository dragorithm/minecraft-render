export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

export const length = v => Math.sqrt(dot(v, v))

export const normalize = v => {
    const magnitude = length(v)
    return magnitude === 0 ? [0, 0, 0] : [v[0] / magnitude, v[1] / magnitude, v[2] / magnitude]
}

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]

export const subtract = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]

export const scale = (v, factor) => [v[0] * factor, v[1] * factor, v[2] * factor]
