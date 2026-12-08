/**
 * A value as a JavaScript literal that is safe inside an inline <script>:
 * JSON leaves `<` and `/` alone, so a string could close the element early.
 */
export function scriptLiteral(value: unknown): string {
    return JSON.stringify(value).replace(
        /[<>/\u2028\u2029]/g,
        (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`,
    )
}
