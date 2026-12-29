import type { components } from './schema'

export type ApiSchemas = components['schemas']

/**
 * A generated API type with its real nullability. The API's OpenAPI document marks every text and
 * list as nullable and no enum as such, whatever the C# record says. So name the fields that can
 * be null, as `string?` or `Enum?` in the record, and the rest are required:
 * `ApiShape<'WalletSummaryResponse', 'notes' | 'purpose'>`.
 */
export type ApiShape<Name extends keyof ApiSchemas, NullableField extends keyof ApiSchemas[Name] = never> = {
  [Field in keyof ApiSchemas[Name]]: Field extends NullableField
    ? NonNullable<ApiSchemas[Name][Field]> | null
    : NonNullable<ApiSchemas[Name][Field]>
}
