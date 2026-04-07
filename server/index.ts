import {
  BedrockRuntimeClient,
  ConverseCommand,
} from '@aws-sdk/client-bedrock-runtime'
import express from 'express'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { assertAllowedModelId, getAllowedModelIds } from './allowedModels.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const region = process.env.AWS_REGION ?? 'us-east-1'
const port = Number(process.env.PORT ?? 8787)
const maxTokensCap = Number(process.env.MAX_OUTPUT_TOKENS_CAP ?? 8192)

const bedrock = new BedrockRuntimeClient({ region })

type ChatMessage = { role: 'user' | 'assistant'; content: string }

type ChatBody = {
  messages: ChatMessage[]
  modelId: string
  systemPrompt?: string
  maxTokens?: number
  temperature?: number
  topP?: number
}

function textFromConverseOutput(output: {
  message?: { content?: Array<{ text?: string }> }
}): string {
  const blocks = output.message?.content
  if (!blocks?.length) return ''
  return blocks
    .map((b) => (typeof b.text === 'string' ? b.text : ''))
    .join('')
}

const app = express()
app.use(express.json({ limit: '2mb' }))

app.get('/api/config', (_req, res) => {
  res.json({ models: getAllowedModelIds(), region })
})

app.post('/api/chat', async (req, res) => {
  try {
    const body = req.body as ChatBody
    const allowed = getAllowedModelIds()
    assertAllowedModelId(body.modelId, allowed)

    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      res.status(400).json({ error: 'messages must be a non-empty array' })
      return
    }

    const messages = body.messages.map((m) => ({
      role: m.role,
      content: [{ text: m.content }],
    }))

    const maxTokens = Math.min(
      Math.max(1, body.maxTokens ?? 1024),
      maxTokensCap,
    )
    const temperature =
      body.temperature !== undefined
        ? Math.min(1, Math.max(0, body.temperature))
        : undefined
    const topP =
      body.topP !== undefined ? Math.min(1, Math.max(0, body.topP)) : undefined

    const out = await bedrock.send(
      new ConverseCommand({
        modelId: body.modelId,
        messages,
        system: body.systemPrompt?.trim()
          ? [{ text: body.systemPrompt.trim() }]
          : undefined,
        inferenceConfig: {
          maxTokens,
          ...(temperature !== undefined ? { temperature } : {}),
          ...(topP !== undefined ? { topP } : {}),
        },
      }),
    )

    const text = textFromConverseOutput(out.output ?? {})
    res.json({ message: text, stopReason: out.stopReason })
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    console.error(e)
    res.status(500).json({ error: message })
  }
})

const dist = path.join(__dirname, '..', 'dist')
const indexHtml = path.join(dist, 'index.html')
app.use(express.static(dist))
app.get('*', (_req, res, next) => {
  if (!existsSync(indexHtml)) {
    res.status(404).send('Run npm run build to generate dist/, or use npm run dev with Vite.')
    return
  }
  res.sendFile(indexHtml, (err) => {
    if (err) next(err)
  })
})

app.listen(port, () => {
  console.log(`Bedrock playground API http://127.0.0.1:${port}  region=${region}`)
})
