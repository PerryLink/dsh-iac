// @generated-from dsh-plugin-start/templates/setup-hint.ts@v2
// Zero-dependency setup-hint helper aligned with DSH HarnessError and structured tool outputs.
// Hard preconditions should throw a HarnessError subclass (with a literal `this.name`) using
// `formatSetupHintText(...)` as the message. Non-failing empty states on object-typed tools
// should return `toStructuredSetupHint(...)` inside the declared `output` schema.

export interface SetupHintPayload {
  code: `E_${string}`
  summary: string
  nextAction: string
  yamlSnippet?: string
  docUrl?: string
}

export function formatSetupHintText(input: SetupHintPayload): string {
  const base = `${input.summary}（${input.code}）｜下一步：${input.nextAction}`
  return input.docUrl ? `${base}（详见 ${input.docUrl}）` : base
}

export function toStructuredSetupHint(input: SetupHintPayload): SetupHintPayload {
  return {
    code: input.code,
    summary: input.summary,
    nextAction: input.nextAction,
    ...(input.yamlSnippet ? { yamlSnippet: input.yamlSnippet.trim() } : {}),
    ...(input.docUrl ? { docUrl: input.docUrl } : {}),
  }
}
