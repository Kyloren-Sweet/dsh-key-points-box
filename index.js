/**
 * Host half of the key-points-box plugin. Contributes one system-prompt section that
 * asks the model to open a substantive chat final answer with a `focus` fence
 * where the instruction applies. The Client half renders that fence as the
 * highlighted box in Chat.
 */

export const inject = ['systemPrompt']

const SECTION_NAME = 'dsh-key-points-box'
const SECTION_ORDER = 8000

const FOCUS_PROMPT = [
  '## Focus box for final answers',
  '',
  'The DeepSeek Harness web or desktop chat renders a fenced code block tagged `focus` as a highlighted "Key points" box. When your final answer will be shown in that chat interface and is an ordinary conversational reply, open the final answer with exactly one `focus` fence before any other text so the takeaway is visible at a glance:',
  '',
  '```focus',
  '- **Most important conclusion or outcome** in one short sentence',
  '- Second key point or concrete next step (1-3 points total)',
  '```',
  '',
  'Rules:',
  '- Write the points in the same language as the user; keep each short and self-contained; mark the crucial phrase with **bold** when it helps. Never put code inside the focus fence; real code goes in its own fenced block with its language tag.',
  '- Use at most one focus fence per reply, and only at the very start of the final answer. Never place it mid-reply, never repeat it, and never show the fence syntax as an example; use a `text` fence if you must demonstrate it.',
  '- Do not use a focus fence for greetings, short confirmations, progress updates, or narration between tool calls.',
  '- Skip the focus fence entirely when the user specified a format or asked for only JSON, XML, code, or data; when the answer is consumed by a tool or written to a file; or on non-chat surfaces such as a CLI or automation. If the instruction does not apply, ignore it completely.',
  '- Keep evidence, explanations, steps, code, and caveats in the normal answer after the focus fence.',
].join('\n')

export function apply(ctx) {
  ctx.effect(() => ctx.systemPrompt.section({
    name: SECTION_NAME,
    order: SECTION_ORDER,
    text: FOCUS_PROMPT,
    interpolate: false,
  }), 'dsh-key-points-box: system prompt')
}
