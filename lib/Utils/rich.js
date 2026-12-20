// @ts-nocheck
import { randomUUID } from 'node:crypto';
const HEADING = /^(#{1,4})\s+(.+)$/;
const DIRECTIVE_OPEN = /^:::([a-zA-Z]+)\s*$/;
const DIRECTIVE_CLOSE = /^:::\s*$/;
const CODE_FENCE = /^```(\w*)\s*$/;
const IMAGE_LINE = /^!\[[^\]]*\]\(([^)]+)\)\s*$/;
const TABLE_SEPARATOR = /^\s*\|?\s*:?-{2,}[\s|:-]*$/;
const JS_KEYWORDS = new Set([
    'break', 'case', 'catch', 'continue', 'debugger', 'delete', 'do', 'else',
    'finally', 'for', 'function', 'if', 'in', 'instanceof', 'new', 'return',
    'switch', 'this', 'throw', 'try', 'typeof', 'var', 'void', 'while',
    'with', 'true', 'false', 'null', 'undefined', 'class', 'const', 'assert',
    'super', 'extends', 'export', 'import', 'from', 'as', 'default', 'yield',
    'static', 'let', 'async', 'await', 'get', 'set',
]);
const KEYWORDS_BY_LANGUAGE = {
    javascript: JS_KEYWORDS,
    js: JS_KEYWORDS,
    typescript: JS_KEYWORDS,
    ts: JS_KEYWORDS,
    python: new Set([
        'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break',
        'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally',
        'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal',
        'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield',
    ]),
};
function splitTableRow(line) {
    let row = line.trim();
    if (row.startsWith('|'))
        row = row.slice(1);
    if (row.endsWith('|'))
        row = row.slice(0, -1);
    return row.split('|').map((cell) => cell.trim());
}
function toTableRows(rows) {
    if (rows.length === 0)
        return [];
    const [header, ...body] = rows;
    const columnCount = Math.max(header.length, ...body.map((row) => row.length));
    const padRow = (row) => [
        ...row,
        ...Array(columnCount - row.length).fill(''),
    ];
    return [
        { is_header: true, cells: padRow(header) },
        ...body.map((row) => ({ is_header: false, cells: padRow(row) })),
    ];
}
function tokenizeCode(source, language) {
    const keywords = KEYWORDS_BY_LANGUAGE[language.toLowerCase()] ?? new Set();
    const tokens = [];
    function append(content, highlightType) {
        const previous = tokens[tokens.length - 1];
        if (previous && previous.highlightType === highlightType) {
            previous.codeContent += content;
        }
        else {
            tokens.push({ codeContent: content, highlightType });
        }
    }
    let index = 0;
    while (index < source.length) {
        const char = source[index];
        // Whitespace
        if (/\s/.test(char)) {
            const start = index;
            while (index < source.length && /\s/.test(source[index]))
                index++;
            append(source.slice(start, index), 0);
            continue;
        }
        // Single-line comments
        if (char === '/' && source[index + 1] === '/') {
            const start = index;
            index += 2;
            while (index < source.length && source[index] !== '\n')
                index++;
            append(source.slice(start, index), 5);
            continue;
        }
        // Strings: single quotes, double quotes, and template literals
        if (char === '"' || char === "'" || char === '`') {
            const start = index;
            const quote = char;
            index++;
            while (index < source.length) {
                if (source[index] === '\\' && index + 1 < source.length) {
                    index += 2;
                }
                else if (source[index] === quote) {
                    index++;
                    break;
                }
                else {
                    index++;
                }
            }
            append(source.slice(start, index), 3);
            continue;
        }
        
        if (/[0-9]/.test(char)) {
            const start = index;
            while (index < source.length && /[0-9.]/.test(source[index]))
                index++;
            append(source.slice(start, index), 4);
            continue;
        }
        
        if (/[a-zA-Z_$]/.test(char)) {
            const start = index;
            while (index < source.length && /[a-zA-Z0-9_$]/.test(source[index])) {
                index++;
            }
            const identifier = source.slice(start, index);
            let type = 0;
            if (keywords.has(identifier)) {
                type = 1;
            }
            else {
                let lookahead = index;
                while (lookahead < source.length && /\s/.test(source[lookahead])) {
                    lookahead++;
                }
                if (source[lookahead] === '(')
                    type = 2;
            }
            append(identifier, type);
            continue;
        }
        
        if (char === '.') {
            const start = index;
            index++;
            while (index < source.length && /[a-zA-Z0-9_$]/.test(source[index])) {
                index++;
            }
            if (index - start > 1) {
                append(source.slice(start, index), 6);
            }
            else {
                append('.', 0);
            }
            continue;
        }
        append(char, 0);
        index++;
    }
    return tokens;
}
const TOKEN_TYPE_NAMES = {
    0: 'DEFAULT',
    1: 'KEYWORD',
    2: 'METHOD',
    3: 'STR',
    4: 'NUMBER',
    5: 'COMMENT',
    6: 'PROPERTY',
};
function createLayout(type, value) {
    return {
        view_model: {
            [Array.isArray(value) ? 'primitives' : 'primitive']: value,
            __typename: `GenAI${type}LayoutViewModel`,
        },
    };
}
export function buildRichMessageContent(message, botJid) {
    const lines = message.replace(/\r\n/g, '\n').split('\n');
    const submessages = [];
    const sections = [];
    let lineIndex = 0;
    let paragraphLines = [];
    function flushParagraph() {
        const text = paragraphLines.join('\n').trim();
        if (!text)
            return;
        paragraphLines = [];
        submessages.push({ messageType: 2, messageText: text });
        sections.push(createLayout('Single', {
            text,
            __typename: 'GenAIMarkdownTextUXPrimitive',
        }));
    }
    while (lineIndex < lines.length) {
        const line = lines[lineIndex];
        const directiveMatch = DIRECTIVE_OPEN.exec(line);
        // Special directives, currently only :::suggest is rendered.
        if (directiveMatch) {
            flushParagraph();
            const directiveLines = [];
            lineIndex++;
            while (lineIndex < lines.length &&
                !DIRECTIVE_CLOSE.test(lines[lineIndex])) {
                directiveLines.push(lines[lineIndex]);
                lineIndex++;
            }
            lineIndex++;
            if (directiveMatch[1].toLowerCase() === 'suggest') {
                const suggestions = directiveLines
                    .map((entry) => entry.replace(/^[-*]\s*/, '').trim())
                    .filter(Boolean)
                    .flatMap((entry) => entry.split('|').filter(Boolean));
                if (suggestions.length > 0) {
                    submessages.push({
                        messageType: 6,
                        dynamicMetadata: { type: 1 },
                    });
                    sections.push(createLayout('ActionRow', suggestions.map((prompt) => ({
                        prompt_text: prompt,
                        prompt_type: 'SUGGESTED_PROMPT',
                        __typename: 'GenAIFollowUpSuggestionPillPrimitive',
                    }))));
                }
            }
            continue;
        }
        // Fenced code blocks
        const codeFenceMatch = CODE_FENCE.exec(line);
        if (codeFenceMatch) {
            flushParagraph();
            const codeLines = [];
            lineIndex++;
            while (lineIndex < lines.length &&
                !CODE_FENCE.test(lines[lineIndex])) {
                codeLines.push(lines[lineIndex]);
                lineIndex++;
            }
            lineIndex++;
            const language = codeFenceMatch[1] || 'plaintext';
            const code = codeLines.join('\n');
            const tokens = tokenizeCode(code, language);
            submessages.push({
                messageType: 5,
                codeMetadata: {
                    codeLanguage: language,
                    codeBlocks: tokens,
                },
            });
            sections.push(createLayout('Single', {
                language,
                code_blocks: tokens.map((token) => ({
                    content: token.codeContent,
                    type: TOKEN_TYPE_NAMES[token.highlightType],
                })),
                __typename: 'GenAICodeUXPrimitive',
            }));
            continue;
        }
        // Markdown tables
        const nextLine = lines[lineIndex + 1];
        if (line.includes('|') &&
            nextLine?.includes('|') &&
            TABLE_SEPARATOR.test(nextLine)) {
            flushParagraph();
            const tableData = [splitTableRow(line)];
            lineIndex += 2;
            while (lineIndex < lines.length &&
                lines[lineIndex].includes('|') &&
                lines[lineIndex].trim().length > 0) {
                tableData.push(splitTableRow(lines[lineIndex]));
                lineIndex++;
            }
            const tableRows = toTableRows(tableData);
            submessages.push({
                messageType: 4,
                tableMetadata: {
                    title: '',
                    rows: tableRows.map((row) => ({
                        items: row.cells,
                        ...(row.is_header ? { isHeading: true } : {}),
                    })),
                },
            });
            sections.push(createLayout('Single', {
                rows: tableRows,
                __typename: 'GenATableUXPrimitive',
            }));
            continue;
        }
        // Standalone Markdown image
        const imageMatch = IMAGE_LINE.exec(line);
        if (imageMatch) {
            flushParagraph();
            const imageUrl = imageMatch[1];
            submessages.push({
                messageType: 1,
                gridImageMetadata: {
                    gridImageUrl: { imagePreviewUrl: imageUrl },
                },
            });
            sections.push(createLayout('Single', {
                media: {
                    url: imageUrl,
                    mime_type: 'image/png',
                },
                imagine_type: 'IMAGE',
                status: { status: 'READY' },
                __typename: 'GenAIImaginePrimitive',
            }));
            lineIndex++;
            continue;
        }
        // Headings are emitted as Markdown text without the heading markers.
        const headingMatch = HEADING.exec(line);
        if (headingMatch) {
            flushParagraph();
            const headingText = headingMatch[2];
            submessages.push({ messageType: 2, messageText: headingText });
            sections.push(createLayout('Single', {
                text: headingText,
                __typename: 'GenAIMarkdownTextUXPrimitive',
            }));
            lineIndex++;
            continue;
        }
        // Horizontal rules split paragraphs and are otherwise discarded.
        if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) {
            flushParagraph();
            lineIndex++;
            continue;
        }
        // Blockquotes are folded into the current paragraph as plain text.
        if (/^>\s+(.+)$/.test(line)) {
            paragraphLines.push(line.replace(/^>\s+/, ''));
            lineIndex++;
            continue;
        }
        paragraphLines.push(line);
        lineIndex++;
    }
    flushParagraph();
    if (sections.length === 0) {
        sections.push(createLayout('Single', {
            text: message,
            __typename: 'GenAIMarkdownTextUXPrimitive',
        }));
    }
    const resolvedBotJid = botJid || '0@bot';
    return {
        messageContextInfo: {
            deviceListMetadata: {
                senderTimestamp: Date.now(),
                recipientTimestamp: Date.now(),
            },
            deviceListMetadataVersion: 2,
            botMetadata: {
                messageDisclaimerText: 'Skelton AI',
            },
        },
        botForwardedMessage: {
            message: {
                richResponseMessage: {
                    messageType: 1,
                    submessages: submessages.length
                        ? submessages
                        : [{ messageType: 2, messageText: message }],
                    unifiedResponse: {
                        data: Buffer.from(JSON.stringify({
                            response_id: randomUUID(),
                            sections,
                        })),
                    },
                    contextInfo: {
                        forwardingScore: 1,
                        isForwarded: true,
                        forwardedAiBotMessageInfo: {
                            botJid: resolvedBotJid,
                        },
                        forwardOrigin: 4,
                    },
                },
            },
        },
    };
}
