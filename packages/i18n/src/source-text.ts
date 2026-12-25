import { source as en } from "./messages/en/source";
import { type SourceMessages, sourceText } from "./source-english";
import { sourceMatcher } from "./source-matcher";

export type { TranslatedLocale } from "./locale";
export { type SourceMessages, sourceText } from "./source-english";

const POOL_SIGN_IN_KEYS: ReadonlySet<string> = new Set<keyof SourceMessages>([
  "error.provider.poolSignedOut",
  "error.provider.poolSignedOutNamed",
]);

const WRAPPED_TEXT_VALUES = ["reason", "detail", "cause", "error"] as const;

const TEXT_WITHOUT_MAX_OUTPUT_STEP = [
  ["error.provider.opencodeOutputLimitEndpoint", "error.provider.opencodeOutputLimit"],
  ["error.provider.opencodeOutputLimitEndpointNoLowerEffort", "error.provider.opencodeOutputLimitNoLowerEffort"],
] as const satisfies readonly (readonly [keyof SourceMessages, keyof SourceMessages])[];

export function sourceTextValues(text: string, key: keyof SourceMessages): Readonly<Record<string, string>> | null {
  return sourceMatcher.values(text, key);
}

export function matchingSourceKeys(text: string): readonly string[] {
  return sourceMatcher.matchingKeys(text);
}

export function isUnwrappedSourceText(text: string): boolean {
  const keys = matchingSourceKeys(text);
  return (
    keys.length > 0 &&
    keys.every((key) => {
      const values = sourceMatcher.values(text, key);
      return values !== null && !WRAPPED_TEXT_VALUES.some((name) => name in values);
    })
  );
}

export function withoutMaxOutputStep(text: string): string {
  const keys = matchingSourceKeys(text.trim());
  const plain = TEXT_WITHOUT_MAX_OUTPUT_STEP.find(([key]) => keys.includes(key))?.[1];
  return plain ? sourceText(plain) : text;
}

const templates: Readonly<Record<string, string | Readonly<Record<string, string>>>> = en;

export function isFixedSourceText(text: string): boolean {
  return matchingSourceKeys(text).some((key) => templates[key] === text);
}

export function isPoolSignInText(text: string): boolean {
  return matchingSourceKeys(text).some((key) => POOL_SIGN_IN_KEYS.has(key));
}
