document.addEventListener('DOMContentLoaded', () => {
    // Lucide Icons initialization with safety check
    function initLucide() {
        if (typeof lucide !== 'undefined') {
            try {
                lucide.createIcons();
            } catch (e) {
                console.error("Lucide failed to initialize", e);
            }
        }
    }
    initLucide();

    // ==========================================
    // DOM Elements
    // ==========================================
    // Document Config & Category / Mode
    const docCategorySelect = document.getElementById('doc-category-select');
    const docModeSelect = document.getElementById('doc-mode-select');
    const upReceiverManualGroup = document.getElementById('up-receiver-manual-group');
    const upReceiverManual = document.getElementById('up-receiver-manual');
    const paUsageModeGroup = document.getElementById('pa-usage-mode-group');
    const paUsageMode = document.getElementById('pa-usage-mode');
    const editorFontSizeSelect = document.getElementById('editor-font-size-select');
    const previewModeSelect = document.getElementById('preview-mode-select');
    const toggleLivePreview = document.getElementById('toggle-live-preview');
    const btnRefreshPreview = document.getElementById('btn-refresh-preview');
    const toggleGrid = document.getElementById('toggle-grid');
    const zoomSlider = document.getElementById('zoom-slider');
    const zoomValue = document.getElementById('zoom-value');
    const previewToolbarTitle = document.getElementById('preview-toolbar-title');

    // Panels
    const panelFormalDoc = document.getElementById('panel-formal-doc');
    const panelContactLetter = document.getElementById('panel-contact-letter');
    const cardMeta = document.getElementById('card-meta');
    const cardSend = document.getElementById('card-send');
    const cardReply = document.getElementById('card-reply');
    const docForm = document.getElementById('doc-form');

    // Preview Container & Templates
    const container = document.getElementById('a4-sheet-container');
    const tmplFormalDoc = document.getElementById('tmpl-formal-doc-page');
    const tmplContactLetter = document.getElementById('tmpl-contact-letter-page');

    // Header Toolbar Buttons
    const btnDemo = document.getElementById('btn-demo');
    const btnNew = document.getElementById('btn-new');
    const btnExport = document.getElementById('btn-export');
    const btnImportTrigger = document.getElementById('btn-import-trigger');
    const fileImport = document.getElementById('file-import');
    const btnPrint = document.getElementById('btn-print');
    const btnExpandAll = document.getElementById('btn-expand-all');
    const btnCollapseAux = document.getElementById('btn-collapse-aux');

    // State
    let isLivePreview = true;
    let previewDebounceTimer = null;
    let hasWarnedMoe = false;

    // ==========================================
    // String & Text Formatting Utilities
    // ==========================================
    function escapeHTML(str) {
        if (!str) return '';
        return str
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // Tokenize text into atomic units: currency, dates, numbers, English words, punctuation, and CJK characters
    function tokenizeText(text) {
        if (!text) return [];
        const tokenRegex = /(?:新[臺台]幣|NT\$|\$)?[\d,]+(?:\.\d+)?元(?:整)?|(?:民國)?\d+年(?:度)?|\d{1,2}月|\d{1,2}日|\d+(?:[,\.]\d+)+|[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*|\s+|./gu;
        return text.match(tokenRegex) || [];
    }

    // Protect dates, numbers, currency amounts, and English words from being truncated across lines
    function protectNoBreak(text) {
        if (!text) return '';
        const tokens = tokenizeText(text);
        return tokens.map(t => {
            const isAtomic = t.length > 1 && !/^\s+$/.test(t);
            const escaped = escapeHTML(t);
            return isAtomic ? `<span class="no-break">${escaped}</span>` : escaped;
        }).join('');
    }

    // Convert newlines to breaks and escape HTML, protecting dates, numbers, and words
    function formatHTML(text) {
        if (!text) return '';
        const lines = text.split('\n');
        return lines.map(line => protectNoBreak(line)).join('<br>');
    }

    // Calculate dynamic marker width and responsive level styling classes for outline items
    function getMarkerInfo(level, marker) {
        let emWidth = 0;
        for (const c of marker) {
            emWidth += c.charCodeAt(0) < 128 ? 0.5 : 1.0;
        }
        
        let markerWidthClass = 'expl-marker-w2';
        let levelClass = `expl-level-${level}`;
        let bodyClass = `expl-paragraph expl-level-${level}-body`;
        
        if (level === 1) {
            if (emWidth > 2.0) {
                markerWidthClass = 'expl-marker-w3';
                levelClass = 'expl-level-1-w3';
                bodyClass = 'expl-paragraph expl-level-1-w3-body';
            } else {
                markerWidthClass = 'expl-marker-w2';
                levelClass = 'expl-level-1';
                bodyClass = 'expl-paragraph expl-level-1-body';
            }
        } else if (level === 2) {
            if (emWidth >= 3.5) {
                markerWidthClass = 'expl-marker-w4';
                levelClass = 'expl-level-2-w4';
                bodyClass = 'expl-paragraph expl-level-2-w4-body';
            } else if (emWidth > 2.0) {
                markerWidthClass = 'expl-marker-w3';
                levelClass = 'expl-level-2-w3';
                bodyClass = 'expl-paragraph expl-level-2-w3-body';
            } else {
                markerWidthClass = 'expl-marker-w2';
                levelClass = 'expl-level-2';
                bodyClass = 'expl-paragraph expl-level-2-body';
            }
        } else if (level === 3) {
            if (emWidth > 2.0) {
                markerWidthClass = 'expl-marker-w3';
                levelClass = 'expl-level-3-w3';
                bodyClass = 'expl-paragraph expl-level-3-w3-body';
            } else if (emWidth > 1.5) {
                markerWidthClass = 'expl-marker-w2';
                levelClass = 'expl-level-3-w2';
                bodyClass = 'expl-paragraph expl-level-3-w2-body';
            } else {
                markerWidthClass = 'expl-marker-w15';
                levelClass = 'expl-level-3';
                bodyClass = 'expl-paragraph expl-level-3-body';
            }
        } else if (level === 4) {
            if (emWidth > 2.0) {
                markerWidthClass = 'expl-marker-w3';
                levelClass = 'expl-level-4-w3';
                bodyClass = 'expl-paragraph expl-level-4-w3-body';
            } else if (emWidth > 1.5) {
                markerWidthClass = 'expl-marker-w2';
                levelClass = 'expl-level-4-w2';
                bodyClass = 'expl-paragraph expl-level-4-w2-body';
            } else {
                markerWidthClass = 'expl-marker-w15';
                levelClass = 'expl-level-4';
                bodyClass = 'expl-paragraph expl-level-4-body';
            }
        } else if (level === 5) {
            if (emWidth > 2.0) {
                markerWidthClass = 'expl-marker-w3';
                levelClass = 'expl-level-5-w3';
                bodyClass = 'expl-paragraph expl-level-5-w3-body';
            } else {
                markerWidthClass = 'expl-marker-w2';
                levelClass = 'expl-level-5';
                bodyClass = 'expl-paragraph expl-level-5-body';
            }
        } else if (level === 6) {
            if (emWidth > 2.0) {
                markerWidthClass = 'expl-marker-w3';
                levelClass = 'expl-level-6-w3';
                bodyClass = 'expl-paragraph expl-level-6-w3-body';
            } else {
                markerWidthClass = 'expl-marker-w2';
                levelClass = 'expl-level-6';
                bodyClass = 'expl-paragraph expl-level-6-body';
            }
        }
        
        return { markerWidthClass, levelClass, bodyClass };
    }

    // Check if explanation has outline points
    function checkHasPoints(text) {
        if (!text) return false;
        const lines = text.split('\n');
        for (const line of lines) {
            const trimmed = line.trim();
            if (/^[一二三四五六七八九十百]+[、]/.test(trimmed) ||
                /^[(（][一二三四五六七八九十百]+[)）]/.test(trimmed) ||
                /^\d+[、]/.test(trimmed) ||
                /^[(（]\d+[)）]/.test(trimmed) ||
                /^[甲乙丙丁戊己庚辛壬癸]+[、]/.test(trimmed) ||
                /^[(（][甲乙丙丁戊己庚辛壬癸]+[)）]/.test(trimmed)) {
                return true;
            }
        }
        return false;
    }

    // Convert explanation text to HTML, supporting hanging indent blocks for numbered points (Level 1-6)
    function formatExplanationHTML(text, hasPoints) {
        if (!text) return '';
        
        const lines = text.split('\n');
        let currentLevel = 0;
        let currentBodyClass = '';
        
        return lines.map(line => {
            const trimmed = line.trim();
            if (/^(\[分頁\]|【分頁】|\[pagebreak\])$/i.test(trimmed)) {
                return '<div class="expl-pagebreak-marker" style="display: none;"></div>';
            }
            if (hasPoints) {
                let detectedLevel = 0;
                let marker = '';
                let content = line;
                
                // Level 1: 一、
                if (/^[一二三四五六七八九十百]+[、]/.test(trimmed)) {
                    detectedLevel = 1;
                    const match = line.match(/^(\s*)([一二三四五六七八九十百]+[、])(.*)/);
                    if (match) {
                        marker = match[2];
                        content = match[3];
                    }
                }
                // Level 2: (一)
                else if (/^[(（][一二三四五六七八九十百]+[)）]/.test(trimmed)) {
                    detectedLevel = 2;
                    const match = line.match(/^(\s*)([(（][一二三四五六七八九十百]+[)）])(.*)/);
                    if (match) {
                        marker = match[2];
                        content = match[3];
                    }
                }
                // Level 3: 1、
                else if (/^\d+[、]/.test(trimmed)) {
                    detectedLevel = 3;
                    const match = line.match(/^(\s*)(\d+[、])(.*)/);
                    if (match) {
                        marker = match[2];
                        content = match[3];
                    }
                }
                // Level 4: (1)
                else if (/^[(（]\d+[)）]/.test(trimmed)) {
                    detectedLevel = 4;
                    const match = line.match(/^(\s*)([(（]\d+[)）])(.*)/);
                    if (match) {
                        marker = match[2];
                        content = match[3];
                    }
                }
                // Level 5: 甲、
                else if (/^[甲乙丙丁戊己庚辛壬癸]+[、]/.test(trimmed)) {
                    detectedLevel = 5;
                    const match = line.match(/^(\s*)([甲乙丙丁戊己庚辛壬癸]+[、])(.*)/);
                    if (match) {
                        marker = match[2];
                        content = match[3];
                    }
                }
                // Level 6: (甲)
                else if (/^[(（][甲乙丙丁戊己庚辛壬癸]+[)）]/.test(trimmed)) {
                    detectedLevel = 6;
                    const match = line.match(/^(\s*)([(（][甲乙丙丁戊己庚辛壬癸]+[)）])(.*)/);
                    if (match) {
                        marker = match[2];
                        content = match[3];
                    }
                }
                
                if (detectedLevel > 0) {
                    currentLevel = detectedLevel;
                    const markerInfo = getMarkerInfo(detectedLevel, marker);
                    currentBodyClass = markerInfo.bodyClass;
                    const escapedMarker = escapeHTML(marker);
                    const protectedContent = protectNoBreak(content);
                    return `<div class="expl-paragraph ${markerInfo.levelClass}"><span class="${markerInfo.markerWidthClass}">${escapedMarker}</span>${protectedContent}</div>`;
                } else {
                    if (currentLevel > 0 && currentBodyClass) {
                        return `<div class="${currentBodyClass}">${protectNoBreak(line)}</div>`;
                    } else {
                        return `<div class="expl-paragraph">${protectNoBreak(line)}</div>`;
                    }
                }
            } else {
                return `<div class="expl-paragraph">${protectNoBreak(line)}</div>`;
            }
        }).join('');
    }

    // Auto-fit dynamic proportional font scaling for main content box (主旨 + 說明) within fixed 84mm height
    function autoFitContentBox(boxEl) {
        if (!boxEl) return;
        
        boxEl.style.fontSize = '';
        boxEl.style.lineHeight = '';
        
        const clientH = boxEl.clientHeight;
        if (clientH <= 0) return;
        
        const fontSizes = [12, 11.5, 11, 10.5, 10, 9.5, 9, 8.5, 8, 7.5, 7];
        
        for (let i = 0; i < fontSizes.length; i++) {
            const sz = fontSizes[i];
            boxEl.style.fontSize = `${sz}pt`;
            const lh = sz <= 8.5 ? 1.25 : (sz <= 10 ? 1.3 : 1.35);
            boxEl.style.lineHeight = `${lh}`;
            
            if (boxEl.scrollHeight <= clientH + 1) {
                break;
            }
        }
    }

    // Auto-detect orphan characters on the last line of paragraphs and adjust letter spacing
    // Rule: Every paragraph (subject or explanation) multi-line ending must have at least 2 Chinese characters + punctuation (e.g. 「辦理。」「如下：」)
    function adjustElementOrphans(el) {
        if (!el) return;
        el.style.letterSpacing = ''; // Reset to clean state
        const text = el.textContent || '';
        if (text.length < 5) return;

        const originalHTML = el.innerHTML;
        const markerSpan = el.querySelector('[class^="expl-marker-"]');
        let textToSplit = '';
        let markerHTML = '';
        if (markerSpan) {
            markerHTML = markerSpan.outerHTML;
            textToSplit = text.substring(markerSpan.textContent.length);
        } else {
            textToSplit = text;
        }

        const tokens = tokenizeText(textToSplit);
        if (tokens.length <= 1) return;

        el.innerHTML = markerHTML + tokens.map(t => {
            const isAtomic = t.length > 1 && !/^\s+$/.test(t);
            const escaped = escapeHTML(t);
            return isAtomic ? `<span class="no-break">${escaped}</span>` : `<span>${escaped}</span>`;
        }).join('');

        const spans = el.querySelectorAll(':scope > span:not([class^="expl-marker-"])');
        if (spans.length === 0) {
            el.innerHTML = originalHTML;
            return;
        }

        const origEndsWithPunct = /[。，、；：？！…」』）\)]\s*$/.test(text);

        function getLastLineInfo() {
            if (spans.length === 0) return { lineCount: 0, charCount: 0, cjkCount: 0, hasPunct: false, lastLineText: '', isOrphan: false };
            const lastSpan = spans[spans.length - 1];
            const lastTop = lastSpan.getBoundingClientRect().top;
            const firstTop = spans[0].getBoundingClientRect().top;

            // If first token and last token have roughly same top (within 5px), it's only 1 line!
            if (Math.abs(lastTop - firstTop) <= 5) {
                return { lineCount: 1, charCount: textToSplit.length, cjkCount: 0, hasPunct: false, lastLineText: textToSplit, isOrphan: false };
            }

            // Multi-line: walk backwards from the end to collect tokens and count lines
            const lastLineTokens = [];
            let lineCount = 1;
            let currentLineTop = lastTop;
            for (let i = spans.length - 1; i >= 0; i--) {
                const top = spans[i].getBoundingClientRect().top;
                if (Math.abs(top - lastTop) <= 5) {
                    lastLineTokens.unshift(spans[i].textContent);
                }
                if (Math.abs(top - currentLineTop) > 5) {
                    lineCount++;
                    currentLineTop = top;
                }
            }

            const lastLineText = lastLineTokens.join('');
            const cleanText = lastLineText.replace(/\s+/g, '');
            const cjkMatches = cleanText.match(/[\u4e00-\u9fa5\u3400-\u4dbf]/g);
            const cjkCount = cjkMatches ? cjkMatches.length : 0;
            const hasPunct = /[。，、；：？！…」』）\)]/.test(cleanText);

            let isOrphan = false;
            if (lineCount > 1) {
                // Check if last line meets requirement:
                // "每個段落(不論主旨或說明)的最後一行至少要有2個中文字加標點符號，例如「辦理。」「如下：」"
                if (cjkCount >= 4 || cleanText.length >= 8) {
                    isOrphan = false; // Long line, safe
                } else if (origEndsWithPunct) {
                    if (cjkCount >= 2 && hasPunct) {
                        isOrphan = false; // Meets requirement: 2+ CJK chars + punct
                    } else if (cjkCount >= 3) {
                        isOrphan = false;
                    } else {
                        isOrphan = true; // Orphan! (e.g. 「理。」, 「。」, 「理」, 「辦理」 without punct)
                    }
                } else {
                    if (cjkCount >= 2 && cleanText.length >= 3) {
                        isOrphan = false;
                    } else {
                        isOrphan = true;
                    }
                }
            }

            return {
                lineCount: lineCount,
                charCount: cleanText.length,
                cjkCount: cjkCount,
                hasPunct: hasPunct,
                lastLineText: lastLineText,
                isOrphan: isOrphan
            };
        }

        const initialInfo = getLastLineInfo();
        const initialLines = initialInfo.lineCount;

        // Trigger only when multi-line and the last line is an orphan (< 2 CJK characters + punctuation)
        if (initialLines > 1 && initialInfo.isOrphan) {
            let resolved = false;

            // Strategy 1: Tighten letter-spacing slightly (-0.1px to -1.2px) to pull orphan back into the previous line
            const tightenSteps = [-0.1, -0.2, -0.3, -0.4, -0.5, -0.6, -0.7, -0.8, -0.9, -1.0, -1.1, -1.2];
            for (const sp of tightenSteps) {
                el.style.letterSpacing = `${sp}px`;
                const info = getLastLineInfo();
                if (info.lineCount < initialLines) {
                    resolved = true;
                    break;
                }
            }

            // Strategy 2: If tightening couldn't pull it up, gently expand (+0.1px to +1.4px)
            // to push preceding characters down so the last line has at least 2 Chinese characters + punctuation
            if (!resolved) {
                const expandSteps = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.1, 1.2, 1.3, 1.4];
                for (const sp of expandSteps) {
                    el.style.letterSpacing = `${sp}px`;
                    const info = getLastLineInfo();
                    if (info.lineCount === initialLines && !info.isOrphan) {
                        resolved = true;
                        break;
                    }
                }
            }

            if (!resolved) {
                el.style.letterSpacing = '';
            }
        }

        el.innerHTML = originalHTML;
    }

    // Prepopulate date automatically with current ROC date
    function initDate() {
        const today = new Date();
        const rocYear = today.getFullYear() - 1911;
        const month = today.getMonth() + 1;
        const day = today.getDate();

        // Formal doc dates
        const upYear = document.getElementById('up-date-year');
        const upMonth = document.getElementById('up-date-month');
        const upDay = document.getElementById('up-date-day');
        if (upYear && !upYear.value) upYear.value = rocYear;
        if (upMonth && !upMonth.value) upMonth.value = month;
        if (upDay && !upDay.value) upDay.value = day;

        const paddedMonth = String(month).padStart(2, '0');
        const defaultId = `${rocYear}${paddedMonth}00000`;
        const upIdInput = document.getElementById('up-id-num');
        if (upIdInput && !upIdInput.value) {
            upIdInput.value = defaultId;
        }
    }

    // ==========================================
    // Category & Mode Management
    // ==========================================
    function updateModeOptions(category) {
        const currentMode = docModeSelect.value;
        if (category === 'contact_letter') {
            docModeSelect.innerHTML = `
                <option value="A">1. 內部陳核（內部提稿，標題顯示「業務接洽便函(稿)」）</option>
                <option value="B">2. 正式發文（正式發對外函，標題顯示「業務接洽便函」）</option>
            `;
            // Keep A or B
            docModeSelect.value = (currentMode === 'B') ? 'B' : 'A';
        } else {
            docModeSelect.innerHTML = `
                <option value="A">1. 內部陳核 (連動「如正副本」+ 標題「(稿)」)</option>
                <option value="B">2. 正式發文 (依正副本對象分頁列印)</option>
                <option value="C">3. 手動輸入</option>
            `;
            if (currentMode === 'B') docModeSelect.value = 'B';
            else if (currentMode === 'C') docModeSelect.value = 'C';
            else docModeSelect.value = 'A';
        }
    }

    function checkMoeWarning() {
        const category = docCategorySelect ? docCategorySelect.value : '';
        const tempOriginalVal = document.getElementById('up-original') ? document.getElementById('up-original').value : '';
        const parseRecipients = (text) => {
            if (!text) return [];
            return text.split(/[、,，\n]+/).map(s => s.trim()).filter(s => s.length > 0);
        };
        const originals = parseRecipients(tempOriginalVal);
        const hasMoe = originals.some(org => org === '教育部' || org.includes('教育部'));

        if (category === 'parallel_downward' && hasMoe) {
            if (!hasWarnedMoe) {
                hasWarnedMoe = true;
                alert('發函教育部應使用上行文');
            }
        } else {
            hasWarnedMoe = false;
        }
    }

    function updateReplyDateControls() {
        // 1. 發文區
        const sendStatusEl = document.getElementById('pa-send-reply-status');
        const sendReplyStatus = sendStatusEl ? sendStatusEl.value : '待覆';
        const sendYear = document.getElementById('pa-send-reply-year');
        const sendMonth = document.getElementById('pa-send-reply-month');
        const sendDay = document.getElementById('pa-send-reply-day');
        const sendGroup = document.getElementById('pa-send-reply-date-group');
        const sendLabel = document.getElementById('pa-send-reply-date-label');

        if (sendReplyStatus === '免覆') {
            if (sendYear) { sendYear.disabled = true; sendYear.value = ''; }
            if (sendMonth) { sendMonth.disabled = true; sendMonth.value = ''; }
            if (sendDay) { sendDay.disabled = true; sendDay.value = ''; }
            if (sendGroup) sendGroup.classList.add('disabled-control');
            if (sendLabel) sendLabel.innerHTML = '待覆日期 <small style="color: var(--text-muted); font-weight: normal; font-size: 0.8rem;">(免覆無須填寫)</small>';
        } else {
            if (sendYear) sendYear.disabled = false;
            if (sendMonth) sendMonth.disabled = false;
            if (sendDay) sendDay.disabled = false;
            if (sendGroup) sendGroup.classList.remove('disabled-control');
            if (sendLabel) sendLabel.innerHTML = '待覆日期 <span style="color: var(--red-official);">*</span>';
        }

        // 2. 回文區
        const replyStatusEl = document.getElementById('pa-reply-close-status');
        const replyCloseStatus = replyStatusEl ? replyStatusEl.value : '銷案';
        const replyYear = document.getElementById('pa-reply-year');
        const replyMonth = document.getElementById('pa-reply-month');
        const replyDay = document.getElementById('pa-reply-day');
        const replyGroup = document.getElementById('pa-reply-date-group');
        const replyLabel = document.getElementById('pa-reply-date-label');

        if (replyCloseStatus === '銷案') {
            if (replyYear) { replyYear.disabled = true; replyYear.value = ''; }
            if (replyMonth) { replyMonth.disabled = true; replyMonth.value = ''; }
            if (replyDay) { replyDay.disabled = true; replyDay.value = ''; }
            if (replyGroup) replyGroup.classList.add('disabled-control');
            if (replyLabel) replyLabel.innerHTML = '待覆日期 <small style="color: var(--text-muted); font-weight: normal; font-size: 0.8rem;">(銷案無須填寫)</small>';
        } else {
            if (replyYear) replyYear.disabled = false;
            if (replyMonth) replyMonth.disabled = false;
            if (replyDay) replyDay.disabled = false;
            if (replyGroup) replyGroup.classList.remove('disabled-control');
            if (replyLabel) replyLabel.innerHTML = '待覆日期 <span style="color: var(--red-official);">*</span>';
        }
    }

    // ==========================================
    // 挪抬 (空格) 與標號空格提示檢測機制 (第五次改善 + 公測反映第1次改善)
    // ==========================================
    const NUOTAI_ALERT_MSG = '公文之期望、目的及稱謂用語，均無須挪抬(空格)書寫。';
    const SPACING_ALERT_MSG = '請檢查有無多餘空格。';
    const NUOTAI_TERMS = [
        '請', '希', '查照', '鑒核', '鑑核', '備查',
        '辦理見復', '辦理見復',
        '貴', '鈞', '大'
    ];
    const NUOTAI_TERMS_PATTERN = '(?:' + NUOTAI_TERMS.join('|') + ')';
    const NUOTAI_SPACE_PATTERN = '[ \\t\\u3000\\u00a0]';
    const rxNuoTaiBefore = new RegExp(NUOTAI_SPACE_PATTERN + '+' + NUOTAI_TERMS_PATTERN);
    const rxNuoTaiAfter = new RegExp(NUOTAI_TERMS_PATTERN + NUOTAI_SPACE_PATTERN + '+');

    function hasNuoTaiSpacing(text) {
        if (!text) return false;
        return rxNuoTaiBefore.test(text) || rxNuoTaiAfter.test(text);
    }

    // 自動標號與說明本文間空格檢測 (三種公文說明欄位，如「一、 」「(一) 」「1、 」「(1) 」「甲、 」)
    const rxMarkerSpacing = /^[ \t\u3000\u00a0]*(?:[一二三四五六七八九十百]+[、]|[(（][一二三四五六七八九十百]+[)）]|\d+[、.]|[(（]\d+[)）]|[甲乙丙丁戊己庚辛壬癸]+[、]|[(（][甲乙丙丁戊己庚辛壬癸]+[)）])[ \t\u3000\u00a0]+/;

    function hasMarkerSpacing(text) {
        if (!text) return false;
        const lines = text.split(/\r?\n/);
        return lines.some(line => rxMarkerSpacing.test(line));
    }

    const explanationFieldIds = [
        'up-explanation',
        'pa-send-explanation',
        'pa-reply-explanation'
    ];

    const nuoTaiFieldIds = [
        'up-subject',
        'up-explanation',
        'pa-send-subject',
        'pa-send-explanation',
        'pa-reply-subject',
        'pa-reply-explanation'
    ];

    function getFieldSpacingErrors(fieldId, text) {
        if (!text) return { hasNuoTai: false, hasMarkerSpace: false, hasError: false, alertMsg: '', hintMsg: '' };
        const hasNuoTai = hasNuoTaiSpacing(text);
        const isExplanation = explanationFieldIds.includes(fieldId);
        const hasMarkerSpace = isExplanation ? hasMarkerSpacing(text) : false;

        let alertMsg = '';
        let hintMsg = '';

        if (hasNuoTai && hasMarkerSpace) {
            alertMsg = `${NUOTAI_ALERT_MSG}\n${SPACING_ALERT_MSG}`;
            hintMsg = `⚠️ 提示：${NUOTAI_ALERT_MSG}；${SPACING_ALERT_MSG}`;
        } else if (hasNuoTai) {
            alertMsg = NUOTAI_ALERT_MSG;
            hintMsg = `⚠️ 提示：${NUOTAI_ALERT_MSG}`;
        } else if (hasMarkerSpace) {
            alertMsg = SPACING_ALERT_MSG;
            hintMsg = `⚠️ 提示：${SPACING_ALERT_MSG}`;
        }

        return {
            hasNuoTai,
            hasMarkerSpace,
            hasError: hasNuoTai || hasMarkerSpace,
            alertMsg,
            hintMsg
        };
    }

    const warnedNuoTaiValues = {};
    let lastAlertTime = 0;

    function checkFieldNuoTai(fieldId, triggerAlert = false) {
        const el = document.getElementById(fieldId);
        if (!el) return;
        const val = el.value || '';
        const hintEl = document.getElementById('hint-' + fieldId);
        const err = getFieldSpacingErrors(fieldId, val);

        if (hintEl) {
            if (err.hasError) {
                hintEl.textContent = err.hintMsg;
                hintEl.classList.add('show');
            } else {
                hintEl.classList.remove('show');
            }
        }

        if (err.hasError) {
            const now = Date.now();
            if (triggerAlert && warnedNuoTaiValues[fieldId] !== val && (now - lastAlertTime > 500)) {
                warnedNuoTaiValues[fieldId] = val;
                lastAlertTime = now;
                alert(err.alertMsg);
            }
        } else {
            delete warnedNuoTaiValues[fieldId];
        }
    }

    function checkAllNuoTaiFields(triggerAlert = false) {
        nuoTaiFieldIds.forEach(id => checkFieldNuoTai(id, triggerAlert));
    }

    function checkNuoTaiBeforePrint() {
        const cat = docCategorySelect ? docCategorySelect.value : '';
        let activeFields = [];
        if (cat === 'upward' || cat === 'parallel_downward') {
            activeFields = ['up-subject', 'up-explanation'];
        } else if (cat === 'contact_letter') {
            const usage = paUsageMode ? paUsageMode.value : 'both';
            if (usage === 'send') {
                activeFields = ['pa-send-subject', 'pa-send-explanation'];
            } else if (usage === 'reply') {
                activeFields = ['pa-reply-subject', 'pa-reply-explanation'];
            } else {
                activeFields = ['pa-send-subject', 'pa-send-explanation', 'pa-reply-subject', 'pa-reply-explanation'];
            }
        }
        for (const id of activeFields) {
            const el = document.getElementById(id);
            if (!el) continue;
            const err = getFieldSpacingErrors(id, el.value || '');
            if (err.hasError) {
                if (warnedNuoTaiValues[id] !== el.value) {
                    warnedNuoTaiValues[id] = el.value;
                    alert(err.alertMsg);
                    break;
                }
            }
        }
    }

    function setupNuoTaiWarning() {
        nuoTaiFieldIds.forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('input', () => {
                checkFieldNuoTai(id, false);
            });
            el.addEventListener('blur', () => {
                checkFieldNuoTai(id, true);
            });
            el.addEventListener('change', () => {
                checkFieldNuoTai(id, true);
            });
        });
    }

    function handleCategoryChange(shouldSyncNow = true) {
        if (previewDebounceTimer) clearTimeout(previewDebounceTimer);
        const category = docCategorySelect.value;
        updateModeOptions(category);

        if (category === 'contact_letter') {
            // Show Contact Letter panel, hide Formal Doc panel
            panelFormalDoc.classList.add('hidden');
            panelContactLetter.classList.remove('hidden');
            paUsageModeGroup.classList.remove('hidden');
            upReceiverManualGroup.classList.add('hidden');

            document.body.classList.remove('category-formal-doc');
            document.body.classList.add('category-contact-letter');
            previewToolbarTitle.innerHTML = '<i data-lucide="eye"></i> A4 高擬真公文排版預覽 - 業務接洽便函';
            updateReplyDateControls();
            syncUsageUI();
        } else {
            // Show Formal Doc panel, hide Contact Letter panel
            panelFormalDoc.classList.remove('hidden');
            panelContactLetter.classList.add('hidden');
            paUsageModeGroup.classList.add('hidden');

            document.body.classList.remove('category-contact-letter');
            document.body.classList.add('category-formal-doc');
            const catName = (category === 'upward') ? '上行文 (函)' : '平行/下行文 (函)';
            previewToolbarTitle.innerHTML = `<i data-lucide="eye"></i> A4 高擬真公文排版預覽 - ${catName}`;

            handleModeChange(false);
            checkMoeWarning();
        }

        checkAllNuoTaiFields(false);
        initLucide();
        applyEditorFontSize(editorFontSizeSelect ? editorFontSizeSelect.value : 16);
        if (shouldSyncNow) syncPreview();
    }

    function handleModeChange(shouldSyncNow = true) {
        const category = docCategorySelect.value;
        const mode = docModeSelect.value;

        if (category !== 'contact_letter') {
            if (mode === 'C') {
                upReceiverManualGroup.classList.remove('hidden');
            } else {
                upReceiverManualGroup.classList.add('hidden');
            }
        } else {
            upReceiverManualGroup.classList.add('hidden');
        }

        if (shouldSyncNow) syncPreview();
    }

    function syncUsageUI() {
        const usage = paUsageMode ? paUsageMode.value : 'both';
        const previewSendBlock = document.getElementById('preview-send-block');
        const previewReplyBlock = document.getElementById('preview-reply-block');

        // Always keep preview blocks crisp with standard solid borders
        if (previewSendBlock) previewSendBlock.classList.remove('section-muted');
        if (previewReplyBlock) previewReplyBlock.classList.remove('section-muted');

        if (usage === 'send') {
            if (cardSend) {
                cardSend.classList.remove('section-muted', 'hidden');
                cardSend.style.display = 'block';
            }
            if (cardReply) {
                cardReply.classList.remove('section-muted');
                cardReply.classList.add('hidden');
                cardReply.style.display = 'none';
            }
        } else if (usage === 'reply') {
            if (cardSend) {
                cardSend.classList.remove('section-muted');
                cardSend.classList.add('hidden');
                cardSend.style.display = 'none';
            }
            if (cardReply) {
                cardReply.classList.remove('section-muted', 'hidden');
                cardReply.style.display = 'block';
            }
        } else {
            if (cardSend) {
                cardSend.classList.remove('section-muted', 'hidden');
                cardSend.style.display = 'block';
            }
            if (cardReply) {
                cardReply.classList.remove('section-muted', 'hidden');
                cardReply.style.display = 'block';
            }
        }
    }

    // ==========================================
    // Responsive Screen Split & Dynamic Preview Scaling
    // ==========================================
    let userHasManuallyZoomed = false;
    let userCustomEditorRatio = null;

    function applyResponsiveSplit() {
        const editorPanel = document.querySelector('.editor-panel');
        if (!editorPanel) return;

        if (userCustomEditorRatio !== null) {
            editorPanel.style.width = `${userCustomEditorRatio}%`;
        } else {
            const winW = window.innerWidth;
            let autoRatio;
            if (winW >= 1600) {
                autoRatio = 42; // Wide screens: 42% editor, 58% preview
            } else if (winW >= 1280) {
                autoRatio = 45; // Medium screens: 45% editor, 55% preview
            } else if (winW >= 1024) {
                autoRatio = 48; // Narrower screens: 48% editor, 52% preview
            } else {
                autoRatio = 50; // Small screens: 50% editor, 50% preview
            }
            editorPanel.style.width = `${autoRatio}%`;
        }
    }

    function adjustPreviewScale() {
        if (!container) return;

        const availableWidth = container.clientWidth - 40; // padding 20px on each side
        const sheetWidth = 794; // approx 210mm in 96dpi
        const sheetHeight = 1123; // approx 297mm in 96dpi

        // Fit single page width, but STRICTLY AT LEAST 100% (1.0)
        const fitScale = Math.max(1.0, availableWidth / sheetWidth);

        let scaleVal;
        if (userHasManuallyZoomed && zoomSlider) {
            // Strictly at least 100% (1.0)
            scaleVal = Math.max(1.0, parseInt(zoomSlider.value, 10) / 100);
        } else {
            scaleVal = fitScale;
            if (zoomSlider) {
                const fitPercent = Math.round(fitScale * 100);
                zoomSlider.value = Math.min(200, Math.max(100, fitPercent));
            }
        }

        if (zoomValue && zoomSlider) {
            zoomValue.textContent = `${Math.round(scaleVal * 100)}%`;
        }

        const wrappers = container.querySelectorAll('.a4-page-wrapper');
        const scaledWidth = Math.round(sheetWidth * scaleVal);
        const scaledHeight = Math.round(sheetHeight * scaleVal);

        if (wrappers.length > 0) {
            wrappers.forEach(w => {
                w.style.width = `${scaledWidth}px`;
                w.style.height = `${scaledHeight}px`;
                w.style.margin = '0 auto 24px auto';
                const sheet = w.querySelector('.a4-sheet');
                if (sheet) {
                    sheet.style.transform = `scale(${scaleVal})`;
                    sheet.style.transformOrigin = 'top left';
                    sheet.style.marginBottom = '';
                }
            });
        } else {
            const sheets = container.querySelectorAll('.a4-sheet');
            sheets.forEach(sheet => {
                sheet.style.transform = `scale(${scaleVal})`;
                sheet.style.transformOrigin = 'top center';
                if (scaleVal > 1) {
                    sheet.style.marginBottom = `${(297 * 3.7795 * (scaleVal - 1)) + 20}px`;
                } else {
                    sheet.style.marginBottom = '';
                }
            });
        }
    }

    function updateGridDisplay() {
        const isGridChecked = toggleGrid.checked;
        const sheets = container.querySelectorAll('.a4-sheet');
        sheets.forEach(sheet => {
            if (isGridChecked) {
                sheet.classList.add('show-grid');
            } else {
                sheet.classList.remove('show-grid');
            }
        });
    }

    // ==========================================
    // Formal Doc Pagination Engine (Beta 3 Merged)
    // ==========================================
    function paginateFormalDoc() {
        if (!tmplFormalDoc || !container) return;

        // Create measurement div if not exists
        let measureDiv = document.getElementById('a4-measure-workspace');
        if (!measureDiv) {
            measureDiv = document.createElement('div');
            measureDiv.id = 'a4-measure-workspace';
            measureDiv.className = 'a4-sheet show-grid template-upward';
            measureDiv.style.position = 'absolute';
            measureDiv.style.left = '-9999px';
            measureDiv.style.top = '0';
            measureDiv.style.visibility = 'hidden';
            measureDiv.style.height = 'auto';
            measureDiv.style.minHeight = '0';
            document.body.appendChild(measureDiv);
        }
        measureDiv.style.display = 'block';

        const category = docCategorySelect.value;
        const mode = docModeSelect ? docModeSelect.value : 'A';
        const manualVal = upReceiverManual ? upReceiverManual.value : '';
        const originalVal = document.getElementById('up-original').value || '';
        const ccVal = document.getElementById('up-cc').value || '';

        let recipientsList = [];
        let mainTitle = '長庚大學　函';

        if (mode === 'A') {
            const hasCc = ccVal.trim() !== '';
            recipientsList = [hasCc ? '如正、副本收受者' : '如正本收受者'];
            mainTitle = '長庚大學　函(稿)';
        } else if (mode === 'C') {
            recipientsList = [manualVal.trim() || '○○○○○○○'];
            mainTitle = '長庚大學　函';
        } else if (mode === 'B') {
            const parseRecipients = (text) => {
                if (!text) return [];
                return text.split(/[、,，\n]+/).map(s => s.trim()).filter(s => s.length > 0);
            };
            const originals = parseRecipients(originalVal);
            const ccs = parseRecipients(ccVal);
            const combined = originals.concat(ccs);
            const unique = [];
            combined.forEach(item => {
                if (unique.indexOf(item) === -1) unique.push(item);
            });
            recipientsList = unique.length > 0 ? unique : ['○○○○○○○'];
            mainTitle = '長庚大學　函';
        }

        container.innerHTML = '';

        recipientsList.forEach((recipient, recipientIndex) => {
            measureDiv.innerHTML = tmplFormalDoc.innerHTML;

            const titleMainEl = measureDiv.querySelector('.cgu-title-main');
            if (titleMainEl) titleMainEl.textContent = mainTitle;

            const setSafeText = (selector, text) => {
                const el = measureDiv.querySelector(selector);
                if (el) el.textContent = text;
            };
            const setSafeHTML = (selector, html) => {
                const el = measureDiv.querySelector(selector);
                if (el) el.innerHTML = html;
            };

            setSafeText('#p-up-address', document.getElementById('up-address').value);
            setSafeText('#p-up-person', document.getElementById('up-person').value);
            setSafeText('#p-up-phone', document.getElementById('up-phone').value);
            setSafeText('#p-up-fax', document.getElementById('up-fax').value);

            // 電子信箱 (選填)：勾選且有內容才於公文預覽呈現，其餘情況隱藏不佔高度
            const emailEnable = document.getElementById('up-email-enable')?.checked;
            const emailVal = (document.getElementById('up-email')?.value || '').trim();
            const emailRow = measureDiv.querySelector('#p-up-email-row');
            if (emailRow) {
                if (emailEnable && emailVal) {
                    setSafeText('#p-up-email', emailVal);
                    emailRow.style.display = 'block';
                } else {
                    emailRow.style.display = 'none';
                }
            }

            setSafeText('#p-up-receiver', recipient);

            const rocYear = new Date().getFullYear() - 1911;
            const upYear = document.getElementById('up-date-year').value || rocYear;
            const upMonth = document.getElementById('up-date-month').value || (new Date().getMonth() + 1);
            const upDay = document.getElementById('up-date-day').value || new Date().getDate();
            setSafeText('#p-up-date', `中華民國 ${upYear} 年 ${upMonth} 月 ${upDay} 日`);

            const upIdNum = document.getElementById('up-id-num').value || '○○○○○○○○○○';
            setSafeText('#p-up-id', `長庚大字第 ${upIdNum} 號`);
            setSafeText('#p-up-speed', document.getElementById('up-speed').value);

            const secrecyVal = document.getElementById('up-secrecy').value;
            const secrecyDurationVal = document.getElementById('up-secrecy-duration').value.trim();
            let combinedSecrecy = secrecyVal || '';
            if (secrecyVal && secrecyDurationVal) {
                combinedSecrecy += ` (${secrecyDurationVal})`;
            }
            setSafeText('#p-up-secrecy', combinedSecrecy);
            setSafeText('#p-up-attachment', document.getElementById('up-attachment').value || '無');

            // Body Content
            setSafeHTML('#p-up-subject', formatHTML(document.getElementById('up-subject').value) || '○○○○○○○');
            const pSubj = measureDiv.querySelector('#p-up-subject');
            if (pSubj) adjustElementOrphans(pSubj);

            const explanationVal = document.getElementById('up-explanation').value.trim();
            const hasExplanation = explanationVal !== '';
            const hasPoints = checkHasPoints(explanationVal);

            const explanationSection = measureDiv.querySelector('.section-explanation');
            if (explanationSection) {
                if (!hasExplanation) {
                    explanationSection.style.display = 'none';
                } else {
                    explanationSection.style.display = '';
                    if (hasPoints) {
                        explanationSection.classList.remove('layout-side-by-side');
                        explanationSection.classList.add('layout-stacked');
                    } else {
                        explanationSection.classList.remove('layout-stacked');
                        explanationSection.classList.add('layout-side-by-side');
                    }
                    const pExpl = measureDiv.querySelector('#p-up-explanation');
                    if (pExpl) pExpl.innerHTML = formatExplanationHTML(explanationVal, hasPoints);
                }
            }

            const upOrigVal = document.getElementById('up-original').value;
            setSafeHTML('#p-up-original', upOrigVal ? protectNoBreak(upOrigVal) : '○○○○○○');
            const upCcVal = document.getElementById('up-cc').value;
            setSafeHTML('#p-up-cc', upCcVal ? protectNoBreak(upCcVal) : '');

            // Signoff block toggles
            const signoffBlock = measureDiv.querySelector('#p-up-principal-signoff');
            if (signoffBlock) {
                signoffBlock.style.display = (category === 'upward') ? 'block' : 'none';
            }

            const footerBlock = measureDiv.querySelector('.footer-block');
            if (footerBlock) {
                const sigSeal = footerBlock.querySelector('#p-up-signature-seal');
                if (sigSeal) {
                    if (category === 'parallel_downward') {
                        sigSeal.classList.remove('hidden');
                    } else {
                        sigSeal.classList.add('hidden');
                    }
                }
            }

            // Line splitting helper
            function splitParagraphIntoLines(el, baseClass, bodyClass) {
                const originalHTML = el.innerHTML;
                const markerSpan = el.querySelector('[class^="expl-marker-"]');
                let textToSplit = '';
                let markerHTML = '';
                if (markerSpan) {
                    markerHTML = markerSpan.outerHTML;
                    textToSplit = el.textContent.substring(markerSpan.textContent.length);
                } else {
                    textToSplit = el.textContent;
                }

                const tokens = tokenizeText(textToSplit);
                el.innerHTML = markerHTML + tokens.map(t => {
                    const isAtomic = t.length > 1 && !/^\s+$/.test(t);
                    const escaped = escapeHTML(t);
                    return isAtomic ? `<span class="no-break">${escaped}</span>` : `<span>${escaped}</span>`;
                }).join('');
                const spans = el.querySelectorAll(':scope > span:not([class^="expl-marker-"])');

                const lines = [];
                if (spans.length === 0) {
                    lines.push(originalHTML);
                    el.innerHTML = originalHTML;
                    return [{ html: originalHTML, class: baseClass }];
                }

                let currentTop = spans[0].getBoundingClientRect().top;
                let currentLineText = '';

                spans.forEach(span => {
                    const top = span.getBoundingClientRect().top;
                    if (Math.abs(top - currentTop) > 5) {
                        lines.push(currentLineText);
                        currentLineText = '';
                        currentTop = top;
                    }
                    currentLineText += span.textContent;
                });
                if (currentLineText) lines.push(currentLineText);

                el.innerHTML = originalHTML;

                return lines.map((lineText, idx) => {
                    const protectedHTML = protectNoBreak(lineText);
                    const isLast = (idx === lines.length - 1);
                    const suffix = isLast ? ' expl-line-last' : ' expl-line-middle';
                    if (idx === 0) {
                        return { html: markerHTML + protectedHTML, class: baseClass + suffix };
                    } else {
                        return { html: protectedHTML, class: bodyClass + suffix };
                    }
                });
            }

            // Measurement
            const totalPrintableHeight = 925;
            const redHeader = measureDiv.querySelector('.red-header');
            const contactDetails = measureDiv.querySelector('.contact-details-container');
            const receiverRow = measureDiv.querySelector('.recipient-row');
            const metadataBlock = measureDiv.querySelector('.metadata-block');

            const headerHeight = (redHeader ? redHeader.offsetHeight : 0) +
                                 (contactDetails ? contactDetails.offsetHeight : 0) +
                                 (receiverRow ? receiverRow.offsetHeight : 0) +
                                 (metadataBlock ? metadataBlock.offsetHeight : 0) + 30;

            const page1Capacity = totalPrintableHeight - headerHeight;
            const page2Capacity = totalPrintableHeight;

            const subjectBlock = measureDiv.querySelector('.section-subject');
            const principalSignoff = measureDiv.querySelector('#p-up-principal-signoff');

            const items = [];
            if (subjectBlock) {
                items.push({
                    type: 'subject',
                    html: subjectBlock.innerHTML,
                    class: 'content-section section-subject',
                    height: subjectBlock.offsetHeight + 10
                });
            }

            if (hasExplanation) {
                const explBody = measureDiv.querySelector('#p-up-explanation');
                const elements = explBody.querySelectorAll('.expl-paragraph, .expl-pagebreak-marker');
                elements.forEach(el => {
                    if (el.classList.contains('expl-pagebreak-marker')) {
                        items.push({ type: 'page-break', height: 0 });
                        return;
                    }
                    const p = el;
                    adjustElementOrphans(p);
                    const letterSpacing = p.style.letterSpacing || '';
                    const baseClass = p.className;
                    let bodyClass = baseClass + '-body';
                    if (baseClass.includes('expl-level-1-w3')) bodyClass = 'expl-paragraph expl-level-1-w3-body';
                    else if (baseClass.includes('expl-level-1')) bodyClass = 'expl-paragraph expl-level-1-body';
                    else if (baseClass.includes('expl-level-2-w4')) bodyClass = 'expl-paragraph expl-level-2-w4-body';
                    else if (baseClass.includes('expl-level-2-w3')) bodyClass = 'expl-paragraph expl-level-2-w3-body';
                    else if (baseClass.includes('expl-level-2')) bodyClass = 'expl-paragraph expl-level-2-body';
                    else if (baseClass.includes('expl-level-3-w3')) bodyClass = 'expl-paragraph expl-level-3-w3-body';
                    else if (baseClass.includes('expl-level-3-w2')) bodyClass = 'expl-paragraph expl-level-3-w2-body';
                    else if (baseClass.includes('expl-level-3')) bodyClass = 'expl-paragraph expl-level-3-body';
                    else if (baseClass.includes('expl-level-4-w3')) bodyClass = 'expl-paragraph expl-level-4-w3-body';
                    else if (baseClass.includes('expl-level-4-w2')) bodyClass = 'expl-paragraph expl-level-4-w2-body';
                    else if (baseClass.includes('expl-level-4')) bodyClass = 'expl-paragraph expl-level-4-body';
                    else if (baseClass.includes('expl-level-5-w3')) bodyClass = 'expl-paragraph expl-level-5-w3-body';
                    else if (baseClass.includes('expl-level-5')) bodyClass = 'expl-paragraph expl-level-5-body';
                    else if (baseClass.includes('expl-level-6-w3')) bodyClass = 'expl-paragraph expl-level-6-w3-body';
                    else if (baseClass.includes('expl-level-6')) bodyClass = 'expl-paragraph expl-level-6-body';
                    else bodyClass = 'expl-paragraph';

                    const lines = splitParagraphIntoLines(p, baseClass, bodyClass);
                    lines.forEach(line => {
                        const testDiv = document.createElement('div');
                        testDiv.className = line.class;
                        testDiv.innerHTML = line.html;
                        testDiv.style.letterSpacing = letterSpacing;
                        measureDiv.appendChild(testDiv);
                        const h = (testDiv.offsetHeight || 34) + 4;
                        measureDiv.removeChild(testDiv);

                        items.push({
                            type: 'expl-line',
                            html: line.html,
                            class: line.class,
                            height: h,
                            letterSpacing: letterSpacing
                        });
                    });
                });
            }

            const footerItems = [];
            let footerHeight = 0;
            if (footerBlock) {
                footerItems.push(footerBlock.cloneNode(true));
                footerHeight += footerBlock.offsetHeight + 15;
            }
            if (principalSignoff && category === 'upward') {
                footerItems.push(principalSignoff.cloneNode(true));
                footerHeight += principalSignoff.offsetHeight + 15;
            }

            const pages = [];
            let currentPageItems = [];
            let currentHeight = 0;
            let isFirstPage = true;

            for (let i = 0; i < items.length; i++) {
                const item = items[i];
                const capacity = isFirstPage ? page1Capacity : page2Capacity;

                if (item.type === 'page-break') {
                    if (currentPageItems.length > 0) {
                        pages.push({ isFirst: isFirstPage, items: currentPageItems, forcedBreak: true });
                        isFirstPage = false;
                        currentPageItems = [];
                        currentHeight = 0;
                    }
                    continue;
                }

                if (currentHeight + item.height > capacity && currentPageItems.length > 0) {
                    pages.push({ isFirst: isFirstPage, items: currentPageItems });
                    isFirstPage = false;
                    currentPageItems = [item];
                    currentHeight = item.height;
                } else {
                    currentPageItems.push(item);
                    currentHeight += item.height;
                }
            }

            const finalCapacity = isFirstPage ? page1Capacity : page2Capacity;
            if (currentHeight + footerHeight > finalCapacity && currentPageItems.length > 0) {
                pages.push({ isFirst: isFirstPage, items: currentPageItems });
                isFirstPage = false;
                pages.push({ isFirst: isFirstPage, items: [], footer: footerItems });
            } else {
                pages.push({ isFirst: isFirstPage, items: currentPageItems, footer: footerItems });
            }

            // Anti-Orphan Page Engine
            if (pages.length > 1) {
                const lastPage = pages[pages.length - 1];
                const prevPage = pages[pages.length - 2];

                if (lastPage.footer && !prevPage.forcedBreak) {
                    const lastExplCount = lastPage.items.filter(it => it.type === 'expl-line').length;
                    const prevExplCount = prevPage.items.filter(it => it.type === 'expl-line').length;

                    if (lastExplCount === 0 && prevExplCount >= 3) {
                        const pullCount = (prevExplCount >= 4) ? 2 : 1;
                        for (let k = 0; k < pullCount; k++) {
                            for (let idx = prevPage.items.length - 1; idx >= 0; idx--) {
                                if (prevPage.items[idx].type === 'expl-line') {
                                    const pulled = prevPage.items.splice(idx, 1)[0];
                                    lastPage.items.unshift(pulled);
                                    break;
                                }
                            }
                        }
                    } else if (lastExplCount === 1 && prevExplCount >= 3) {
                        for (let idx = prevPage.items.length - 1; idx >= 0; idx--) {
                            if (prevPage.items[idx].type === 'expl-line') {
                                const pulled = prevPage.items.splice(idx, 1)[0];
                                lastPage.items.unshift(pulled);
                                break;
                            }
                        }
                    }
                }
            }

            // Render pages inside container
            if (recipientIndex > 0) {
                const separator = document.createElement('div');
                separator.className = 'document-separator';
                container.appendChild(separator);
            }

            pages.forEach((page, index) => {
                const pageWrapper = document.createElement('div');
                pageWrapper.className = 'a4-page-wrapper';

                const pageDiv = document.createElement('div');
                pageDiv.className = 'a4-sheet show-grid template-upward';
                const isAbsoluteFirst = (recipientIndex === 0 && index === 0);
                pageDiv.id = isAbsoluteFirst ? 'a4-sheet' : `a4-sheet-rec-${recipientIndex}-p-${index + 1}`;

                if (page.isFirst) {
                    const p1Layout = document.createElement('div');
                    p1Layout.className = 'preview-layout-upward';
                    p1Layout.appendChild(redHeader.cloneNode(true));
                    p1Layout.appendChild(contactDetails.cloneNode(true));
                    p1Layout.appendChild(receiverRow.cloneNode(true));
                    p1Layout.appendChild(metadataBlock.cloneNode(true));

                    const bodyDiv = document.createElement('div');
                    bodyDiv.className = 'body-content';

                    let explContainer = null;
                    page.items.forEach(item => {
                        if (item.type === 'subject') {
                            const subjDiv = document.createElement('div');
                            subjDiv.className = item.class;
                            subjDiv.innerHTML = item.html;
                            bodyDiv.appendChild(subjDiv);
                        } else if (item.type === 'expl-line') {
                            if (!explContainer) {
                                explContainer = document.createElement('div');
                                explContainer.className = `content-section section-explanation ${hasPoints ? 'layout-stacked' : 'layout-side-by-side'}`;
                                const titleSpan = document.createElement('span');
                                titleSpan.className = 'sec-title';
                                titleSpan.textContent = '說明：';
                                explContainer.appendChild(titleSpan);

                                const bodyWrapper = document.createElement('div');
                                bodyWrapper.id = 'p-up-explanation';
                                bodyWrapper.className = 'sec-body';
                                explContainer.appendChild(bodyWrapper);
                                bodyDiv.appendChild(explContainer);
                            }
                            const lineDiv = document.createElement('div');
                            lineDiv.className = item.class;
                            lineDiv.innerHTML = item.html;
                            if (item.letterSpacing) lineDiv.style.letterSpacing = item.letterSpacing;
                            explContainer.querySelector('#p-up-explanation').appendChild(lineDiv);
                        }
                    });

                    p1Layout.appendChild(bodyDiv);
                    if (page.footer) {
                        page.footer.forEach(foot => p1Layout.appendChild(foot));
                    }
                    pageDiv.appendChild(p1Layout);
                } else {
                    const pxLayout = document.createElement('div');
                    pxLayout.className = 'preview-layout-upward';

                    const bodyDiv = document.createElement('div');
                    bodyDiv.className = 'body-content';

                    page.items.forEach(item => {
                        if (item.type === 'expl-line') {
                            const lineDiv = document.createElement('div');
                            lineDiv.className = item.class;
                            lineDiv.innerHTML = item.html;
                            if (item.letterSpacing) lineDiv.style.letterSpacing = item.letterSpacing;
                            bodyDiv.appendChild(lineDiv);
                        }
                    });

                    pxLayout.appendChild(bodyDiv);
                    if (page.footer) {
                        page.footer.forEach(foot => pxLayout.appendChild(foot));
                    }
                    pageDiv.appendChild(pxLayout);
                }

                const pageNumDiv = document.createElement('div');
                pageNumDiv.className = 'page-number-footer';
                pageNumDiv.textContent = `第 ${index + 1} 頁，共 ${pages.length} 頁`;
                pageDiv.appendChild(pageNumDiv);

                pageWrapper.appendChild(pageDiv);
                container.appendChild(pageWrapper);
            });
        });

        updateGridDisplay();

        if (measureDiv) {
            measureDiv.innerHTML = '';
            measureDiv.style.display = 'none';
        }
    }

    // ==========================================
    // Contact Letter Render Engine (Beta 4 Merged)
    // ==========================================
    function renderContactLetter() {
        if (!tmplContactLetter || !container) return;

        container.innerHTML = '';

        const pageWrapper = document.createElement('div');
        pageWrapper.className = 'a4-page-wrapper';

        const pageDiv = document.createElement('div');
        pageDiv.id = 'a4-sheet';
        pageDiv.className = 'a4-sheet show-grid template-contact-letter';
        pageDiv.style.padding = '13mm';
        pageDiv.style.boxSizing = 'border-box';
        pageDiv.innerHTML = tmplContactLetter.innerHTML;

        pageWrapper.appendChild(pageDiv);
        container.appendChild(pageWrapper);

        // 1. Table 1 Metadata
        const cat = document.getElementById('pa-category').value;
        const catA = pageDiv.querySelector('#p-pa-cat-A');
        const catB = pageDiv.querySelector('#p-pa-cat-B');
        const catC = pageDiv.querySelector('#p-pa-cat-C');
        if (catA) catA.textContent = (cat === 'A') ? '✓' : '';
        if (catB) catB.textContent = (cat === 'B') ? '✓' : '';
        if (catC) catC.textContent = (cat === 'C') ? '✓' : '';

        const mode = docModeSelect ? docModeSelect.value : 'A';
        const isFormalDoc = (mode === 'B');
        const mainTitle = pageDiv.querySelector('#p-pa-main-title');
        if (mainTitle) {
            mainTitle.textContent = isFormalDoc ? '業務接洽便函' : '業務接洽便函(稿)';
        }

        // 業洽函選正式發對外函時，不論發文或回文，皆隱藏兩個區塊的主管簽核欄位 (簽核欄只用在內部提稿階段)
        if (isFormalDoc) {
            pageDiv.classList.add('pa-no-sig');
        } else {
            pageDiv.classList.remove('pa-no-sig');
        }

        const sendSigBox = pageDiv.querySelector('#p-pa-send-sig-box') || pageDiv.querySelector('#preview-send-block .pa-sig-grid-box');
        const replySigBox = pageDiv.querySelector('#p-pa-reply-sig-box') || pageDiv.querySelector('#preview-reply-block .pa-sig-grid-box');
        if (sendSigBox) {
            sendSigBox.style.display = isFormalDoc ? 'none' : '';
        }
        if (replySigBox) {
            replySigBox.style.display = isFormalDoc ? 'none' : '';
        }

        const secrecy = document.getElementById('pa-secrecy').value;
        const secYes = pageDiv.querySelector('#p-pa-sec-yes');
        const secNo = pageDiv.querySelector('#p-pa-sec-no');
        if (secYes) secYes.textContent = (secrecy === '機密') ? '✓' : '';
        if (secNo) secNo.textContent = (secrecy === '非機密') ? '✓' : '';

        const closeYear = document.getElementById('pa-close-year') ? document.getElementById('pa-close-year').value.trim() : '';
        const closeMonth = document.getElementById('pa-close-month') ? document.getElementById('pa-close-month').value.trim() : '';
        const closeDay = document.getElementById('pa-close-day') ? document.getElementById('pa-close-day').value.trim() : '';
        let closeDate = '';
        if (closeYear || closeMonth || closeDay) {
            closeDate = `${closeYear || '　'}年${closeMonth || '　'}月${closeDay || '　'}日`;
        }
        const days = (document.getElementById('pa-days').value || '').trim();
        const years = (document.getElementById('pa-years').value || '').trim();
        const docNum = (document.getElementById('pa-doc-num').value || '').trim();

        const pCloseDate = pageDiv.querySelector('#p-pa-close-date');
        const pDaysBox = pageDiv.querySelector('#p-pa-days-box');
        const pYearsBox = pageDiv.querySelector('#p-pa-years-box');
        const pDocNum = pageDiv.querySelector('#p-pa-doc-num');
        if (pCloseDate) pCloseDate.textContent = closeDate;
        if (pDaysBox) pDaysBox.innerHTML = days ? `<span id="p-pa-days">${days}</span> 日` : '';
        if (pYearsBox) pYearsBox.innerHTML = years ? `<span id="p-pa-years">${years}</span>` : '';
        if (pDocNum) pDocNum.textContent = docNum;

        // Determine usage mode (發文 / 回文 / 發文+回文)
        const usage = paUsageMode ? paUsageMode.value : 'both';
        const isSendActive = (usage !== 'reply');
        const isReplyActive = (usage !== 'send');

        // Serial Row (發文字號，依公測反映移入發文區塊且先發文日期後發文字號，未填時不帶預設值保持空白)
        const sendYearVal = isSendActive ? (document.getElementById('pa-date-year')?.value.trim() || '') : '';
        const sendMonthVal = isSendActive ? (document.getElementById('pa-date-month')?.value.trim() || '') : '';
        const sendDayVal = isSendActive ? (document.getElementById('pa-date-day')?.value.trim() || '') : '';
        const sendSerialVal = isSendActive ? (document.getElementById('pa-id-serial')?.value.trim() || '') : '';

        const pDateRoc = pageDiv.querySelector('#p-pa-date-roc');
        const pIdSerial = pageDiv.querySelector('#p-pa-id-serial');
        if (pDateRoc) {
            if (!isSendActive || (!sendYearVal && !sendMonthVal && !sendDayVal)) {
                pDateRoc.textContent = '　　　年　　月　　日';
            } else {
                pDateRoc.textContent = `${sendYearVal || '　'} 年 ${sendMonthVal || '　'} 月 ${sendDayVal || '　'} 日`;
            }
        }
        if (pIdSerial) {
            if (!isSendActive || !sendSerialVal) {
                pIdSerial.textContent = '　　　　　';
            } else {
                pIdSerial.textContent = `　${sendSerialVal}　`;
            }
        }

        // 2. Send Block
        const sendReceiver = isSendActive ? (document.getElementById('pa-send-receiver').value || '') : '';
        const sendSubject = isSendActive ? (document.getElementById('pa-send-subject').value || '') : '';
        const sendExplanation = isSendActive ? (document.getElementById('pa-send-explanation').value || '') : '';
        const sendDept = isSendActive ? (document.getElementById('pa-send-dept').value || '') : '';
        const sendPerson = isSendActive ? (document.getElementById('pa-send-person').value || '') : '';
        const sendPhone = isSendActive ? (document.getElementById('pa-send-phone').value || '') : '';
        const sendAttachment = isSendActive ? (document.getElementById('pa-send-attachment').value || '') : '';
        const sendReplyStatus = document.getElementById('pa-send-reply-status').value || '待覆';

        const sendReplyYear = document.getElementById('pa-send-reply-year') ? document.getElementById('pa-send-reply-year').value.trim() : '';
        const sendReplyMonth = document.getElementById('pa-send-reply-month') ? document.getElementById('pa-send-reply-month').value.trim() : '';
        const sendReplyDay = document.getElementById('pa-send-reply-day') ? document.getElementById('pa-send-reply-day').value.trim() : '';
        let sendReplyDate = '';
        if (isSendActive && sendReplyStatus === '待覆' && (sendReplyYear || sendReplyMonth || sendReplyDay)) {
            sendReplyDate = `${sendReplyYear || '　'}年${sendReplyMonth || '　'}月${sendReplyDay || '　'}日`;
        }

        const pSendReceiver = pageDiv.querySelector('#p-pa-send-receiver');
        const pSendDept = pageDiv.querySelector('#p-pa-send-dept');
        const pSendPerson = pageDiv.querySelector('#p-pa-send-person');
        const pSendPhone = pageDiv.querySelector('#p-pa-send-phone');
        const pSendAttachment = pageDiv.querySelector('#p-pa-send-attachment');
        const pStatusFree = pageDiv.querySelector('#p-pa-status-free');
        const pStatusWait = pageDiv.querySelector('#p-pa-status-wait');
        const pSendReplyDate = pageDiv.querySelector('#p-pa-send-reply-date');

        if (pSendReceiver) pSendReceiver.textContent = sendReceiver;
        if (pSendDept) pSendDept.textContent = sendDept;
        if (pSendPerson) pSendPerson.textContent = sendPerson;
        if (pSendPhone) pSendPhone.textContent = sendPhone;
        if (pSendAttachment) pSendAttachment.textContent = sendAttachment;
        if (pStatusFree) pStatusFree.textContent = isSendActive ? (sendReplyStatus === '免覆' ? '■免覆' : '□免覆') : '';
        if (pStatusWait) pStatusWait.textContent = isSendActive ? (sendReplyStatus === '待覆' ? '■待覆' : '□待覆') : '';
        if (pSendReplyDate) pSendReplyDate.textContent = sendReplyDate;

        // Dynamic render for Send Main Box (主文欄位：主旨 + 說明)
        const sendMainBox = pageDiv.querySelector('#p-pa-send-main-box');
        if (sendMainBox) {
            if (isSendActive && (sendSubject || sendExplanation)) {
                let html = '';
                if (sendSubject) {
                    html += `<div class="content-section section-subject"><span class="sec-title">主旨：</span><div id="p-pa-send-subject" class="sec-body">${protectNoBreak(sendSubject)}</div></div>`;
                }
                if (sendExplanation) {
                    const sendHasPoints = checkHasPoints(sendExplanation);
                    const layoutClass = sendHasPoints ? 'layout-stacked' : 'layout-side-by-side';
                    html += `<div id="p-pa-send-expl-wrapper" class="content-section section-explanation ${layoutClass}"><span class="sec-title">說明：</span><div id="p-pa-send-explanation" class="sec-body">${formatExplanationHTML(sendExplanation, sendHasPoints)}</div></div>`;
                }
                sendMainBox.innerHTML = html;
            } else {
                sendMainBox.innerHTML = '';
            }
        }

        // 3. Reply Block
        const replyReceiver = isReplyActive ? (document.getElementById('pa-reply-receiver').value || '') : '';
        const replySubject = isReplyActive ? (document.getElementById('pa-reply-subject').value || '') : '';
        const replyExplanation = isReplyActive ? (document.getElementById('pa-reply-explanation').value || '') : '';
        const replyDept = isReplyActive ? (document.getElementById('pa-reply-dept').value || '') : '';
        const replyPerson = isReplyActive ? (document.getElementById('pa-reply-person').value || '') : '';
        const replyPhone = isReplyActive ? (document.getElementById('pa-reply-phone').value || '') : '';
        const replyAttachment = isReplyActive ? (document.getElementById('pa-reply-attachment').value || '') : '';
        const replyCloseStatus = document.getElementById('pa-reply-close-status').value || '銷案';

        const replyYear = document.getElementById('pa-reply-year') ? document.getElementById('pa-reply-year').value.trim() : '';
        const replyMonth = document.getElementById('pa-reply-month') ? document.getElementById('pa-reply-month').value.trim() : '';
        const replyDay = document.getElementById('pa-reply-day') ? document.getElementById('pa-reply-day').value.trim() : '';
        let replyDate = '';
        if (isReplyActive && replyCloseStatus === '待覆' && (replyYear || replyMonth || replyDay)) {
            replyDate = `${replyYear || '　'}年${replyMonth || '　'}月${replyDay || '　'}日`;
        }

        const pReplyReceiver = pageDiv.querySelector('#p-pa-reply-receiver');
        const pReplyDept = pageDiv.querySelector('#p-pa-reply-dept');
        const pReplyPerson = pageDiv.querySelector('#p-pa-reply-person');
        const pReplyPhone = pageDiv.querySelector('#p-pa-reply-phone');
        const pReplyAttachment = pageDiv.querySelector('#p-pa-reply-attachment');
        const pReplyStatusClose = pageDiv.querySelector('#p-pa-reply-status-close');
        const pReplyStatusWait = pageDiv.querySelector('#p-pa-reply-status-wait');
        const pReplyDateVal = pageDiv.querySelector('#p-pa-reply-date-val');
        const pRecvTime = pageDiv.querySelector('#p-pa-recv-time');
        const pReplyId = pageDiv.querySelector('#p-pa-reply-id');

        if (pReplyReceiver) pReplyReceiver.textContent = replyReceiver;
        if (pReplyDept) pReplyDept.textContent = replyDept;
        if (pReplyPerson) pReplyPerson.textContent = replyPerson;
        if (pReplyPhone) pReplyPhone.textContent = replyPhone;
        if (pReplyAttachment) pReplyAttachment.textContent = replyAttachment;
        if (pReplyStatusClose) pReplyStatusClose.textContent = isReplyActive ? (replyCloseStatus === '銷案' ? '■銷案' : '□銷案') : '';
        if (pReplyStatusWait) pReplyStatusWait.textContent = isReplyActive ? (replyCloseStatus === '待覆' ? '■待覆' : '□待覆') : '';
        if (pReplyDateVal) pReplyDateVal.textContent = replyDate;

        // Dynamic render for Reply Main Box (主文欄位：主旨 + 說明)
        const replyMainBox = pageDiv.querySelector('#p-pa-reply-main-box');
        if (replyMainBox) {
            if (isReplyActive && (replySubject || replyExplanation)) {
                let html = '';
                if (replySubject) {
                    html += `<div class="content-section section-subject"><span class="sec-title">主旨：</span><div id="p-pa-reply-subject" class="sec-body">${protectNoBreak(replySubject)}</div></div>`;
                }
                if (replyExplanation) {
                    const replyHasPoints = checkHasPoints(replyExplanation);
                    const layoutClass = replyHasPoints ? 'layout-stacked' : 'layout-side-by-side';
                    html += `<div id="p-pa-reply-expl-wrapper" class="content-section section-explanation ${layoutClass}"><span class="sec-title">說明：</span><div id="p-pa-reply-explanation" class="sec-body">${formatExplanationHTML(replyExplanation, replyHasPoints)}</div></div>`;
                }
                replyMainBox.innerHTML = html;
            } else {
                replyMainBox.innerHTML = '';
            }
        }

        // Bottom Details (收文時間與覆文字號，依公測反映增列於回文區塊，未填時不帶預設值保持空白)
        const recvYear = isReplyActive ? (document.getElementById('pa-recv-year')?.value.trim() || '') : '';
        const recvMonth = isReplyActive ? (document.getElementById('pa-recv-month')?.value.trim() || '') : '';
        const recvDay = isReplyActive ? (document.getElementById('pa-recv-day')?.value.trim() || '') : '';
        const recvHour = isReplyActive ? (document.getElementById('pa-recv-hour')?.value.trim() || '') : '';
        const recvMinute = isReplyActive ? (document.getElementById('pa-recv-minute')?.value.trim() || '') : '';

        if (pRecvTime) {
            if (!isReplyActive || (!recvYear && !recvMonth && !recvDay && !recvHour && !recvMinute)) {
                pRecvTime.textContent = '　　　年　　月　　日　　時　　分';
            } else {
                pRecvTime.textContent = `${recvYear || '　'} 年 ${recvMonth || '　'} 月 ${recvDay || '　'} 日　${recvHour || '　'} 時 ${recvMinute || '　'} 分`;
            }
        }

        const replyDocYear = isReplyActive ? (document.getElementById('pa-reply-doc-year')?.value.trim() || '') : '';
        const replyDocMonth = isReplyActive ? (document.getElementById('pa-reply-doc-month')?.value.trim() || '') : '';
        const replyDocDay = isReplyActive ? (document.getElementById('pa-reply-doc-day')?.value.trim() || '') : '';
        const replyIdSerial = isReplyActive ? (document.getElementById('pa-reply-id-serial')?.value.trim() || '') : '';

        if (pReplyId) {
            if (!isReplyActive || (!replyDocYear && !replyDocMonth && !replyDocDay && !replyIdSerial)) {
                pReplyId.textContent = '　　　年　　月　　日庚大業洽字第　　　　　號';
            } else {
                const datePart = (!replyDocYear && !replyDocMonth && !replyDocDay)
                    ? '　　　年　　月　　日'
                    : `${replyDocYear || '　'} 年 ${replyDocMonth || '　'} 月 ${replyDocDay || '　'} 日`;
                const serialPart = replyIdSerial ? `　${replyIdSerial}　` : '　　　　　';
                pReplyId.textContent = `${datePart}庚大業洽字第${serialPart}號`;
            }
        }

        // Dynamic font fitting for main content boxes
        if (sendMainBox) {
            if (sendMainBox.innerHTML.trim() !== '') {
                autoFitContentBox(sendMainBox);
            } else {
                sendMainBox.style.fontSize = '';
                sendMainBox.style.lineHeight = '';
            }
        }
        if (replyMainBox) {
            if (replyMainBox.innerHTML.trim() !== '') {
                autoFitContentBox(replyMainBox);
            } else {
                replyMainBox.style.fontSize = '';
                replyMainBox.style.lineHeight = '';
            }
        }

        // Apply Single-character Orphan Control to Send & Reply Subjects and Explanations
        const pSendSubject = pageDiv.querySelector('#p-pa-send-subject');
        const pSendExplanation = pageDiv.querySelector('#p-pa-send-explanation');
        if (pSendSubject) adjustElementOrphans(pSendSubject);
        if (pSendExplanation) {
            const paragraphs = pSendExplanation.querySelectorAll('.expl-paragraph');
            paragraphs.forEach(p => adjustElementOrphans(p));
        }

        const pReplySubject = pageDiv.querySelector('#p-pa-reply-subject');
        const pReplyExplanation = pageDiv.querySelector('#p-pa-reply-explanation');
        if (pReplySubject) adjustElementOrphans(pReplySubject);
        if (pReplyExplanation) {
            const paragraphs = pReplyExplanation.querySelectorAll('.expl-paragraph');
            paragraphs.forEach(p => adjustElementOrphans(p));
        }

        syncUsageUI();
        updateGridDisplay();
    }

    // ==========================================
    // Unified Preview Synchronization
    // ==========================================
    function syncPreview() {
        try {
            updateSecrecyVisibility();
            const category = docCategorySelect.value;
            if (category === 'contact_letter') {
                renderContactLetter();
            } else {
                paginateFormalDoc();
            }
            adjustPreviewScale();
            updateCardBadges();
            saveDraft();
        } catch (e) {
            console.error("syncPreview error:", e);
        }
    }

    // Live preview controller
    function setLivePreviewMode(isLive, shouldSyncNow = false) {
        isLivePreview = !!isLive;
        localStorage.setItem('cgu_letters_live_preview_v1', isLivePreview ? 'true' : 'false');
        if (previewModeSelect) previewModeSelect.value = isLivePreview ? 'live' : 'manual';
        if (toggleLivePreview) toggleLivePreview.checked = isLivePreview;

        if (btnRefreshPreview) {
            if (isLivePreview) {
                btnRefreshPreview.classList.remove('btn-primary');
                btnRefreshPreview.classList.add('btn-secondary');
                btnRefreshPreview.title = '即時模式：隨時可點擊強制更新預覽';
            } else {
                btnRefreshPreview.classList.remove('btn-secondary');
                btnRefreshPreview.classList.add('btn-primary');
                btnRefreshPreview.title = '手動模式：點擊立即更新預覽';
            }
        }
        if (shouldSyncNow) {
            if (previewDebounceTimer) clearTimeout(previewDebounceTimer);
            syncPreview();
        }
    }

    function handleFormInput() {
        updateCardBadges();
        if (isLivePreview) {
            if (previewDebounceTimer) clearTimeout(previewDebounceTimer);
            previewDebounceTimer = setTimeout(syncPreview, 300);
        }
    }

    // ==========================================
    // Beta 6 Collapsible Cards & Live Badges
    // ==========================================
    function updateCardBadges() {
        // 1. 發文與基本資訊摘要
        const badgeBasic = document.getElementById('badge-basic');
        if (badgeBasic) {
            const speed = document.getElementById('up-speed')?.value || '普通件';
            const secVal = document.getElementById('up-secrecy')?.value;
            const durationVal = (document.getElementById('up-secrecy-duration')?.value || '').trim();
            let secrecy = secVal ? secVal : '無密等';
            if (secVal && durationVal) {
                secrecy += ` (${durationVal})`;
            }
            const idNum = (document.getElementById('up-id-num')?.value || '').trim() || '未填字號';
            const y = (document.getElementById('up-date-year')?.value || '').trim();
            const m = (document.getElementById('up-date-month')?.value || '').trim();
            const d = (document.getElementById('up-date-day')?.value || '').trim();
            const dateStr = (y && m && d) ? `${y}.${m}.${d}` : (y ? `${y}年` : '未填發文日');
            badgeBasic.textContent = `${speed} ｜ ${secrecy} ｜ ${idNum} ｜ ${dateStr}`;
        }

        // 2. 聯絡資訊摘要
        const badgeContact = document.getElementById('badge-contact');
        if (badgeContact) {
            const person = (document.getElementById('up-person')?.value || '').trim() || '未填承辦人';
            const phone = (document.getElementById('up-phone')?.value || '').trim() || '未填電話';
            const fax = (document.getElementById('up-fax')?.value || '').trim();
            const faxStr = fax ? ` ｜ 傳真: ${fax}` : '';
            const emailEnable = document.getElementById('up-email-enable')?.checked;
            const email = (document.getElementById('up-email')?.value || '').trim();
            const emailStr = (emailEnable && email) ? ` ｜ 信箱: ${email}` : '';
            badgeContact.textContent = `承辦人: ${person} ｜ 電話: ${phone}${faxStr}${emailStr}`;
        }

        // 3. 業洽函便函管理資訊摘要
        const badgeMeta = document.getElementById('badge-meta');
        if (badgeMeta) {
            const cat = document.getElementById('pa-category')?.value ? `${document.getElementById('pa-category').value}類` : '無類別';
            const secVal = document.getElementById('pa-secrecy')?.value;
            const secrecy = secVal ? secVal : '無機密別';
            const days = (document.getElementById('pa-days')?.value || '').trim();
            const daysStr = days ? `${days}天` : '無日數';
            const docNum = (document.getElementById('pa-doc-num')?.value || '').trim();
            const docNumStr = docNum ? `檔號: ${docNum}` : '無檔號';
            badgeMeta.textContent = `${cat} ｜ ${secrecy} ｜ ${docNumStr} ｜ ${daysStr}`;
        }
    }

    function toggleCard(cardId) {
        const card = document.getElementById(cardId);
        if (!card) return;
        if (card.classList.contains('collapsed')) {
            card.classList.remove('collapsed');
            card.classList.add('expanded');
        } else {
            card.classList.remove('expanded');
            card.classList.add('collapsed');
        }
        updateCardBadges();
    }
    // Expose to window for inline HTML onclick attributes
    window.toggleCard = toggleCard;

    function expandAllCards() {
        document.querySelectorAll('.collapsible-card').forEach(card => {
            card.classList.remove('collapsed');
            card.classList.add('expanded');
        });
        updateCardBadges();
    }

    function collapseAuxiliaryCards() {
        const bodyCard = document.getElementById('card-body');
        if (bodyCard) {
            bodyCard.classList.remove('collapsed');
            bodyCard.classList.add('expanded');
        }
        ['card-basic', 'card-contact', 'card-meta'].forEach(id => {
            const c = document.getElementById(id);
            if (c) {
                c.classList.remove('expanded');
                c.classList.add('collapsed');
            }
        });
        updateCardBadges();
    }

    // ==========================================
    // Draft Persistence (LocalStorage & JSON)
    // ==========================================
    function saveDraft() {
        const category = docCategorySelect.value;
        const draft = {
            version: 'v1.0 (Dev 1)',
            docCategory: category,
            docMode: docModeSelect.value,
            upReceiverManual: upReceiverManual.value,
            paUsageMode: paUsageMode.value,
            editorFontSize: editorFontSizeSelect.value,
            // Formal Doc Fields
            upAddress: document.getElementById('up-address').value,
            upPerson: document.getElementById('up-person').value,
            upPhone: document.getElementById('up-phone').value,
            upFax: document.getElementById('up-fax').value,
            upEmailEnable: document.getElementById('up-email-enable')?.checked || false,
            upEmail: document.getElementById('up-email')?.value || '',
            upDateYear: document.getElementById('up-date-year').value,
            upDateMonth: document.getElementById('up-date-month').value,
            upDateDay: document.getElementById('up-date-day').value,
            upIdNum: document.getElementById('up-id-num').value,
            upSpeed: document.getElementById('up-speed').value,
            upSecrecy: document.getElementById('up-secrecy').value,
            upSecrecyDurationPreset: document.getElementById('up-secrecy-duration-preset').value,
            upSecrecyDuration: document.getElementById('up-secrecy-duration').value,
            upAttachment: document.getElementById('up-attachment').value,
            upSubject: document.getElementById('up-subject').value,
            upExplanation: document.getElementById('up-explanation').value,
            upOriginal: document.getElementById('up-original').value,
            upCc: document.getElementById('up-cc').value,
            // Contact Letter Fields
            paCategory: document.getElementById('pa-category').value,
            paSecrecy: document.getElementById('pa-secrecy').value,
            paDays: document.getElementById('pa-days').value,
            paYears: document.getElementById('pa-years').value,
            paDocNum: document.getElementById('pa-doc-num').value,
            paCloseYear: document.getElementById('pa-close-year').value,
            paCloseMonth: document.getElementById('pa-close-month').value,
            paCloseDay: document.getElementById('pa-close-day').value,
            paIdSerial: document.getElementById('pa-id-serial').value,
            paDateYear: document.getElementById('pa-date-year').value,
            paDateMonth: document.getElementById('pa-date-month').value,
            paDateDay: document.getElementById('pa-date-day').value,
            paSendReceiver: document.getElementById('pa-send-receiver').value,
            paSendSubject: document.getElementById('pa-send-subject').value,
            paSendExplanation: document.getElementById('pa-send-explanation').value,
            paSendDept: document.getElementById('pa-send-dept').value,
            paSendPerson: document.getElementById('pa-send-person').value,
            paSendPhone: document.getElementById('pa-send-phone').value,
            paSendAttachment: document.getElementById('pa-send-attachment').value,
            paSendReplyStatus: document.getElementById('pa-send-reply-status').value,
            paSendReplyYear: document.getElementById('pa-send-reply-year').value,
            paSendReplyMonth: document.getElementById('pa-send-reply-month').value,
            paSendReplyDay: document.getElementById('pa-send-reply-day').value,
            paRecvYear: document.getElementById('pa-recv-year') ? document.getElementById('pa-recv-year').value : '',
            paRecvMonth: document.getElementById('pa-recv-month') ? document.getElementById('pa-recv-month').value : '',
            paRecvDay: document.getElementById('pa-recv-day') ? document.getElementById('pa-recv-day').value : '',
            paRecvHour: document.getElementById('pa-recv-hour') ? document.getElementById('pa-recv-hour').value : '',
            paRecvMinute: document.getElementById('pa-recv-minute') ? document.getElementById('pa-recv-minute').value : '',
            paReplyDocYear: document.getElementById('pa-reply-doc-year') ? document.getElementById('pa-reply-doc-year').value : '',
            paReplyDocMonth: document.getElementById('pa-reply-doc-month') ? document.getElementById('pa-reply-doc-month').value : '',
            paReplyDocDay: document.getElementById('pa-reply-doc-day') ? document.getElementById('pa-reply-doc-day').value : '',
            paReplyIdSerial: document.getElementById('pa-reply-id-serial') ? document.getElementById('pa-reply-id-serial').value : '',
            paReplyReceiver: document.getElementById('pa-reply-receiver').value,
            paReplySubject: document.getElementById('pa-reply-subject').value,
            paReplyExplanation: document.getElementById('pa-reply-explanation').value,
            paReplyDept: document.getElementById('pa-reply-dept').value,
            paReplyPerson: document.getElementById('pa-reply-person').value,
            paReplyPhone: document.getElementById('pa-reply-phone').value,
            paReplyAttachment: document.getElementById('pa-reply-attachment').value,
            paReplyCloseStatus: document.getElementById('pa-reply-close-status').value,
            paReplyYear: document.getElementById('pa-reply-year').value,
            paReplyMonth: document.getElementById('pa-reply-month').value,
            paReplyDay: document.getElementById('pa-reply-day').value
        };
        try {
            localStorage.setItem('cgu_letters_draft_v1', JSON.stringify(draft));
        } catch (e) {
            console.error("Draft save failed", e);
        }
    }

    function loadDraft() {
        try {
            let raw = localStorage.getItem('cgu_letters_draft_v1');
            if (!raw) {
                // If no v1 draft, check Beta 6 fallback
                raw = localStorage.getItem('cgu_formal_doc_draft_b6');
            }
            if (!raw) {
                raw = localStorage.getItem('cgu_formal_doc_draft_b5');
            }
            if (!raw) {
                // If no saved draft, load demo
                initDate();
                applyDemoData(false);
                return;
            }
            const d = JSON.parse(raw);

            if (d.docCategory) {
                docCategorySelect.value = d.docCategory;
            }
            handleCategoryChange(false);

            if (d.docMode) docModeSelect.value = d.docMode;
            if (d.upReceiverManual !== undefined) upReceiverManual.value = d.upReceiverManual;
            if (d.paUsageMode) paUsageMode.value = d.paUsageMode;
            if (d.editorFontSize) {
                editorFontSizeSelect.value = d.editorFontSize;
                applyEditorFontSize(d.editorFontSize);
            }

            // Formal Doc
            if (d.upAddress !== undefined) document.getElementById('up-address').value = d.upAddress;
            if (d.upPerson !== undefined) document.getElementById('up-person').value = d.upPerson;
            if (d.upPhone !== undefined) document.getElementById('up-phone').value = d.upPhone;
            if (d.upFax !== undefined) document.getElementById('up-fax').value = d.upFax;
            if (d.upEmailEnable !== undefined) {
                const emailEnableEl = document.getElementById('up-email-enable');
                const emailInput = document.getElementById('up-email');
                if (emailEnableEl) emailEnableEl.checked = !!d.upEmailEnable;
                if (emailInput) {
                    emailInput.disabled = !d.upEmailEnable;
                    emailInput.placeholder = d.upEmailEnable ? '例如: service@mail.cgu.edu.tw' : '勾選上方核取方塊後開啟填寫';
                }
            }
            if (d.upEmail !== undefined) {
                const emailInput = document.getElementById('up-email');
                if (emailInput) emailInput.value = d.upEmail;
            }
            if (d.upDateYear !== undefined) document.getElementById('up-date-year').value = d.upDateYear;
            if (d.upDateMonth !== undefined) document.getElementById('up-date-month').value = d.upDateMonth;
            if (d.upDateDay !== undefined) document.getElementById('up-date-day').value = d.upDateDay;
            if (d.upIdNum !== undefined) document.getElementById('up-id-num').value = d.upIdNum;
            if (d.upSpeed !== undefined) document.getElementById('up-speed').value = d.upSpeed;
            if (d.upSecrecy !== undefined) document.getElementById('up-secrecy').value = d.upSecrecy;
            if (d.upSecrecyDurationPreset !== undefined) document.getElementById('up-secrecy-duration-preset').value = d.upSecrecyDurationPreset;
            if (d.upSecrecyDuration !== undefined) document.getElementById('up-secrecy-duration').value = d.upSecrecyDuration;
            if (d.upAttachment !== undefined) document.getElementById('up-attachment').value = d.upAttachment;
            if (d.upSubject !== undefined) document.getElementById('up-subject').value = d.upSubject;
            if (d.upExplanation !== undefined) document.getElementById('up-explanation').value = d.upExplanation;
            if (d.upOriginal !== undefined) document.getElementById('up-original').value = d.upOriginal;
            if (d.upCc !== undefined) document.getElementById('up-cc').value = d.upCc;

            // Contact Letter
            if (d.paCategory !== undefined) document.getElementById('pa-category').value = d.paCategory;
            if (d.paSecrecy !== undefined) document.getElementById('pa-secrecy').value = d.paSecrecy;
            if (d.paDays !== undefined) document.getElementById('pa-days').value = d.paDays;
            if (d.paYears !== undefined) document.getElementById('pa-years').value = d.paYears;
            if (d.paDocNum !== undefined) document.getElementById('pa-doc-num').value = d.paDocNum;
            if (d.paCloseYear !== undefined) document.getElementById('pa-close-year').value = d.paCloseYear;
            if (d.paCloseMonth !== undefined) document.getElementById('pa-close-month').value = d.paCloseMonth;
            if (d.paCloseDay !== undefined) document.getElementById('pa-close-day').value = d.paCloseDay;
            if (d.paIdSerial !== undefined) document.getElementById('pa-id-serial').value = d.paIdSerial;
            if (d.paDateYear !== undefined) document.getElementById('pa-date-year').value = d.paDateYear;
            if (d.paDateMonth !== undefined) document.getElementById('pa-date-month').value = d.paDateMonth;
            if (d.paDateDay !== undefined) document.getElementById('pa-date-day').value = d.paDateDay;
            if (d.paSendReceiver !== undefined) document.getElementById('pa-send-receiver').value = d.paSendReceiver;
            if (d.paSendSubject !== undefined) document.getElementById('pa-send-subject').value = d.paSendSubject;
            if (d.paSendExplanation !== undefined) document.getElementById('pa-send-explanation').value = d.paSendExplanation;
            if (d.paSendDept !== undefined) document.getElementById('pa-send-dept').value = d.paSendDept;
            if (d.paSendPerson !== undefined) document.getElementById('pa-send-person').value = d.paSendPerson;
            if (d.paSendPhone !== undefined) document.getElementById('pa-send-phone').value = d.paSendPhone;
            if (d.paSendAttachment !== undefined) document.getElementById('pa-send-attachment').value = d.paSendAttachment;
            if (d.paSendReplyStatus !== undefined) document.getElementById('pa-send-reply-status').value = d.paSendReplyStatus;
            if (d.paSendReplyYear !== undefined) document.getElementById('pa-send-reply-year').value = d.paSendReplyYear;
            if (d.paSendReplyMonth !== undefined) document.getElementById('pa-send-reply-month').value = d.paSendReplyMonth;
            if (d.paSendReplyDay !== undefined) document.getElementById('pa-send-reply-day').value = d.paSendReplyDay;
            if (d.paRecvYear !== undefined && document.getElementById('pa-recv-year')) document.getElementById('pa-recv-year').value = d.paRecvYear;
            if (d.paRecvMonth !== undefined && document.getElementById('pa-recv-month')) document.getElementById('pa-recv-month').value = d.paRecvMonth;
            if (d.paRecvDay !== undefined && document.getElementById('pa-recv-day')) document.getElementById('pa-recv-day').value = d.paRecvDay;
            if (d.paRecvHour !== undefined && document.getElementById('pa-recv-hour')) document.getElementById('pa-recv-hour').value = d.paRecvHour;
            if (d.paRecvMinute !== undefined && document.getElementById('pa-recv-minute')) document.getElementById('pa-recv-minute').value = d.paRecvMinute;
            if (d.paReplyDocYear !== undefined && document.getElementById('pa-reply-doc-year')) document.getElementById('pa-reply-doc-year').value = d.paReplyDocYear;
            if (d.paReplyDocMonth !== undefined && document.getElementById('pa-reply-doc-month')) document.getElementById('pa-reply-doc-month').value = d.paReplyDocMonth;
            if (d.paReplyDocDay !== undefined && document.getElementById('pa-reply-doc-day')) document.getElementById('pa-reply-doc-day').value = d.paReplyDocDay;
            if (d.paReplyIdSerial !== undefined && document.getElementById('pa-reply-id-serial')) document.getElementById('pa-reply-id-serial').value = d.paReplyIdSerial;
            if (d.paReplyReceiver !== undefined) document.getElementById('pa-reply-receiver').value = d.paReplyReceiver;
            if (d.paReplySubject !== undefined) document.getElementById('pa-reply-subject').value = d.paReplySubject;
            if (d.paReplyExplanation !== undefined) document.getElementById('pa-reply-explanation').value = d.paReplyExplanation;
            if (d.paReplyDept !== undefined) document.getElementById('pa-reply-dept').value = d.paReplyDept;
            if (d.paReplyPerson !== undefined) document.getElementById('pa-reply-person').value = d.paReplyPerson;
            if (d.paReplyPhone !== undefined) document.getElementById('pa-reply-phone').value = d.paReplyPhone;
            if (d.paReplyAttachment !== undefined) document.getElementById('pa-reply-attachment').value = d.paReplyAttachment;
            if (d.paReplyCloseStatus !== undefined) document.getElementById('pa-reply-close-status').value = d.paReplyCloseStatus;
            if (d.paReplyYear !== undefined) document.getElementById('pa-reply-year').value = d.paReplyYear;
            if (d.paReplyMonth !== undefined) document.getElementById('pa-reply-month').value = d.paReplyMonth;
            if (d.paReplyDay !== undefined) document.getElementById('pa-reply-day').value = d.paReplyDay;

            updateReplyDateControls();
            checkAllNuoTaiFields(false);
            syncPreview();
        } catch (e) {
            console.error("Draft load failed", e);
            initDate();
            applyDemoData(false);
        }
    }

    // ==========================================
    // Demo Data
    // ==========================================
    function applyDemoData(shouldSync = true) {
        const category = docCategorySelect.value;
        const today = new Date();
        const rocYear = today.getFullYear() - 1911;
        const month = today.getMonth() + 1;
        const day = today.getDate();
        const paddedMonth = String(month).padStart(2, '0');

        if (category === 'upward') {
            docModeSelect.value = 'A';
            document.getElementById('up-address').value = '桃園市龜山區文化一路259號';
            document.getElementById('up-person').value = '木子三';
            document.getElementById('up-phone').value = '03-2118800分機1314';
            document.getElementById('up-fax').value = '03-2118700';
            const emailEnableUp = document.getElementById('up-email-enable');
            const emailInputUp = document.getElementById('up-email');
            if (emailEnableUp) emailEnableUp.checked = true;
            if (emailInputUp) {
                emailInputUp.disabled = false;
                emailInputUp.value = 'service@mail.cgu.edu.tw';
                emailInputUp.placeholder = '例如: service@mail.cgu.edu.tw';
            }
            document.getElementById('up-date-year').value = rocYear;
            document.getElementById('up-date-month').value = month;
            document.getElementById('up-date-day').value = day;
            document.getElementById('up-id-num').value = `${rocYear}${paddedMonth}00001`;
            document.getElementById('up-speed').value = '普通件';
            document.getElementById('up-secrecy').value = '';
            document.getElementById('up-secrecy-duration-preset').value = '';
            document.getElementById('up-secrecy-duration').value = '';
            document.getElementById('up-attachment').value = '如主旨';
            document.getElementById('up-subject').value = '檢陳本校115學年度發展創新教學精進計畫書乙份，請鑒核。';
            document.getElementById('up-explanation').value = '一、依據教育部115年1月15日臺高(二)字第1150001234號函辦理。\n二、本校為提升教學品質，深化數位學習成效，特研擬本計畫。\n三、隨函檢附計畫書及經費明細表各乙份。';
            document.getElementById('up-original').value = '教育部';
            document.getElementById('up-cc').value = '本校秘書室、研發處';
        } else if (category === 'parallel_downward') {
            docModeSelect.value = 'A';
            document.getElementById('up-address').value = '桃園市龜山區文化一路259號';
            document.getElementById('up-person').value = '林專員';
            document.getElementById('up-phone').value = '03-2118800分機3401';
            document.getElementById('up-fax').value = '03-2118700';
            const emailEnablePar = document.getElementById('up-email-enable');
            const emailInputPar = document.getElementById('up-email');
            if (emailEnablePar) emailEnablePar.checked = true;
            if (emailInputPar) {
                emailInputPar.disabled = false;
                emailInputPar.value = 'rd_office@mail.cgu.edu.tw';
                emailInputPar.placeholder = '例如: service@mail.cgu.edu.tw';
            }
            document.getElementById('up-date-year').value = rocYear;
            document.getElementById('up-date-month').value = month;
            document.getElementById('up-date-day').value = day;
            document.getElementById('up-id-num').value = `${rocYear}${paddedMonth}00002`;
            document.getElementById('up-speed').value = '速件';
            document.getElementById('up-secrecy').value = '';
            document.getElementById('up-secrecy-duration-preset').value = '';
            document.getElementById('up-secrecy-duration').value = '';
            document.getElementById('up-attachment').value = '合約書草案乙份';
            document.getElementById('up-subject').value = '檢送本校與貴院產學合作計畫合約書草案，請查照。';
            document.getElementById('up-explanation').value = '一、依據雙方115年3月10日合作籌備會議決議辦理。\n二、合約內容業經本校法規會審查完竣，請貴院審閱確認後回復。\n三、如有疑義，請洽本校研發處經辦人員。';
            document.getElementById('up-original').value = '長庚醫療財團法人林口長庚紀念醫院';
            document.getElementById('up-cc').value = '本校研發處、總務處';
        } else if (category === 'contact_letter') {
            docModeSelect.value = 'A';
            paUsageMode.value = 'both';
            document.getElementById('pa-category').value = '';
            document.getElementById('pa-secrecy').value = '';
            document.getElementById('pa-days').value = '';
            document.getElementById('pa-years').value = '';
            document.getElementById('pa-doc-num').value = '';
            document.getElementById('pa-close-year').value = '';
            document.getElementById('pa-close-month').value = '';
            document.getElementById('pa-close-day').value = '';
            document.getElementById('pa-id-serial').value = '1150001';
            document.getElementById('pa-date-year').value = '115';
            document.getElementById('pa-date-month').value = '10';
            document.getElementById('pa-date-day').value = '10';

            // Send block
            document.getElementById('pa-send-receiver').value = '總務處文書組';
            document.getElementById('pa-send-subject').value = '洽請協助進行115學年度新進教師公文系統權限設定開通事宜。';
            document.getElementById('pa-send-explanation').value = '一、本校預計於8月新增教師3名，需提早開通線上函文製作系統。\n二、檢附新進教師名單與處室對照表各乙份。';
            document.getElementById('pa-send-dept').value = '資訊處軟體發展組';
            document.getElementById('pa-send-person').value = '王小明';
            document.getElementById('pa-send-phone').value = '3601';
            document.getElementById('pa-send-attachment').value = '新進教師名單.xlsx';
            document.getElementById('pa-send-reply-status').value = '待覆';
            document.getElementById('pa-send-reply-year').value = '115';
            document.getElementById('pa-send-reply-month').value = '8';
            document.getElementById('pa-send-reply-day').value = '25';

            // Reply block
            if (document.getElementById('pa-recv-year')) document.getElementById('pa-recv-year').value = '115';
            if (document.getElementById('pa-recv-month')) document.getElementById('pa-recv-month').value = '8';
            if (document.getElementById('pa-recv-day')) document.getElementById('pa-recv-day').value = '18';
            if (document.getElementById('pa-recv-hour')) document.getElementById('pa-recv-hour').value = '09';
            if (document.getElementById('pa-recv-minute')) document.getElementById('pa-recv-minute').value = '30';
            if (document.getElementById('pa-reply-doc-year')) document.getElementById('pa-reply-doc-year').value = '115';
            if (document.getElementById('pa-reply-doc-month')) document.getElementById('pa-reply-doc-month').value = '8';
            if (document.getElementById('pa-reply-doc-day')) document.getElementById('pa-reply-doc-day').value = '20';
            if (document.getElementById('pa-reply-id-serial')) document.getElementById('pa-reply-id-serial').value = '1150002';
            document.getElementById('pa-reply-receiver').value = '資訊處軟體發展組';
            document.getElementById('pa-reply-subject').value = '已完成115學年度新進教師公文系統權限設定開通，請查照。';
            document.getElementById('pa-reply-explanation').value = '一、依貴單位8月17日庚大業洽字第1150001號便函辦理。\n二、系統帳號密碼已以電子郵件寄送予各新進教師，即可登入使用。';
            document.getElementById('pa-reply-dept').value = '總務處文書組';
            document.getElementById('pa-reply-person').value = '李四';
            document.getElementById('pa-reply-phone').value = '3401';
            document.getElementById('pa-reply-attachment').value = '無';
            document.getElementById('pa-reply-close-status').value = '銷案';
            document.getElementById('pa-reply-year').value = '';
            document.getElementById('pa-reply-month').value = '';
            document.getElementById('pa-reply-day').value = '';
        }

        updateReplyDateControls();
        checkAllNuoTaiFields(false);
        if (shouldSync) syncPreview();
    }

    // New Document Reset
    function resetDocument() {
        if (!confirm('確定要建立新公文嗎？目前編輯之未儲存變更將被清空重設。')) return;

        const category = docCategorySelect.value;
        const today = new Date();
        const rocYear = today.getFullYear() - 1911;
        const month = today.getMonth() + 1;
        const day = today.getDate();
        const paddedMonth = String(month).padStart(2, '0');

        if (category !== 'contact_letter') {
            docModeSelect.value = 'A';
            document.getElementById('up-address').value = '桃園市龜山區文化一路259號';
            document.getElementById('up-person').value = '';
            document.getElementById('up-phone').value = '03-2118800分機';
            document.getElementById('up-fax').value = '03-2118700';
            const emailEnableReset = document.getElementById('up-email-enable');
            const emailInputReset = document.getElementById('up-email');
            if (emailEnableReset) emailEnableReset.checked = false;
            if (emailInputReset) {
                emailInputReset.disabled = true;
                emailInputReset.value = '';
                emailInputReset.placeholder = '勾選上方核取方塊後開啟填寫';
            }
            document.getElementById('up-date-year').value = rocYear;
            document.getElementById('up-date-month').value = month;
            document.getElementById('up-date-day').value = day;
            document.getElementById('up-id-num').value = `${rocYear}${paddedMonth}00000`;
            document.getElementById('up-speed').value = '普通件';
            document.getElementById('up-secrecy').value = '';
            document.getElementById('up-secrecy-duration-preset').value = '';
            document.getElementById('up-secrecy-duration').value = '';
            document.getElementById('up-attachment').value = '';
            document.getElementById('up-subject').value = '';
            document.getElementById('up-explanation').value = '';
            document.getElementById('up-original').value = '';
            document.getElementById('up-cc').value = '';
            if (upReceiverManual) upReceiverManual.value = '';
        } else {
            docModeSelect.value = 'A';
            paUsageMode.value = 'send';
            document.getElementById('pa-category').value = '';
            document.getElementById('pa-secrecy').value = '';
            document.getElementById('pa-days').value = '';
            document.getElementById('pa-years').value = '';
            document.getElementById('pa-doc-num').value = '';
            document.getElementById('pa-close-year').value = '';
            document.getElementById('pa-close-month').value = '';
            document.getElementById('pa-close-day').value = '';
            document.getElementById('pa-id-serial').value = '';
            document.getElementById('pa-date-year').value = '';
            document.getElementById('pa-date-month').value = '';
            document.getElementById('pa-date-day').value = '';

            document.getElementById('pa-send-receiver').value = '';
            document.getElementById('pa-send-subject').value = '';
            document.getElementById('pa-send-explanation').value = '';
            document.getElementById('pa-send-dept').value = '';
            document.getElementById('pa-send-person').value = '';
            document.getElementById('pa-send-phone').value = '';
            document.getElementById('pa-send-attachment').value = '無';
            document.getElementById('pa-send-reply-status').value = '待覆';
            document.getElementById('pa-send-reply-year').value = '';
            document.getElementById('pa-send-reply-month').value = '';
            document.getElementById('pa-send-reply-day').value = '';

            if (document.getElementById('pa-recv-year')) document.getElementById('pa-recv-year').value = '';
            if (document.getElementById('pa-recv-month')) document.getElementById('pa-recv-month').value = '';
            if (document.getElementById('pa-recv-day')) document.getElementById('pa-recv-day').value = '';
            if (document.getElementById('pa-recv-hour')) document.getElementById('pa-recv-hour').value = '';
            if (document.getElementById('pa-recv-minute')) document.getElementById('pa-recv-minute').value = '';
            if (document.getElementById('pa-reply-doc-year')) document.getElementById('pa-reply-doc-year').value = '';
            if (document.getElementById('pa-reply-doc-month')) document.getElementById('pa-reply-doc-month').value = '';
            if (document.getElementById('pa-reply-doc-day')) document.getElementById('pa-reply-doc-day').value = '';
            if (document.getElementById('pa-reply-id-serial')) document.getElementById('pa-reply-id-serial').value = '';

            document.getElementById('pa-reply-receiver').value = '';
            document.getElementById('pa-reply-subject').value = '';
            document.getElementById('pa-reply-explanation').value = '';
            document.getElementById('pa-reply-dept').value = '';
            document.getElementById('pa-reply-person').value = '';
            document.getElementById('pa-reply-phone').value = '';
            document.getElementById('pa-reply-attachment').value = '無';
            document.getElementById('pa-reply-close-status').value = '銷案';
            document.getElementById('pa-reply-year').value = '';
            document.getElementById('pa-reply-month').value = '';
            document.getElementById('pa-reply-day').value = '';
        }

        syncUsageUI();
        updateReplyDateControls();
        syncPreview();
    }

    // ==========================================
    // File Naming (依主旨自動命名匯出草稿與 PDF)
    // ==========================================
    const defaultPageTitle = document.title;

    // 取得目前公文的主旨：業洽函依發文 / 回文用途取用，發文主旨空白時改用回文主旨
    function getCurrentSubject() {
        const read = (id) => (document.getElementById(id)?.value || '').trim();
        if (docCategorySelect.value !== 'contact_letter') return read('up-subject');
        const usage = paUsageMode ? paUsageMode.value : 'both';
        if (usage === 'reply') return read('pa-reply-subject');
        if (usage === 'send') return read('pa-send-subject');
        return read('pa-send-subject') || read('pa-reply-subject');
    }

    // 組成「主旨前 10 字_日期」檔名（不含副檔名）；主旨空白時回傳空字串，由呼叫端沿用原本命名
    function getSubjectFileName() {
        const cleaned = getCurrentSubject()
            .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ') // Windows 檔名不允許的字元
            .replace(/\s+/g, ' ')
            .trim();
        const subject = Array.from(cleaned).slice(0, 10).join('') // 避免檔名過長
            .replace(/^[\s.]+|[\s.,;。，、；：]+$/g, '');
        return subject ? `${subject}_${getLocalDateStamp()}` : '';
    }

    function getLocalDateStamp() {
        const now = new Date();
        return `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    }

    // 瀏覽器「另存為 PDF」以網頁標題作為預設檔名，故列印期間暫時換成主旨
    function applyPrintTitle() {
        document.title = getSubjectFileName() || defaultPageTitle;
    }

    function restorePageTitle() {
        document.title = defaultPageTitle;
    }

    // Export Draft to JSON file
    function exportDraftFile() {
        saveDraft();
        const raw = localStorage.getItem('cgu_letters_draft_v1') || localStorage.getItem('cgu_formal_doc_draft_b6') || localStorage.getItem('cgu_formal_doc_draft_b5');
        if (!raw) return;

        const category = docCategorySelect.value;
        const blob = new Blob([raw], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const subjectName = getSubjectFileName();
        a.download = subjectName ? `${subjectName}_草稿.json` : `CGU_公函草稿_${category}_${getLocalDateStamp()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // Import Draft from JSON file
    function importDraftFile(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = JSON.parse(event.target.result);
                localStorage.setItem('cgu_letters_draft_v1', JSON.stringify(data));
                loadDraft();
                alert('公函草稿載入成功！');
            } catch (err) {
                alert('草稿檔案讀取失敗，格式不相符');
                console.error(err);
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    }

    // ==========================================
    // UI Helpers (Font size, Phrase insertion, Resizer)
    // ==========================================
    function applyEditorFontSize(size) {
        if (!size) size = 16;
        size = parseInt(size, 10) || 16;
        const sizePx = `${size}px`;
        const titleSizePx = `${Math.round(size * 1.05)}px`;
        const hintSizePx = `${Math.round(size * 0.9)}px`;

        // 1. 設定全域及編輯面板 CSS 變數
        document.documentElement.style.setProperty('--editor-font-size', sizePx);
        const panel = document.querySelector('.editor-panel');
        if (panel) {
            panel.style.setProperty('--editor-font-size', sizePx);
        }

        // 2. 提供填寫的欄位 (textarea, input, date input) 全部套用基準字級
        const formControls = document.querySelectorAll('.editor-panel textarea, .editor-panel input:not([type="checkbox"]):not([type="radio"])');
        formControls.forEach(el => {
            el.style.setProperty('font-size', sizePx, 'important');
        });

        // 3. 選單 (select 下拉選單及其 option 選項) 全部套用基準字級
        const selects = document.querySelectorAll('.editor-panel select, .editor-panel select option');
        selects.forEach(el => {
            el.style.setProperty('font-size', sizePx, 'important');
        });

        // 4. 欄位標籤 (label) 與單選/核取標籤全部套用基準字級
        const labels = document.querySelectorAll('.editor-panel label, .editor-panel .form-group label, .editor-panel .radio-label, .editor-panel .checkbox-label');
        labels.forEach(el => {
            el.style.setProperty('font-size', sizePx, 'important');
        });

        // 5. 標題類 (卡片大標題、區塊標題、折疊標題、h2、h3) 連動縮放加粗
        const titles = document.querySelectorAll('.editor-panel .card-title, .editor-panel .card-subtitle, .editor-panel .card-title-left, .editor-panel .card-title-left span, .editor-panel .editor-section-title, .editor-panel h2, .editor-panel h3');
        titles.forEach(el => {
            el.style.setProperty('font-size', titleSizePx, 'important');
        });

        // 6. 註解、說明、警語、提示文字 (helper-text, field-hint, nuotai-hint, small, code 等) 連動縮放
        const hints = document.querySelectorAll('.editor-panel .helper-text, .editor-panel .field-hint, .editor-panel .nuotai-hint, .editor-panel small, .editor-panel code, .editor-panel .phrase-group-label, .editor-panel .quick-phrases-container, .editor-panel .quick-phrases-container span, .editor-panel #secrecy-warning, .editor-panel .card-badge-summary');
        hints.forEach(el => {
            el.style.setProperty('font-size', hintSizePx, 'important');
        });

        // 7. 編輯區內操作按鈕 (常用片語按鈕、展開/收合小按鈕、增刪段落鈕等) 全部套用基準字級
        const buttons = document.querySelectorAll('.editor-panel button, .editor-panel .btn-xs, .editor-panel .phrase-tag, .editor-panel .btn-quick');
        buttons.forEach(el => {
            el.style.setProperty('font-size', sizePx, 'important');
        });

        // 8. 整個編輯區其他純文字與頁尾
        const others = document.querySelectorAll('.editor-panel p, .editor-panel .sidebar-copyright, .editor-panel .sidebar-copyright p');
        others.forEach(el => {
            el.style.setProperty('font-size', sizePx, 'important');
        });

        // 儲存至本地快取
        try {
            localStorage.setItem('cgu_formal_doc_editor_font_size', size);
        } catch (e) {}
    }

    function setupQuickPhrases() {
        const phraseButtons = document.querySelectorAll('.phrase-tag');
        phraseButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const phrase = btn.dataset.phrase;
                const targetId = btn.dataset.target || 'up-subject';
                const targetEl = document.getElementById(targetId);
                if (!targetEl) return;

                const startPos = targetEl.selectionStart || 0;
                const endPos = targetEl.selectionEnd || 0;
                const original = targetEl.value;
                targetEl.value = original.substring(0, startPos) + phrase + original.substring(endPos);
                targetEl.focus();
                targetEl.setSelectionRange(startPos + phrase.length, startPos + phrase.length);

                handleFormInput();
                checkFieldNuoTai(targetId, false);
            });
        });
    }

    function setupResizer() {
        const dragBar = document.getElementById('drag-bar');
        const editorPanel = document.querySelector('.editor-panel');
        if (!dragBar || !editorPanel) return;

        dragBar.setAttribute('title', '拖曳調整左右欄寬占比 (連按兩下重設為系統預設占比)');

        let isDragging = false;
        dragBar.addEventListener('mousedown', (e) => {
            isDragging = true;
            dragBar.classList.add('dragging');
            document.body.style.cursor = 'col-resize';
            document.body.style.userSelect = 'none';
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            const winW = window.innerWidth;
            const clientX = e.clientX;
            // Enforce min 320px for editor and min 320px for preview
            if (clientX >= 320 && clientX <= winW - 320) {
                const ratio = (clientX / winW) * 100;
                const clamped = Math.min(75, Math.max(25, ratio));
                userCustomEditorRatio = clamped;
                editorPanel.style.width = `${clamped.toFixed(2)}%`;
                adjustPreviewScale();
            }
        });

        document.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                dragBar.classList.remove('dragging');
                document.body.style.cursor = '';
                document.body.style.userSelect = '';
                adjustPreviewScale();
            }
        });

        // Double click to reset to automatic responsive proportion
        dragBar.addEventListener('dblclick', () => {
            userCustomEditorRatio = null;
            applyResponsiveSplit();
            adjustPreviewScale();
        });
    }

    function updateSecrecyVisibility() {
        const secrecySelect = document.getElementById('up-secrecy');
        const secrecyWarning = document.getElementById('secrecy-warning');
        const secrecyDurationGroup = document.getElementById('group-secrecy-duration');
        const hasSecrecy = !!(secrecySelect && secrecySelect.value && secrecySelect.value.trim() !== '');

        if (secrecyWarning) {
            secrecyWarning.style.display = hasSecrecy ? 'block' : 'none';
        }
        if (secrecyDurationGroup) {
            secrecyDurationGroup.style.display = hasSecrecy ? 'block' : 'none';
        }
    }

    function setupSecrecyPreset() {
        const presetEl = document.getElementById('up-secrecy-duration-preset');
        const durationEl = document.getElementById('up-secrecy-duration');
        if (presetEl && durationEl) {
            presetEl.addEventListener('change', () => {
                const val = presetEl.value;
                if (val && val !== 'other') {
                    durationEl.value = val;
                } else if (val === '') {
                    durationEl.value = '';
                }
                handleFormInput();
            });
        }

        const secrecySelect = document.getElementById('up-secrecy');
        if (secrecySelect) {
            secrecySelect.addEventListener('change', () => {
                updateSecrecyVisibility();
                handleFormInput();
            });
        }
        updateSecrecyVisibility();
    }

    // ==========================================
    // Event Listeners Binding
    // ==========================================
    function bindEvents() {
        // Category change
        docCategorySelect.addEventListener('change', (e) => {
            e.stopPropagation();
            handleCategoryChange(true);
        });

        // Mode change
        docModeSelect.addEventListener('change', (e) => {
            e.stopPropagation();
            handleModeChange(true);
        });

        // Recipients change check for MOE warning
        const upOriginal = document.getElementById('up-original');
        if (upOriginal) {
            upOriginal.addEventListener('change', checkMoeWarning);
        }

        // Upward / Parallel Contact Email toggle
        const upEmailEnable = document.getElementById('up-email-enable');
        const upEmail = document.getElementById('up-email');
        if (upEmailEnable && upEmail) {
            upEmailEnable.addEventListener('change', () => {
                const isEnabled = upEmailEnable.checked;
                upEmail.disabled = !isEnabled;
                upEmail.placeholder = isEnabled ? '例如: service@mail.cgu.edu.tw' : '勾選上方核取方塊後開啟填寫';
                if (isEnabled) {
                    upEmail.focus();
                }
                saveDraft();
                updateCardBadges();
                syncPreview();
            });
        }

        // Contact Letter status changes
        const paSendReplyStatus = document.getElementById('pa-send-reply-status');
        if (paSendReplyStatus) {
            paSendReplyStatus.addEventListener('change', () => {
                updateReplyDateControls();
                handleFormInput();
            });
        }
        const paReplyCloseStatus = document.getElementById('pa-reply-close-status');
        if (paReplyCloseStatus) {
            paReplyCloseStatus.addEventListener('change', () => {
                updateReplyDateControls();
                handleFormInput();
            });
        }

        // Usage mode change
        if (paUsageMode) {
            paUsageMode.addEventListener('change', () => {
                syncUsageUI();
                syncPreview();
                saveDraft();
            });
        }

        // Font size select
        editorFontSizeSelect.addEventListener('change', (e) => {
            applyEditorFontSize(e.target.value);
            saveDraft();
        });

        // Preview live vs manual
        if (previewModeSelect) {
            previewModeSelect.addEventListener('change', (e) => {
                setLivePreviewMode(e.target.value === 'live', true);
            });
        }
        toggleLivePreview.addEventListener('change', (e) => {
            setLivePreviewMode(e.target.checked, true);
        });

        btnRefreshPreview.addEventListener('click', () => {
            syncPreview();
        });

        // Grid toggle
        toggleGrid.addEventListener('change', () => {
            updateGridDisplay();
        });

        // Zoom slider
        if (zoomSlider) {
            zoomSlider.addEventListener('input', () => {
                userHasManuallyZoomed = true;
                adjustPreviewScale();
            });
            zoomSlider.addEventListener('dblclick', () => {
                userHasManuallyZoomed = false;
                adjustPreviewScale();
            });
        }
        if (zoomValue) {
            zoomValue.addEventListener('click', () => {
                userHasManuallyZoomed = false;
                adjustPreviewScale();
            });
        }

        // Form live input debounce
        docForm.addEventListener('input', handleFormInput);
        docForm.addEventListener('change', handleFormInput);

        // Header buttons
        btnDemo.addEventListener('click', () => applyDemoData(true));
        btnNew.addEventListener('click', resetDocument);
        btnExport.addEventListener('click', exportDraftFile);
        btnImportTrigger.addEventListener('click', () => fileImport.click());
        fileImport.addEventListener('change', importDraftFile);

        // Beta 6: Expand All / Collapse Auxiliaries buttons
        if (btnExpandAll) {
            btnExpandAll.addEventListener('click', expandAllCards);
        }
        if (btnCollapseAux) {
            btnCollapseAux.addEventListener('click', collapseAuxiliaryCards);
        }

        btnPrint.addEventListener('click', () => {
            const category = docCategorySelect.value;
            if (category === 'contact_letter') {
                const usage = paUsageMode ? paUsageMode.value : 'both';
                if (usage !== 'reply') {
                    const sendStatus = document.getElementById('pa-send-reply-status').value;
                    if (sendStatus === '待覆') {
                        const y = (document.getElementById('pa-send-reply-year').value || '').trim();
                        const m = (document.getElementById('pa-send-reply-month').value || '').trim();
                        const d = (document.getElementById('pa-send-reply-day').value || '').trim();
                        if (!y || !m || !d) {
                            alert('發文區覆文狀態為「待覆」，強制必須填寫完整的待覆日期（年、月、日）！');
                            if (!y) document.getElementById('pa-send-reply-year').focus();
                            else if (!m) document.getElementById('pa-send-reply-month').focus();
                            else document.getElementById('pa-send-reply-day').focus();
                            return;
                        }
                    }
                }
                if (usage !== 'send') {
                    const replyStatus = document.getElementById('pa-reply-close-status').value;
                    if (replyStatus === '待覆') {
                        const y = (document.getElementById('pa-reply-year').value || '').trim();
                        const m = (document.getElementById('pa-reply-month').value || '').trim();
                        const d = (document.getElementById('pa-reply-day').value || '').trim();
                        if (!y || !m || !d) {
                            alert('回文區銷案狀態為「待覆」，強制必須填寫完整的待覆日期（年、月、日）！');
                            if (!y) document.getElementById('pa-reply-year').focus();
                            else if (!m) document.getElementById('pa-reply-month').focus();
                            else document.getElementById('pa-reply-day').focus();
                            return;
                        }
                    }
                }
            }
            checkNuoTaiBeforePrint();
            syncPreview();
            applyPrintTitle();
            window.print();
        });

        // 使用 Ctrl+P 列印時同樣套用主旨檔名，結束後還原網頁標題
        window.addEventListener('beforeprint', applyPrintTitle);
        window.addEventListener('afterprint', restorePageTitle);

        // Window resize re-balance
        window.addEventListener('resize', () => {
            applyResponsiveSplit();
            adjustPreviewScale();
        });
    }

    // ==========================================
    // Initialization Sequence
    // ==========================================
    function init() {
        applyResponsiveSplit();
        bindEvents();
        setupQuickPhrases();
        setupResizer();
        setupSecrecyPreset();
        setupNuoTaiWarning();

        let storedLive = localStorage.getItem('cgu_letters_live_preview_v1');
        if (storedLive === null) {
            storedLive = localStorage.getItem('cgu_formal_doc_live_preview_b6');
        }
        if (storedLive === null) {
            storedLive = localStorage.getItem('cgu_formal_doc_live_preview_b5');
        }
        if (storedLive !== null) {
            setLivePreviewMode(storedLive === 'true', false);
        }

        // Check URL query search parameters or hash (e.g. ?cat=contact_letter or #cat=contact_letter)
        const hashStr = window.location.hash ? window.location.hash.replace(/^#\??/, '') : '';
        const urlParams = new URLSearchParams(window.location.search || hashStr);
        const catParam = urlParams.get('cat');
        const modeParam = urlParams.get('mode');
        const usageParam = urlParams.get('usage');

        if (catParam && ['upward', 'parallel_downward', 'contact_letter'].includes(catParam)) {
            docCategorySelect.value = catParam;
            handleCategoryChange(false);
            applyDemoData(false);
            if (modeParam && ['A', 'B', 'C'].includes(modeParam)) {
                docModeSelect.value = modeParam;
                handleModeChange(false);
            }
            if (usageParam && ['send', 'reply', 'both'].includes(usageParam) && paUsageMode) {
                paUsageMode.value = usageParam;
            }
        } else {
            loadDraft();
            handleCategoryChange(false);
        }

        updateReplyDateControls();
        checkAllNuoTaiFields(false);
        applyEditorFontSize(editorFontSizeSelect ? editorFontSizeSelect.value : 16);
        syncPreview();
    }


    init();
});
