import { createClient } from '@sanity/client'

const client = createClient({
  projectId: 'znd922gr', 
  dataset: 'production',
  apiVersion: '2026-01-01',
  token: process.env.SANITY_WRITE_TOKEN,
  useCdn: false,
})

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { id } = req.body || {}
  if (!id) {
    return res.status(400).json({ error: 'Missing post id' })
  }

  try {
    const updated = await client
      .patch(id)
      .setIfMissing({ views: 0 })
      .inc({ views: 1 })
      .commit()

    return res.status(200).json({ views: updated.views })
  } catch (err) {
    console.error('View increment error:', err)
    return res.status(500).json({ error: 'Failed to update views' })
  }
}