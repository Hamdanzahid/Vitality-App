import Anthropic from '@anthropic-ai/sdk'
import { NextResponse } from 'next/server'

/**
 * POST /api/estimate-calories
 *
 * Takes a photo or screenshot of food ({ image: <base64>, mediaType }) and asks
 * Claude's vision to identify what's in it and estimate the calories, returning
 * a strict JSON shape the Calories tile can render as confirmable entries.
 *
 * Needs ANTHROPIC_API_KEY in .env.local (and in Vercel if deployed). The
 * structured-output schema guarantees the response parses — no brittle
 * text-scraping of the model reply.
 */

export const maxDuration = 60

const SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      description: 'Each distinct food or drink identified in the image',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Short food name, e.g. "Chicken biryani (1 plate)"' },
          kcal: { type: 'integer', description: 'Estimated calories for the visible portion' },
          protein_g: { type: 'integer', description: 'Estimated protein in grams' },
          carbs_g: { type: 'integer', description: 'Estimated carbohydrates in grams' },
          fat_g: { type: 'integer', description: 'Estimated fat in grams' },
        },
        required: ['name', 'kcal', 'protein_g', 'carbs_g', 'fat_g'],
        additionalProperties: false,
      },
    },
    total_kcal: { type: 'integer', description: 'Sum of all item calories' },
    confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
    note: { type: 'string', description: 'One short sentence on portion assumptions made' },
  },
  required: ['items', 'total_kcal', 'confidence', 'note'],
  additionalProperties: false,
} as const

const ALLOWED_MEDIA = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const
type MediaType = (typeof ALLOWED_MEDIA)[number]

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: 'missing_api_key' }, { status: 500 })
  }

  let image: string, mediaType: MediaType
  try {
    const body = await req.json()
    image = body.image
    mediaType = ALLOWED_MEDIA.includes(body.mediaType) ? body.mediaType : 'image/jpeg'
    if (typeof image !== 'string' || !image) throw new Error('no_image')
  } catch {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 })
  }

  const client = new Anthropic()
  try {
    const response = await client.messages.create({
      model: 'claude-opus-4-8',
      max_tokens: 2048,
      thinking: { type: 'adaptive' },
      output_config: { format: { type: 'json_schema', schema: SCHEMA } },
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType, data: image } },
            {
              type: 'text',
              text:
                'This is a photo or screenshot of food (a meal, packaging, a nutrition label, or a menu item). ' +
                'Identify each distinct food/drink and estimate its calories and macronutrients (protein, ' +
                'carbohydrates, and fat, all in grams) for the portion shown, using standard nutritional ' +
                'reference values. If a nutrition label is visible, read it directly. ' +
                'If portion size is unclear, assume a typical single serving and say so in the note.',
            },
          ],
        },
      ],
    })

    const text = response.content.find((b) => b.type === 'text')
    if (!text || text.type !== 'text') {
      return NextResponse.json({ error: 'no_result' }, { status: 502 })
    }
    return NextResponse.json(JSON.parse(text.text))
  } catch (err) {
    const status = err instanceof Anthropic.APIError ? err.status ?? 502 : 502
    const reason =
      err instanceof Anthropic.AuthenticationError
        ? 'invalid_api_key'
        : err instanceof Anthropic.RateLimitError
          ? 'rate_limited'
          : 'estimate_failed'
    return NextResponse.json({ error: reason }, { status })
  }
}
