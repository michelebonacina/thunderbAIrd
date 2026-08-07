// Thunderbird AI Assistant - Message Analysis Popup Script
// Handles the message analysis popup interface

class MessageAnalysisPopup {
  constructor() {
    this.settings = {};
    this.currentMessage = null;
    this.currentMessageId = null;
    this.isInitialized = false;
    this.language = 'auto';
    this.init();
  }

  /**
   * Initialize the message analysis popup
   */
  async init() {
    try {
      await this.loadSettings();
      await this.loadStoredData();
      await this.getCurrentMessage();
      this.initLanguageSelector();
      this.setupEventListeners();
      this.updateUI();
      this.checkConnection();
      this.isInitialized = true;
    } catch (error) {
      console.error('Failed to initialize message analysis popup (V2):', error);
      this.showStatus('Initialization failed', 'error');
    }
  } // init

  /**
   * Load stored data from browser storage
   * Needed to restore previous analysis results reopening the popup on the same message
   */
  async loadStoredData() {
    try {
      const result = await browser.storage.local.get(['popupAnalysisData']);
      if (result.popupAnalysisData) {
        this.storedData = result.popupAnalysisData;
        // Restore previous content if it exists
        if (this.storedData.analysis) {
          this.displayAnalysis(this.storedData.analysis);
        }
        if (this.storedData.summary) {
          this.displaySummary(this.storedData.summary);
        }
        if (this.storedData.tasks) {
          this.displayTasks(this.storedData.tasks);
        }
        if (this.storedData.reply) {
          this.displayReply(this.storedData.reply);
        }
        if (this.storedData.messageInfo) {
          this.displayMessageInfo(this.storedData.messageInfo);
        }
      }
    } catch (error) {
      console.error('Failed to load stored data:', error);
      this.storedData = {};
    }
  } // loadStoredData

  /**
   * Save stored data to browser storage
   * Needed to restore previous analysis results reopening the popup on the same message
   */
  async saveStoredData() {
    try {
      await browser.storage.local.set({ popupAnalysisData: this.storedData });
    } catch (error) {
      console.error('Failed to save stored data:', error);
    }
  } // saveStoredData

  /**
   * Reset stored data to default
   * Needed to reset analysis results when opening the popup on a different message or by user request
   */
  async resetStoredData() {
    this.storedData = {};
    await this.saveStoredData();
    // Clear UI
    const resultsDiv = document.getElementById('analysis-results');
    const contentDiv = document.getElementById('analysis-content');
    const replySection = document.getElementById('reply-section');
    const replyText = document.getElementById('reply-text');

    if (contentDiv) contentDiv.innerHTML = '';
    if (resultsDiv) resultsDiv.style.display = 'none';
    if (replySection) replySection.style.display = 'none';
    if (replyText) replyText.value = '';

    // reset message info to the currently selected message
    this.displayMessageInfo();

    this.showStatus('Analysis reset', 'info');
  } // resetStoredData

  /**
   * Load settings from browser storage
   */
  async loadSettings() {
    return new Promise((resolve) => {
      browser.runtime.sendMessage({ action: 'getSettings' }, (response) => {
        this.settings = response.settings || {};
        this.language = this.settings.language || 'auto';
        resolve();
      });
    });
  } // loadSettings

  /**
   * Get current message information
   */
  async getCurrentMessage() {
    try {
      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      if (tabs.length > 0) {
        const response = await browser.runtime.sendMessage({
          action: 'getMessageInfo',
        });
        if (response && !response.error) {
          const newMessageId = response.message.id;
          console.log('New message ID:', newMessageId);
          console.log('Current message ID:', this.currentMessageId);

          this.currentMessage = response.message;

          // Check if email has changed
          if (this.currentMessageId && this.currentMessageId !== newMessageId) {
            // Email changed, reset stored data only if no analysis is active
            if (!this.storedData?.messageInfo) {
              await this.resetStoredData();
            }
          }

          this.currentMessageId = newMessageId;

          // Only update message info display if no stored analysis is active
          if (!this.storedData?.messageInfo) {
            this.displayMessageInfo();
          }
        }
      }
    } catch (error) {
      console.error('Failed to get current message:', error);
    }
  } // getCurrentMessage

  /**
   * Display message information in the UI
   * @param {Object} messageInfo optional message info to display; defaults to current message
   */
  displayMessageInfo(messageInfo = null) {
    const info = messageInfo || this.currentMessage;
    if (!info) return;

    const fromElement = document.getElementById('message-from');
    const subjectElement = document.getElementById('message-subject');
    const lengthElement = document.getElementById('message-length');

    let fromMessage = info.from;
    if (!fromMessage && info.author) {
      fromMessage = info.author.split('<')[0].trim();
    }
    if (!fromMessage) fromMessage = 'Unknown';

    let subjectMessage = info.subject || 'No subject';
    if (subjectMessage.length > 50) {
      subjectMessage = subjectMessage.substring(0, 50).trim() + '...';
    }
    const lengthMessage = info.length || info.size || '-';

    if (fromElement) fromElement.textContent = fromMessage;
    if (subjectElement) subjectElement.textContent = subjectMessage;
    if (lengthElement) lengthElement.textContent = `${lengthMessage} characters`;
  } // displayMessageInfo

  /**
   * Capture current message information into stored data
   */
  captureMessageInfo() {
    if (!this.currentMessage) return;

    this.storedData = this.storedData || {};

    let subjectMessage = this.currentMessage.subject || 'No subject';
    if (subjectMessage.length > 50) {
      subjectMessage = subjectMessage.substring(0, 50).trim() + '...';
    }

    this.storedData.messageInfo = {
      from: (this.currentMessage.author || 'Unknown').split('<')[0].trim(),
      subject: subjectMessage,
      length: this.currentMessage.size || '-',
    };
    this.saveStoredData();
  } // captureMessageInfo

  /**
   * Initialize the language selector with the current language setting
   */
  initLanguageSelector() {
    const languageSelector = document.getElementById('language-selector');
    if (languageSelector) {
      languageSelector.value = this.language;
    }
  } // initLanguageSelector

  /**
   * Setup event listeners for UI elements
   */
  setupEventListeners() {
    // Language selector
    document.getElementById('language-selector')?.addEventListener('change', (e) => this.handleLanguageChange(e));

    // Analysis buttons
    document.getElementById('analyze-sentiment')?.addEventListener('click', () => this.analyzeSentiment());
    document.getElementById('summarize-message')?.addEventListener('click', () => this.summarizeMessage());
    document.getElementById('extract-tasks')?.addEventListener('click', () => this.extractTasks());
    document.getElementById('generate-reply')?.addEventListener('click', () => this.generateReply());

    // Reply actions
    document.getElementById('copy-reply')?.addEventListener('click', () => this.copyReply());
    document.getElementById('use-reply')?.addEventListener('click', () => this.useReply());

    // Footer actions
    document.getElementById('refresh-analysis')?.addEventListener('click', () => this.refreshAnalysis());
    document.getElementById('reset-analysis')?.addEventListener('click', () => this.resetAnalysis());
    document.getElementById('open-options')?.addEventListener('click', () => this.openOptions());
  } // setupEventListeners

  /**
   * Handle language selector change
   * @param {Event} e change event
   */
  handleLanguageChange(e) {
    this.language = e.target.value;
    this.settings.language = this.language;
    browser.runtime.sendMessage({
      action: 'updateSettings',
      settings: { language: this.language },
    });
  } // handleLanguageChange

  /**
   * Update UI elements based on current state
   */
  updateUI() {
    const statusIndicator = document.getElementById('connection-status');
    const statusDot = statusIndicator?.querySelector('.status-dot');
    const statusText = statusIndicator?.querySelector('.status-text');

    if (statusIndicator && statusDot && statusText) {
      if (!this.settings.apiKey) {
        statusDot.className = 'status-dot error';
        statusText.textContent = 'No API key';
      } else {
        statusDot.className = 'status-dot warning';
        statusText.textContent = 'Ready';
      }
    }
  } // updateUI

  /**
   * Check connection to AI API
   */
  async checkConnection() {
    const statusIndicator = document.getElementById('connection-status');
    const statusDot = statusIndicator?.querySelector('.status-dot');
    const statusText = statusIndicator?.querySelector('.status-text');

    if (!statusIndicator || !statusDot || !statusText) return;

    if (!this.settings.apiKey) {
      statusDot.className = 'status-dot error';
      statusText.textContent = 'No API key';
      return;
    }

    try {
      const response = await browser.runtime.sendMessage({
        action: 'testConnection',
        settings: this.settings,
      });

      if (response.error) {
        statusDot.className = 'status-dot error';
        statusText.textContent = 'Connection failed';
      } else {
        statusDot.className = 'status-dot success';
        statusText.textContent = 'Connected';
      }
    } catch (error) {
      statusDot.className = 'status-dot error';
      statusText.textContent = 'Connection error';
    }
  } // checkConnection

  /**
   * Analyze email sentiment
   */
  async analyzeSentiment() {
    if (!this.currentMessage) {
      this.showStatus('No message to analyze', 'error');
      return;
    }

    await this.resetStoredData();
    this.showStatus('Analyzing sentiment...', 'loading');

    try {
      const response = await browser.runtime.sendMessage({
        action: 'analyzeEmail',
        email: this.currentMessage,
        language: this.language,
      });

      if (response.error) {
        this.showStatus(`Analysis failed: ${response.error}`, 'error');
      } else {
        this.displayAnalysis(response.analysis);
        this.captureMessageInfo();
        this.displayMessageInfo(this.storedData.messageInfo);
        this.showStatus('Analysis complete', 'success');
      }
    } catch (error) {
      this.showStatus(`Analysis failed: ${error.message}`, 'error');
    }
  } // analyzeSentiment

  /**
   * Summarize email
   */
  async summarizeMessage() {
    if (!this.currentMessage) {
      this.showStatus('No message to summarize', 'error');
      return;
    }

    await this.resetStoredData();
    this.showStatus('Summarizing message...', 'loading');
    try {
      const response = await browser.runtime.sendMessage({
        action: 'summarizeEmail',
        email: this.currentMessage,
        language: this.language,
      });

      if (response.error) {
        this.showStatus(`Summarization failed: ${response.error}`, 'error');
      } else {
        this.displaySummary(response.summarization);
        this.captureMessageInfo();
        this.displayMessageInfo(this.storedData.messageInfo);
        this.showStatus('Summary ready', 'success');
      }
    } catch (error) {
      this.showStatus(`Summarization failed: ${error.message}`, 'error');
    }
  } // summarizeMessage

  /**
   * Extract tasks from email
   */
  async extractTasks() {
    if (!this.currentMessage) {
      this.showStatus('No message to analyze', 'error');
      return;
    }

    await this.resetStoredData();
    this.showStatus('Extracting tasks...', 'loading');

    try {
      const response = await browser.runtime.sendMessage({
        action: 'generateResponse',
        email: this.currentMessage,
        intent: 'Extract all action items, tasks, deadlines, and commitments from this email. Format as a clear task list.',
        language: this.language,
      });

      if (response.error) {
        this.showStatus(`Task extraction failed: ${response.error}`, 'error');
      } else {
        this.displayTasks(response.response);
        this.captureMessageInfo();
        this.displayMessageInfo(this.storedData.messageInfo);
        this.showStatus('Tasks extracted', 'success');
      }
    } catch (error) {
      this.showStatus(`Task extraction failed: ${error.message}`, 'error');
    }
  } // extractTasks

  /**
   * Generate reply to email
   */
  async generateReply() {
    if (!this.currentMessage) {
      this.showStatus('No message to reply to', 'error');
      return;
    }

    await this.resetStoredData();
    this.showStatus('Generating reply...', 'loading');

    try {
      const response = await browser.runtime.sendMessage({
        action: 'generateResponse',
        email: this.currentMessage,
        intent: 'Generate a professional and appropriate reply to this email',
        language: this.language,
      });

      if (response.error) {
        this.showStatus(`Reply generation failed: ${response.error}`, 'error');
      } else {
        this.displayReply(response.response);
        this.captureMessageInfo();
        this.displayMessageInfo(this.storedData.messageInfo);
        this.showStatus('Reply ready', 'success');
      }
    } catch (error) {
      this.showStatus(`Reply generation failed: ${error.message}`, 'error');
    }
  } // generateReply

  /**
   * Display analysis results
   */
  displayAnalysis(analysis) {
    try {
      const analysisData = typeof analysis === 'string' ? JSON.parse(analysis) : analysis;

      // Store the analysis
      this.storedData = this.storedData || {};
      this.storedData.analysis = analysisData;
      this.saveStoredData();

      const resultsDiv = document.getElementById('analysis-results');
      const contentDiv = document.getElementById('analysis-content');

      contentDiv.innerHTML = `
        <div class="analysis-item">
          <h4>Sentiment Analysis</h4>
          <p><strong>Sentiment:</strong> <span class="sentiment-${analysisData.sentiment}">${analysisData.sentiment || 'N/A'}</span></p>
          <p><strong>Urgency:</strong> <span class="urgency-${analysisData.urgency}">${analysisData.urgency || 'N/A'}</span></p>
        </div>
        <div class="analysis-item">
          <h4>Content Analysis</h4>
          <p><strong>Topics:</strong> ${analysisData.topics?.join(', ') || 'N/A'}</p>
          <p><strong>Response Type:</strong> ${analysisData.responseType || 'N/A'}</p>
        </div>
        <div class="analysis-item">
          <h4>Action Items</h4>
          <ul>
            ${(analysisData.actionItems || []).map((item) => `<li>${item}</li>`).join('')}
          </ul>
        </div>
      `;

      resultsDiv.style.display = 'block';
    } catch (error) {
      console.error('Error displaying analysis:', error);
      this.showStatus('Error displaying analysis', 'error');
    }
  } // displayAnalysis

  /**
    * Convert markdown text to HTML using a lightweight inline converter.
    * Supports: headings, bold, italic, code blocks, inline code, links,
    * unordered lists, ordered lists, blockquotes, horizontal rules, line breaks.
    * @param {string} md the markdown string to convert
    * @returns {string} the resulting HTML string
    */
  markdownToHtml(md) {
    if (!md) return '';

    let html = md;

    // Normalize line endings
    html = html.replace(/\r\n/g, '\n');

    // Extract fenced code blocks to prevent interference with other conversions
    const codeBlocks = [];
    html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_match, lang, code) => {
      const idx = codeBlocks.length;
      codeBlocks.push(`<pre><code class="language-${lang}">${this._escapeHtml(code.trimEnd())}</code></pre>`);
      return `%%CODEBLOCK_${idx}%%`;
    });

    // Extract inline code to prevent interference with bold/italic conversions
    const inlineCodes = [];
    html = html.replace(/`([^`\n]+)`/g, (_match, code) => {
      const idx = inlineCodes.length;
      inlineCodes.push(`<code>${this._escapeHtml(code)}</code>`);
      return `%%INLINECODE_${idx}%%`;
    });

    // Horizontal rules (must come before headings to avoid conflicts)
    html = html.replace(/^(-{3,}|_{3,}|\*{3,})$/gm, '<hr>');

    // Headings (up to 6 levels)
    html = html.replace(/^######\s+(.+)$/gm, '<h6>$1</h6>');
    html = html.replace(/^#####\s+(.+)$/gm, '<h5>$1</h5>');
    html = html.replace(/^####\s+(.+)$/gm, '<h4>$1</h4>');
    html = html.replace(/^###\s+(.+)$/gm, '<h3>$1</h3>');
    html = html.replace(/^##\s+(.+)$/gm, '<h2>$1</h2>');
    html = html.replace(/^#\s+(.+)$/gm, '<h1>$1</h1>');

    // Blockquotes (single line)
    html = html.replace(/^>\s?(.+)$/gm, '<blockquote>$1</blockquote>');

    // Unordered lists (lines starting with - or * at start of line after trimming)
    html = html.replace(/^[\-\*]\s+(.+)$/gm, '<li>$1</li>');

    // Ordered lists
    html = html.replace(/^\d+\.\s+(.+)$/gm, '<li>$1</li>');

    // Wrap consecutive <li> elements in <ul>
    html = html.replace(/((?:<li>.*<\/li>\n?)+)/g, '<ul>$1</ul>');

    // Bold and italic (must come after inline code placeholders)
    html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

    // Links
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

    // Restore inline code placeholders
    inlineCodes.forEach((code, idx) => {
      html = html.replace(`%%INLINECODE_${idx}%%`, code);
    });

    // Restore fenced code block placeholders
    codeBlocks.forEach((block, idx) => {
      html = html.replace(`%%CODEBLOCK_${idx}%%`, block);
    });

    // Paragraphs: wrap remaining non-empty lines/blocks in <p> tags
    html = html
      .split('\n\n')
      .map((block) => {
        const trimmed = block.trim();
        if (!trimmed) return '';
        // Skip blocks that are already wrapped in HTML tags
        if (/^<(h[1-6]|ul|ol|li|blockquote|pre|hr|div)/i.test(trimmed)) {
          return trimmed;
        }
        return `<p>${trimmed.replace(/\n/g, '<br>')}</p>`;
      })
      .join('\n');

    // Line breaks within paragraphs (single newlines)
    html = html.replace(/  +\n/g, '<br>');

    return html;
  } // markdownToHtml

  /**
    * Escape HTML special characters to prevent XSS.
    * @param {string} str the string to escape
    * @returns {string} the escaped string
    */
  _escapeHtml(str) {
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  } // _escapeHtml

  /**
    * Display summary results
    */
  displaySummary(summary) {
    // Store the summary
    this.storedData = this.storedData || {};
    this.storedData.summary = summary;
    this.saveStoredData();

    const resultsDiv = document.getElementById('analysis-results');
    const contentDiv = document.getElementById('analysis-content');

    const summaryHtml = this.markdownToHtml(summary.text);

    contentDiv.innerHTML = `
      <div class="analysis-item">
        <h4>Message Summary <span id="copy-summary" class="copy-icon" title="Copy to clipboard"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></span></h4>
        <div class="summary-text">${summaryHtml}</div>
      </div>
      <h5>TOKENS Input: ${summary.inputTokens || '-'} | Reasoning: ${summary.reasoningTokens || '-'} | Output: ${summary.outputTokens || '-'} | Total: ${summary.totalTokens || '-'}</h5>
    `;

    // Add click listener for copy icon
    document.getElementById('copy-summary')?.addEventListener('click', () => this.copySummary(summary.text));

    resultsDiv.style.display = 'block';
  } // displaySummary

  /**
   * Display tasks results
   */
  displayTasks(tasks) {
    // Store the tasks
    this.storedData = this.storedData || {};
    this.storedData.tasks = tasks;
    this.saveStoredData();

    const resultsDiv = document.getElementById('analysis-results');
    const contentDiv = document.getElementById('analysis-content');

    contentDiv.innerHTML = `
      <div class="analysis-item">
        <h4>Extracted Tasks</h4>
        <div class="tasks-list">${tasks}</div>
      </div>
    `;

    resultsDiv.style.display = 'block';
  } // displayTasks

  /**
   * Display reply results
   */
  displayReply(reply) {
    // Store the reply
    this.storedData = this.storedData || {};
    this.storedData.reply = reply;
    this.saveStoredData();

    const replySection = document.getElementById('reply-section');
    const replyText = document.getElementById('reply-text');

    if (replyText) {
      replyText.value = reply;
    }

    replySection.style.display = 'block';
  } // displayReply

  /**
   * Copy reply to clipboard
   */
  async copyReply() {
    const replyText = document.getElementById('reply-text');
    if (replyText && replyText.value) {
      try {
        await navigator.clipboard.writeText(replyText.value);
        this.showStatus('Reply copied to clipboard', 'success');
      } catch (error) {
        this.showStatus('Failed to copy reply', 'error');
      }
    }
  } // copyReply

  /**
   * Copy summary to clipboard
   */
  async copySummary(text) {
    if (text) {
      try {
        await navigator.clipboard.writeText(text);
        this.showStatus('Summary copied to clipboard', 'success');
      } catch (error) {
        this.showStatus('Failed to copy summary', 'error');
      }
    }
  } // copySummary

  /**
   * Use reply to compose a new message
   */
  async useReply() {
    const replyText = document.getElementById('reply-text');
    if (replyText && replyText.value && this.currentMessage) {
      try {
        // Try to open a compose window with the reply (Manifest V2 compatible)
        if (typeof browser !== 'undefined' && browser.compose) {
          await browser.compose.beginNew({
            to: this.currentMessage.from.match(/<(.+)>/)?.[1] || this.currentMessage.from,
            subject: `Re: ${this.currentMessage.subject}`,
            body: replyText.value,
          });
        } else {
          // Fallback for older Thunderbird versions
          this.copyReply();
          this.showStatus('Reply copied to clipboard (manual compose required)', 'info');
          return;
        }
        this.showStatus('Reply opened in compose window', 'success');
      } catch (error) {
        console.error('Failed to open compose window:', error);
        this.copyReply();
        this.showStatus('Reply copied to clipboard (manual compose required)', 'info');
      }
    }
  } // useReply

  /**
   * Refresh analysis
   */
  async refreshAnalysis() {
    await this.getCurrentMessage();
    this.showStatus('Message info refreshed', 'success');
  } // refreshAnalysis

  /**
   * Reset analysis
   */
  async resetAnalysis() {
    await this.resetStoredData();
  }

  /**
   * Open options page
   */
  openOptions() {
    browser.runtime.openOptionsPage();
  }

  /**
   * Show status message
   */
  showStatus(message, type = 'info') {
    const statusDiv = document.getElementById('analysis-status');
    if (statusDiv) {
      statusDiv.textContent = message;
      statusDiv.className = `status-message ${type}`;
    }
  }
}

// Initialize popup when DOM is loaded (Manifest V2 compatible)
document.addEventListener('DOMContentLoaded', () => {
  new MessageAnalysisPopup();
});
