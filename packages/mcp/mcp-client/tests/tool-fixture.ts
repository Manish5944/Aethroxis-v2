/** Local replacements for the deepseek-only `@aethroxis/tool-testkit` helpers, built on Aethroxis's ToolRuntime. */
import type { Context } from '@aethroxis/cordis'
import type { ToolExecutionInput, ToolExecutionResult } from '@aethroxis/tools'

/** Run one tool call through the Aethroxis ToolRuntime. */
export async function executeToolFixture(ctx: Context, input: ToolExecutionInput): Promise<ToolExecutionResult> {
  return ctx.tools.execute(input)
}

/** Run one tool call through the Aethroxis ToolRuntime (model-tool equivalent). */
export async function executeModelToolFixture(ctx: Context, input: ToolExecutionInput): Promise<ToolExecutionResult> {
  return ctx.tools.execute(input)
}
