export const zeroColor = () => [0, 0, 0]

export const addColor = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]

export const scaleColor = (color, scale) => [color[0] * scale, color[1] * scale, color[2] * scale]

export const multiplyColor = (a, b) => [a[0] * b[0], a[1] * b[1], a[2] * b[2]]

export const srgbToLinear = value => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)

export const linearToSrgb = value => (value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055)

export const greenSpill = color => color[1] - (color[0] + color[2]) / 2

export const averageLinearColor = image => {
    const sum = [0, 0, 0]
    let weight = 0

    for (let index = 0; index < image.data.length; index += 4) {
        const alpha = image.data[index + 3] / 255
        if (alpha === 0) continue

        sum[0] += srgbToLinear(image.data[index] / 255) * alpha
        sum[1] += srgbToLinear(image.data[index + 1] / 255) * alpha
        sum[2] += srgbToLinear(image.data[index + 2] / 255) * alpha
        weight += alpha
    }

    return weight === 0 ? [0, 0, 0] : scaleColor(sum, 1 / weight)
}
