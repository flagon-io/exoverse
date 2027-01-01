import { describe, expect, it } from 'vitest'
import { measure, readProduct } from './product'

const inches = (text: string) => { const m = measure(text); return m && [m.w, m.d, m.h].map((n) => n && Math.round(n * 120) / 10) }
describe('the size of real things', () => {
  it('reads the way Amazon writes it', () => {
    expect(inches('Product Dimensions\t23.6"D x 47.2"W x 29.5"H')).toEqual([47.2, 23.6, 29.5])
    expect(inches('Item Dimensions D x W x H  15.7"D x 31.5"W x 63"H')).toEqual([31.5, 15.7, 63])
    expect(inches('Product Dimensions: 80 x 60 x 12 inches; 90 Pounds')).toEqual([80, 60, 12])
  })
  it('knows centimeters, feet, fractions and names of the sides', () => {
    expect(inches('Size: 120 x 60 x 75 cm')).toEqual([47.2, 23.6, 29.5])
    expect(inches('8 ft x 4 ft x 1 ft raised bed')).toEqual([96, 48, 12])
    expect(inches('30 1/2 in. W x 20 in. D x 35 3/4 in. H')).toEqual([30.5, 20, 35.8])
    expect(inches('Width 84 in x Depth 36 in')).toBeTruthy()
    expect(inches("Rug 5' x 8'")).toEqual([96, 60, null])
  })
  it('prefers the thing to the box it comes in', () => expect(inches('Package Dimensions: 50 x 30 x 8 inches\nProduct Dimensions: 47 x 24 x 29 inches')).toEqual([47, 24, 29]))
  it('finds nothing where there is nothing', () => expect(measure('A very nice chair, 4.5 out of 5 stars, 1,234 ratings')).toBeNull())
})
it('takes the name out of a link, and drops who shared it', () => {
  const p = readProduct('https://www.amazon.com/Somebody-Mid-Century-Walnut-Coffee-Table/dp/B000000000/ref=sr_1_5?tag=x&qid=1\nProduct Dimensions 23.6"D x 47.2"W x 17"H')
  expect(p).toMatchObject({ name: 'Somebody Mid Century Walnut Coffee Table', kind: 'table', link: 'https://www.amazon.com/dp/B000000000' })
  expect(p.w).toBeCloseTo(47.2 / 12)
})
it('knows what things are', () => {
  for (const [text, kind] of [['Zed Queen Platform Bed Frame with Headboard', 'bed'], ['Galvanized Raised Garden Bed 8x4x1 ft', 'garden'], ['65-Inch Class 4K Smart TV', 'screen'], ['TV Stand for 65 inch TVs', 'dresser'], ['Velvet Accent Chair', 'sofa'], ['5 tier bookshelf', 'shelves']]) expect(readProduct(text).kind, text).toBe(kind)
})
