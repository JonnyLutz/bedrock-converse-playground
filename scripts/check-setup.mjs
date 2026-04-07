#!/usr/bin/env node
/**
 * Quick checks: AWS CLI identity + (optional) list Bedrock foundation models.
 * Requires AWS CLI v2 and credentials configured (same as the Node SDK uses).
 */
import { spawnSync } from 'node:child_process'
import process from 'node:process'

const region = process.env.AWS_REGION ?? 'us-east-1'

function sh(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8' })
  return { ok: r.status === 0, stdout: r.stdout ?? '', stderr: r.stderr ?? '' }
}

console.log(`Using region: ${region}\n`)

const aws = sh('aws', ['sts', 'get-caller-identity', '--output', 'json'])
if (!aws.ok) {
  console.error('AWS CLI: sts get-caller-identity failed.')
  console.error(aws.stderr || aws.stdout)
  console.error('\nInstall AWS CLI v2 and run aws configure or aws sso login.')
  process.exit(1)
}
console.log('Caller identity:', aws.stdout.trim())

const list = sh('aws', [
  'bedrock',
  'list-foundation-models',
  '--region',
  region,
  '--output',
  'json',
])
if (!list.ok) {
  console.warn('\nlist-foundation-models failed (optional check).')
  console.warn(list.stderr || list.stdout)
  console.warn(
    '\nIf you see AccessDenied, attach bedrock:ListFoundationModels or rely on the Bedrock console for model access.',
  )
  process.exit(0)
}

let count = 0
try {
  const j = JSON.parse(list.stdout)
  count = j.modelSummaries?.length ?? 0
} catch {
  /* ignore */
}
console.log(
  `\nBedrock returned ${count} foundation model summaries in ${region} (catalog only; Converse still needs Model access + IAM Converse on those models).`,
)
