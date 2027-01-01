import { z } from 'zod'

// Zod writes itself functions while it runs, which the policy of our pages forbids. Without them it reads the same, a little slower.
z.config({ jitless: true })
export { z }
