// Thunderbird AI Assistant - Compose Window Content Script (Manifest V2)
// Integrates AI assistance into the email compose window

class ComposeAIAssistant {
  constructor() {
    this.isInitialized = false;
    this.currentTab = null;
    this.aiPanel = null;
    this.suggestionPanel = null;
    this.debounceTimer = null;
    this.init();
  }

  async init() {
    if (this.isInitialized) return;

    try {
      await this.waitForComposeWindow();
      this.createAIInterface();
      this.setupEventListeners();
      this.isInitialized = true;
      console.log('AI Compose Assistant initialized (Manifest V2)');
    } catch (error) {
      console.error('Failed to initialize AI Compose Assistant:', error);
    }
  }

  async waitForComposeWindow() {
    // Wait for the compose window to be fully loaded
    return new Promise((resolve) => {
      const checkInterval = setInterval(() => {
        const editor = document.querySelector('#content-frame, .compose-body, #messageEditor');
        if (editor) {
          clearInterval(checkInterval);
          resolve();
        }
      }, 100);

      // Timeout after 5 seconds
      setTimeout(() => {
        clearInterval(checkInterval);
        resolve();
      }, 5000);
    });
  }

  createAIInterface() {
    // Create AI assistant panel
    this.aiPanel = document.createElement('div');
    this.aiPanel.id = 'ai-assistant-panel';
    this.aiPanel.innerHTML = `
      <div class="ai-header">
        <span>AI Assistant</span>
        <button id="ai-toggle" class="ai-toggle-btn">−</button>
      </div>
      <div class="ai-content">
        <div class="ai-actions">
          <button id="ai-analyze" class="ai-btn" title="Analyze current draft">Analyze</button>
          <button id="ai-complete" class="ai-btn" title="Complete email">Complete</button>
          <button id="ai-improve" class="ai-btn" title="Improve writing">Improve</button>
          <button id="ai-tone" class="ai-btn" title="Adjust tone">Tone</button>
        </div>
        <div id="ai-suggestions" class="ai-suggestions" style="display: none;">
          <div class="suggestions-header">Suggestions:</div>
          <div id="suggestions-list"></div>
        </div>
        <div id="ai-status" class="ai-status"></div>
      </div>
    `;

    // Create floating suggestion panel
    this.suggestionPanel = document.createElement('div');
    this.suggestionPanel.id = 'ai-suggestion-panel';
    this.suggestionPanel.style.display = 'none';
    this.suggestionPanel.innerHTML = `
      <div class="suggestion-content">
        <div id="suggestion-text"></div>
        <div class="suggestion-actions">
          <button id="accept-suggestion" class="ai-btn small">Accept</button>
          <button id="reject-suggestion" class="ai-btn small">Dismiss</button>
        </div>
      </div>
    `;

    // Add panels to the page
    document.body.appendChild(this.aiPanel);
    document.body.appendChild(this.suggestionPanel);

    // Position the AI panel
    this.positionAIPanel();
  }

  positionAIPanel() {
    this.aiPanel.style.position = 'fixed';
    this.aiPanel.style.top = '10px';
    this.aiPanel.style.right = '10px';
    this.aiPanel.style.width = '250px';
    this.aiPanel.style.zIndex = '10000';
  }

  setupEventListeners() {
    // AI Panel toggle
    const toggleBtn = document.getElementById('ai-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => this.toggleAIPanel());
    }

    // AI Action buttons
    document.getElementById('ai-analyze')?.addEventListener('click', () => this.analyzeDraft());
    document.getElementById('ai-complete')?.addEventListener('click', () => this.completeEmail());
    document.getElementById('ai-improve')?.addEventListener('click', () => this.improveWriting());
    document.getElementById('ai-tone')?.addEventListener('click', () => this.adjustTone());

    // Suggestion panel actions
    document.getElementById('accept-suggestion')?.addEventListener('click', () => this.acceptSuggestion());
    document.getElementById('reject-suggestion')?.addEventListener('click', () => this.rejectSuggestion());

    // Monitor text changes for smart suggestions
    this.setupTextMonitoring();
  }

  setupTextMonitoring() {
    const editor = this.getEditor();
    if (editor) {
      // Monitor for text changes
      const observer = new MutationObserver(() => {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
          this.checkForSmartSuggestions();
        }, 1000);
      });

      observer.observe(editor, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }
  }

  getEditor() {
    // Try different selectors for the compose editor
    return document.querySelector('#content-frame, .compose-body, #messageEditor, [contenteditable="true"]');
  }

  /**
   * Extract data from compose page
   * @returns compose page details
   */
  async getComposeDetails() {
    try {
      const response = await browser.runtime.sendMessage({ action: 'getComposeDetails' });
      if (response && !response.error) {
        return response;
      }
    } catch (error) {
      console.error('Failed to get compose details:', error);
    }
    return { subject: '', body: '', to: '' };
  }

  getEmailContent() {
    const editor = this.getEditor();
    if (editor) {
      return editor.innerText || editor.textContent || '';
    }
    return '';
  }

  getSubject() {
    const subjectField = document.querySelector('#msgSubject, input[type="text"][placeholder*="Subject"]');
    return subjectField ? subjectField.value : '';
  }

  getRecipients() {
    const toField = document.querySelector('#addressCol2#1, .address-input[to]');
    return toField ? toField.value : '';
  }

  toggleAIPanel() {
    const content = this.aiPanel.querySelector('.ai-content');
    const toggle = document.getElementById('ai-toggle');

    if (content.style.display === 'none') {
      content.style.display = 'block';
      toggle.textContent = '−';
    } else {
      content.style.display = 'none';
      toggle.textContent = '+';
    }
  }

  async analyzeDraft() {
    this.showStatus('Analyzing draft...', 'loading');

    try {
      const details = await this.getComposeDetails();
      const content = details.body;
      const subject = details.subject;

      if (!content.trim()) {
        this.showStatus('No content to analyze', 'error');
        return { error: 'No content to analyze' };
      }

      // Use Manifest V2 messaging
      const response = await browser.runtime.sendMessage({
        action: 'analyzeEmail',
        email: {
          from: 'me',
          to: details.to,
          subject: subject,
          body: content,
        },
      });
      if (response.error) {
        this.showStatus(`Error: ${response.error}`, 'error');
        return { error: response.error };
      } else {
        this.showAnalysis(response.analysis);
        this.showStatus('Analysis complete', 'success');
        const analysisData = typeof response.analysis === 'string' ? JSON.parse(response.analysis) : response.analysis;
        return { analysis: analysisData };
      }
    } catch (error) {
      this.showStatus(`Analysis failed: ${error.message}`, 'error');
      return { error: error.message };
    }
  }

  async completeEmail() {
    this.showStatus('Generating completion...', 'loading');

    try {
      const details = await this.getComposeDetails();
      const content = details.body;

      if (!content.trim()) {
        this.showStatus('No content to complete', 'error');
        return;
      }

      const response = await browser.runtime.sendMessage({
        action: 'completeEmail',
        partialContent: content,
        context: 'Professional email composition',
      });

      if (response.error) {
        this.showStatus(`Error: ${response.error}`, 'error');
      } else {
        this.showSuggestion(response.completion);
        this.showStatus('Completion ready', 'success');
      }
    } catch (error) {
      this.showStatus(`Completion failed: ${error.message}`, 'error');
    }
  }

  async improveWriting() {
    this.showStatus('Improving writing...', 'loading');

    try {
      const details = await this.getComposeDetails();
      const content = details.body;

      if (!content.trim()) {
        this.showStatus('No content to improve', 'error');
        return;
      }

      const stopIndex = content.indexOf('#STOP#');
      const hasSeparator = stopIndex !== -1;
      const schematicResponse = hasSeparator ? content.substring(0, stopIndex).trim() : undefined;
      const emailBody = hasSeparator ? content.substring(stopIndex + '#STOP#'.length).trim() : content;

      const response = await browser.runtime.sendMessage({
        action: 'generateResponse',
        email: {
          from: 'me',
          to: details.to,
          subject: details.subject,
          body: emailBody,
        },
        ...(hasSeparator && { schematicResponse }),
        intent: 'Improve the writing quality, clarity, and professionalism of this email',
      });

      if (response.error) {
        this.showStatus(`Error: ${response.error}`, 'error');
      } else {
        this.showSuggestion(response.response);
        this.showStatus('Improvement ready', 'success');
      }
    } catch (error) {
      this.showStatus(`Improvement failed: ${error.message}`, 'error');
    }
  }

  async adjustTone() {
    this.showStatus('Adjusting tone...', 'loading');

    try {
      const details = await this.getComposeDetails();
      const content = details.body;

      if (!content.trim()) {
        this.showStatus('No content to adjust', 'error');
        return;
      }

      const response = await browser.runtime.sendMessage({
        action: 'generateResponse',
        email: {
          from: 'me',
          to: details.to,
          subject: details.subject,
          body: content,
        },
        intent: 'Adjust the tone to be more professional and appropriate for business communication',
      });

      if (response.error) {
        this.showStatus(`Error: ${response.error}`, 'error');
      } else {
        this.showSuggestion(response.response);
        this.showStatus('Tone adjustment ready', 'success');
      }
    } catch (error) {
      this.showStatus(`Tone adjustment failed: ${error.message}`, 'error');
    }
  }

  async checkForSmartSuggestions() {
    try {
      const settings = await this.getSettings();
      if (!settings.smartCompose) return;

      const content = this.getEmailContent();
      const lastSentence = this.getLastIncompleteSentence(content);

      if (lastSentence && lastSentence.length > 10) {
        // Could implement smart completion suggestions here
        // For now, we'll skip auto-suggestions to avoid being intrusive
      }
    } catch (error) {
      console.error('Smart suggestions error:', error);
    }
  }

  getLastIncompleteSentence(text) {
    const sentences = text.split(/[.!?]+/);
    return sentences[sentences.length - 1].trim();
  }

  showAnalysis(analysis) {
    try {
      const analysisData = typeof analysis === 'string' ? JSON.parse(analysis) : analysis;

      const suggestionsDiv = document.getElementById('ai-suggestions');
      const suggestionsList = document.getElementById('suggestions-list');

      suggestionsList.innerHTML = `
        <div class="analysis-item">
          <strong>Sentiment:</strong> ${analysisData.sentiment || 'N/A'}
        </div>
        <div class="analysis-item">
          <strong>Urgency:</strong> ${analysisData.urgency || 'N/A'}
        </div>
        <div class="analysis-item">
          <strong>Topics:</strong> ${analysisData.topics?.join(', ') || 'N/A'}
        </div>
        <div class="analysis-item">
          <strong>Response Type:</strong> ${analysisData.responseType || 'N/A'}
        </div>
      `;

      suggestionsDiv.style.display = 'block';
    } catch (error) {
      console.error('Error displaying analysis:', error);
      this.showStatus('Error displaying analysis', 'error');
    }
  }

  showSuggestion(suggestion) {
    const suggestionText = document.getElementById('suggestion-text');
    suggestionText.textContent = suggestion;

    this.suggestionPanel.style.display = 'block';
    this.positionSuggestionPanel();
  }

  positionSuggestionPanel() {
    const editor = this.getEditor();
    if (editor) {
      const rect = editor.getBoundingClientRect();
      this.suggestionPanel.style.position = 'fixed';
      this.suggestionPanel.style.top = `${rect.bottom + 10}px`;
      this.suggestionPanel.style.left = `${rect.left}px`;
      this.suggestionPanel.style.width = `${rect.width}px`;
      this.suggestionPanel.style.zIndex = '10001';
    }
  }

  acceptSuggestion() {
    const suggestionText = document.getElementById('suggestion-text').textContent;
    const editor = this.getEditor();

    if (editor && suggestionText) {
      if (editor.innerText !== undefined) {
        editor.innerText = suggestionText;
      } else {
        editor.textContent = suggestionText;
      }

      this.rejectSuggestion(); // Hide the panel
      this.showStatus('Suggestion applied', 'success');
    }
  }

  rejectSuggestion() {
    this.suggestionPanel.style.display = 'none';
  }

  showStatus(message, type = 'info') {
    const statusDiv = document.getElementById('ai-status');
    statusDiv.textContent = message;
    statusDiv.className = `ai-status ${type}`;

    // Clear status after 3 seconds
    setTimeout(() => {
      if (statusDiv.textContent === message) {
        statusDiv.textContent = '';
        statusDiv.className = 'ai-status';
      }
    }, 3000);
  }

  async getSettings() {
    return new Promise((resolve) => {
      browser.runtime.sendMessage({ action: 'getSettings' }, (response) => {
        resolve(response.settings || {});
      });
    });
  }
}

// Initialize the AI assistant when the page loads (Manifest V2 compatible)
let composeAIAssistant;
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    composeAIAssistant = new ComposeAIAssistant();
  });
} else {
  composeAIAssistant = new ComposeAIAssistant();
}

/**
 * Listen for messages from the background script
 * @param {Object} message message received
 * @param {Object} sender sender of the message
 * @param {Function} sendResponse function to send a response back
 */
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    if (!composeAIAssistant || !composeAIAssistant.isInitialized) {
      console.log('Error: ComposeAIAssistant not initialized yet');
      sendResponse({ error: 'ComposeAIAssistant not initialized yet' });
      return;
    }
    try {
      switch (message.action) {
        case 'analyzeDraft': {
          const result = await composeAIAssistant.analyzeDraft();
          sendResponse(result || { success: true });
          break;
        }
        default:
          sendResponse({ error: 'Unknown action: ' + message.action });
      }
    } catch (error) {
      console.error('Error handling message:', error);
      sendResponse({ error: error?.message ?? String(error) });
    }
  })();
  // keep message channel open for async response
  return true;
});
