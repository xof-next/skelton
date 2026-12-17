import { randomUUID } from 'crypto';
import { proto } from '../../WAProto/index.js';

const HEADING = /^(#{1,4})\s+(.+)$/;
const DIRECTIVE_OPEN = /^:::([a-zA-Z]+)\s*$/;
const DIRECTIVE_CLOSE = /^:::\s*$/;
const CODE_FENCE = /^```(\w*)\s*$/;
const IMAGE_LINE = /^!\[[^\]]*\]\(([^)]+)\)\s*$/;
const TABLE_SEP = /^\s*\|?\s*:?-{2,}[\s|:-]*$/;
const LINK_REGEX = /\[([^\]]+)\]\(([^)]+)\)/g;

const splitRow = row => {
    let normalizedRow = row.trim();

    if (normalizedRow.startsWith('|')) {
        normalizedRow = normalizedRow.slice(1);
    }

    if (normalizedRow.endsWith('|')) {
        normalizedRow = normalizedRow.slice(0, -1);
    }

    return normalizedRow
        .split('|')
        .map(cell => cell.trim());
};

const extractLinks = text => {
    const entities = [];
    let linkIndex = 0;
    let formattedText = '';
    let lastIndex = 0;

    for (const match of text.matchAll(LINK_REGEX)) {
        const linkKey = `link_${linkIndex++}`;

        formattedText +=
            text.slice(lastIndex, match.index) +
            `{{${linkKey}}}${match[2]}{{/${linkKey}}}`;

        lastIndex = match.index + match[0].length;

        entities.push({
            key: linkKey,
            metadata: {
                display_name: match[1],
                url: match[2],
                is_trusted: true,
                __typename: 'GenAIInlineLinkItem'
            }
        });
    }

    formattedText += text.slice(lastIndex);

    return {
        text: formattedText,
        entities
    };
};

const toTableRows = rows => {
    if (rows.length === 0) {
        return [];
    }

    const [headerRow, ...bodyRows] = rows;
    const header = headerRow || [];

    const columnCount = Math.max(
        header.length,
        ...bodyRows.map(row => row.length)
    );

    const padRow = row => [
        ...row,
        ...Array(columnCount - row.length).fill('')
    ];

    return [
        {
            is_header: true,
            cells: padRow(header)
        },
        ...bodyRows.map(row => ({
            is_header: false,
            cells: padRow(row)
        }))
    ];
};

const TYPE_MAP = {
    0: 'DEFAULT',
    1: 'KEYWORD',
    2: 'METHOD',
    3: 'STR',
    4: 'NUMBER',
    5: 'COMMENT',
    6: 'PROPERTY'
};

const JS_KEYWORDS = new Set([
    'break', 'case', 'catch', 'continue', 'debugger', 'delete',
    'do', 'else', 'finally', 'for', 'function', 'if', 'in',
    'instanceof', 'new', 'return', 'switch', 'this', 'throw',
    'try', 'typeof', 'var', 'void', 'while', 'with', 'true',
    'false', 'null', 'undefined', 'class', 'const', 'let',
    'super', 'extends', 'export', 'import', 'from', 'as',
    'default', 'yield', 'static', 'constructor', 'async',
    'await', 'get', 'set'
]);

const KEYWORDS_BY_LANG = {
    javascript: JS_KEYWORDS,
    js: JS_KEYWORDS,
    typescript: JS_KEYWORDS,
    ts: JS_KEYWORDS,

    python: new Set([
        'False', 'None', 'True', 'and', 'as', 'assert', 'async',
        'await', 'break', 'class', 'continue', 'def', 'del',
        'elif', 'else', 'except', 'finally', 'for', 'from',
        'global', 'if', 'import', 'in', 'is', 'lambda',
        'nonlocal', 'not', 'or', 'pass', 'raise', 'return',
        'try', 'while', 'with', 'yield'
    ]),

    go: new Set([
        'break', 'case', 'chan', 'const', 'continue', 'default',
        'defer', 'else', 'fallthrough', 'for', 'func', 'go',
        'goto', 'if', 'import', 'interface', 'map', 'package',
        'range', 'return', 'select', 'struct', 'switch', 'type',
        'var'
    ]),

    java: new Set([
        'abstract', 'assert', 'boolean', 'break', 'byte', 'case',
        'catch', 'char', 'class', 'const', 'continue', 'default',
        'do', 'double', 'else', 'enum', 'extends', 'final',
        'finally', 'float', 'for', 'goto', 'if', 'implements',
        'import', 'instanceof', 'int', 'interface', 'long',
        'native', 'new', 'package', 'private', 'protected',
        'public', 'return', 'short', 'static', 'strictfp',
        'super', 'switch', 'synchronized', 'this', 'throw',
        'throws', 'transient', 'try', 'void', 'volatile',
        'while'
    ]),

    rust: new Set([
        'as', 'break', 'const', 'continue', 'crate', 'else',
        'enum', 'extern', 'false', 'fn', 'for', 'if', 'impl',
        'in', 'let', 'loop', 'match', 'mod', 'move', 'mut',
        'pub', 'ref', 'return', 'self', 'static', 'struct',
        'super', 'trait', 'true', 'type', 'unsafe', 'use',
        'where', 'while', 'async', 'await', 'dyn'
    ])
};

const tokenizeCode = (code, language) => {
    const keywords = KEYWORDS_BY_LANG[language.toLowerCase()] ?? new Set();
    const tokens = [];

    const appendToken = (content, highlightType) => {
        const previousToken = tokens[tokens.length - 1];

        if (previousToken && previousToken.highlightType === highlightType) {
            previousToken.codeContent += content;
        } else {
            tokens.push({
                codeContent: content,
                highlightType
            });
        }
    };

    let index = 0;

    while (index < code.length) {
        const character = code[index];

        if (/\s/.test(character)) {
            const start = index;

            while (index < code.length && /\s/.test(code[index])) {
                index++;
            }

            appendToken(code.slice(start, index), 0);
            continue;
        }

        if (character === '/' && code[index + 1] === '/') {
            const start = index;
            index += 2;

            while (index < code.length && code[index] !== '\n') {
                index++;
            }

            appendToken(code.slice(start, index), 5);
            continue;
        }

        if (
            character === '"' ||
            character === "'" ||
            character === '`'
        ) {
            const start = index;
            const quote = character;
            index++;

            while (index < code.length) {
                if (code[index] === '\\' && index + 1 < code.length) {
                    index += 2;
                } else if (code[index] === quote) {
                    index++;
                    break;
                } else {
                    index++;
                }
            }

            appendToken(code.slice(start, index), 3);
            continue;
        }

        if (/[0-9]/.test(character)) {
            const start = index;

            while (index < code.length && /[0-9.]/.test(code[index])) {
                index++;
            }

            appendToken(code.slice(start, index), 4);
            continue;
        }

        if (/[a-zA-Z_$]/.test(character)) {
            const start = index;

            while (index < code.length && /[a-zA-Z0-9_$]/.test(code[index])) {
                index++;
            }

            const identifier = code.slice(start, index);
            let highlightType = 0;

            if (keywords.has(identifier)) {
                highlightType = 1;
            } else {
                let lookahead = index;

                while (lookahead < code.length && /\s/.test(code[lookahead])) {
                    lookahead++;
                }

                if (code[lookahead] === '(') {
                    highlightType = 2;
                }
            }

            appendToken(identifier, highlightType);
            continue;
        }

        if (character === '.') {
            const start = index;
            index++;

            while (
                index < code.length &&
                /[a-zA-Z0-9_$]/.test(code[index])
            ) {
                index++;
            }

            if (index - start > 1) {
                appendToken(code.slice(start, index), 6);
            } else {
                appendToken('.', 0);
            }

            continue;
        }

        appendToken(character, 0);
        index++;
    }

    return tokens;
};

const newLayout = (layoutType, data) => ({
    view_model: {
        [Array.isArray(data) ? 'primitives' : 'primitive']: data,
        __typename: `GenAI${layoutType}LayoutViewModel`
    }
});

export const buildRichResponseMessage = (text, options) => {
    const lines = text.replace(/\r\n/g, '\n').split('\n');
    const submessages = [];
    const sections = [];

    let lineIndex = 0;
    let textBuffer = [];

    const flushText = () => {
        const bufferedText = textBuffer.join('\n').trim();

        if (!bufferedText) {
            return;
        }

        textBuffer = [];

        const {
            text: formattedText,
            entities
        } = extractLinks(bufferedText);

        submessages.push({
            messageType: 2,
            messageText: formattedText
        });

        sections.push(
            newLayout('Single', {
                text: formattedText,
                ...(entities.length > 0 ? { inline_entities: entities } : {}),
                __typename: 'GenAIMarkdownTextUXPrimitive'
            })
        );
    };

    while (lineIndex < lines.length) {
        const line = lines[lineIndex];
        const directiveMatch = DIRECTIVE_OPEN.exec(line);

        if (directiveMatch) {
            flushText();

            const directiveLines = [];
            lineIndex++;

            while (
                lineIndex < lines.length &&
                !DIRECTIVE_CLOSE.test(lines[lineIndex])
            ) {
                directiveLines.push(lines[lineIndex]);
                lineIndex++;
            }

            lineIndex++;

            const directiveName = directiveMatch[1].toLowerCase();
            const directiveValues = directiveLines
                .map(value => value.replace(/^[-*]\s*/, '').trim())
                .filter(Boolean)
                .flatMap(value => value.split('|').filter(Boolean));

            if (directiveName === 'suggest' && directiveValues.length) {
                submessages.push({
                    messageType: 6,
                    dynamicMetadata: {
                        type: 1
                    }
                });

                sections.push(
                    newLayout('ActionRow', directiveValues.map(prompt => ({
                        prompt_text: prompt,
                        prompt_type: 'SUGGESTED_PROMPT',
                        __typename: 'GenAIFollowUpSuggestionPillPrimitive'
                    })))
                );
            }

            if (directiveName === 'video' && directiveValues.length) {
                const videoUrl = directiveValues[0];

                submessages.push({
                    messageType: 2,
                    messageText: ''
                });

                sections.push(
                    newLayout('Single', {
                        media: {
                            url: videoUrl,
                            mime_type: 'video/mp4'
                        },
                        imagine_type: 'ANIMATE',
                        status: {
                            status: 'READY'
                        },
                        __typename: 'GenAIImaginePrimitive'
                    })
                );
            }

            continue;
        }

        const codeFenceMatch = CODE_FENCE.exec(line);

        if (codeFenceMatch) {
            flushText();

            const codeLines = [];
            lineIndex++;

            while (
                lineIndex < lines.length &&
                !CODE_FENCE.test(lines[lineIndex])
            ) {
                codeLines.push(lines[lineIndex]);
                lineIndex++;
            }

            lineIndex++;

            const language = codeFenceMatch[1] || 'plaintext';
            const code = codeLines.join('\n');
            const codeTokens = tokenizeCode(code, language);

            submessages.push({
                messageType: 5,
                codeMetadata: {
                    codeLanguage: language,
                    codeBlocks: codeTokens
                }
            });

            sections.push(
                newLayout('Single', {
                    language,
                    code_blocks: codeTokens.map(token => ({
                        content: token.codeContent,
                        type: TYPE_MAP[token.highlightType]
                    })),
                    __typename: 'GenAICodeUXPrimitive'
                })
            );

            continue;
        }

        const nextLine = lines[lineIndex + 1];

        if (
            line.includes('|') &&
            nextLine?.includes('|') &&
            TABLE_SEP.test(nextLine)
        ) {
            flushText();

            const tableRows = [splitRow(line)];
            lineIndex += 2;

            while (
                lineIndex < lines.length &&
                lines[lineIndex].includes('|') &&
                lines[lineIndex].trim().length > 0
            ) {
                tableRows.push(splitRow(lines[lineIndex]));
                lineIndex++;
            }

            const formattedRows = toTableRows(tableRows);

            submessages.push({
                messageType: 4,
                tableMetadata: {
                    title: '',
                    rows: formattedRows.map(row => ({
                        items: row.cells,
                        ...(row.is_header ? { isHeading: true } : {})
                    }))
                }
            });

            sections.push(
                newLayout('Single', {
                    rows: formattedRows,
                    __typename: 'GenATableUXPrimitive'
                })
            );

            continue;
        }

        const imageMatch = IMAGE_LINE.exec(line);

        if (imageMatch) {
            flushText();

            const imageUrl = imageMatch[1];

            submessages.push({
                messageType: 1,
                gridImageMetadata: {
                    gridImageUrl: {
                        imagePreviewUrl: imageUrl
                    },
                    imageUrls: [{
                        imagePreviewUrl: imageUrl,
                        imageHighResUrl: imageUrl,
                        sourceUrl: imageUrl
                    }]
                }
            });

            sections.push(
                newLayout('Single', {
                    media: {
                        url: imageUrl,
                        mime_type: 'image/png'
                    },
                    imagine_type: 'IMAGE',
                    status: {
                        status: 'READY'
                    },
                    __typename: 'GenAIImaginePrimitive'
                })
            );

            lineIndex++;
            continue;
        }

        const headingMatch = HEADING.exec(line);

        if (headingMatch) {
            flushText();

            const headingText = headingMatch[2];

            submessages.push({
                messageType: 2,
                messageText: headingText
            });

            sections.push(
                newLayout('Single', {
                    text: headingText,
                    __typename: 'GenAIMarkdownTextUXPrimitive'
                })
            );

            lineIndex++;
            continue;
        }

        if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) {
            flushText();
            lineIndex++;
            continue;
        }

        if (/^>\s+(.+)$/.test(line)) {
            textBuffer.push(line.replace(/^>\s+/, ''));
            lineIndex++;
            continue;
        }

        textBuffer.push(line);
        lineIndex++;
    }

    flushText();

    if (options?.footer) {
        sections.push(
            newLayout('Single', {
                text: options.footer,
                __typename: 'GenAIMetadataTextPrimitive'
            })
        );
    }

    if (sections.length === 0) {
        sections.push(
            newLayout('Single', {
                text,
                __typename: 'GenAIMarkdownTextUXPrimitive'
            })
        );
    }

    return {
        messageContextInfo: {
            deviceListMetadata: {},
            deviceListMetadataVersion: 2,
            botMetadata: {
                messageDisclaimerText: options?.title || 'Skelton AI'
            }
        },
        botForwardedMessage: {
            message: {
                richResponseMessage: {
                    messageType: 1,
                    submessages: submessages.length
                        ? submessages
                        : [{
                            messageType: 2,
                            messageText: text
                        }],
                    unifiedResponse: {
                        data: Buffer.from(
                            JSON.stringify({
                                response_id: randomUUID(),
                                sections
                            })
                        ).toString('base64')
                    },
                    contextInfo: {
                        forwardingScore: 1,
                        isForwarded: true,
                        forwardedAiBotMessageInfo: {
                            botJid: '0@bot'
                        },
                        forwardOrigin: 4
                    }
                }
            }
        }
    };
};
