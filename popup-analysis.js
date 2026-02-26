// Thunderbird AI Assistant - Message Analysis Popup Script (Manifest V2)
// Handles the message analysis popup interface

class MessageAnalysisPopup {
  constructor() {
    this.settings = {};
    this.currentMessage = null;
    this.currentMessageId = null;
    this.isInitialized = false;
    this.init();
  }

  async init() {
    try {
      await this.loadSettings();
      await this.loadStoredData();
      await this.getCurrentMessage();
      this.setupEventListeners();
      this.updateUI();
      this.checkConnection();
      this.isInitialized = true;
    } catch (error) {
      console.error('Failed to initialize message analysis popup (V2):', error);
      this.showStatus('Initialization failed', 'error');
    }
  }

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
      }
    } catch (error) {
      console.error('Failed to load stored data:', error);
      this.storedData = {};
    }
  }

  async saveStoredData() {
    try {
      await browser.storage.local.set({ popupAnalysisData: this.storedData });
    } catch (error) {
      console.error('Failed to save stored data:', error);
    }
  }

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

    this.showStatus('Analysis reset', 'info');
  }

  async loadSettings() {
    return new Promise((resolve) => {
      browser.runtime.sendMessage({ action: 'getSettings' }, (response) => {
        this.settings = response.settings || {};
        resolve();
      });
    });
  }

  async getCurrentMessage() {
    try {
      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      if (tabs.length > 0) {
        const response = await browser.runtime.sendMessage({
          action: 'getMessageInfo',
        });
        if (response && !response.error) {
          const newMessageId = response.message.id;

          // Check if email has changed
          if (this.currentMessageId && this.currentMessageId !== newMessageId) {
            // Email changed, reset stored data
            await this.resetStoredData();
          }

          this.currentMessage = response.message;
          this.currentMessageId = newMessageId;
          this.displayMessageInfo();
        }
      }
    } catch (error) {
      console.error('Failed to get current message:', error);
    }
  }

  displayMessageInfo() {
    if (!this.currentMessage) return;
    const fromElement = document.getElementById('message-from');
    const subjectElement = document.getElementById('message-subject');
    const lengthElement = document.getElementById('message-length');

    const fromMessage = (this.currentMessage.author || 'Unknown').split('<')[0].trim();
    let subjectMessage = this.currentMessage.subject || 'No subject';
    if (subjectMessage.length > 50) {
      subjectMessage = subjectMessage.substring(0, 50).trim() + '...';
    }
    const lengthMessage = this.currentMessage.size || '-';

    if (fromElement) fromElement.textContent = fromMessage;
    if (subjectElement) subjectElement.textContent = subjectMessage;
    if (lengthElement) lengthElement.textContent = `${lengthMessage} characters`;
  }

  setupEventListeners() {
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
  }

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
  }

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
  }

  async analyzeSentiment() {
    if (!this.currentMessage) {
      this.showStatus('No message to analyze', 'error');
      return;
    }

    this.showStatus('Analyzing sentiment...', 'loading');

    try {
      const response = await browser.runtime.sendMessage({
        action: 'analyzeEmail',
        email: this.currentMessage,
      });

      if (response.error) {
        this.showStatus(`Analysis failed: ${response.error}`, 'error');
      } else {
        this.displayAnalysis(response.analysis);
        this.showStatus('Analysis complete', 'success');
      }
    } catch (error) {
      this.showStatus(`Analysis failed: ${error.message}`, 'error');
    }
  }

  async summarizeMessage() {
    if (!this.currentMessage) {
      this.showStatus('No message to summarize', 'error');
      return;
    }

    this.showStatus('Summarizing message...', 'loading');
    try {
      const response = await browser.runtime.sendMessage({
        action: 'summarizeEmail',
        email: this.currentMessage,
      });

      if (response.error) {
        this.showStatus(`Summarization failed: ${response.error}`, 'error');
      } else {
        this.displaySummary(response.summarization);
        this.showStatus('Summary ready', 'success');
      }
    } catch (error) {
      this.showStatus(`Summarization failed: ${error.message}`, 'error');
    }
  }

  async extractTasks() {
    if (!this.currentMessage) {
      this.showStatus('No message to analyze', 'error');
      return;
    }

    this.showStatus('Extracting tasks...', 'loading');

    try {
      const response = await browser.runtime.sendMessage({
        action: 'generateResponse',
        email: this.currentMessage,
        intent: 'Extract all action items, tasks, deadlines, and commitments from this email. Format as a clear task list.',
      });

      if (response.error) {
        this.showStatus(`Task extraction failed: ${response.error}`, 'error');
      } else {
        this.displayTasks(response.response);
        this.showStatus('Tasks extracted', 'success');
      }
    } catch (error) {
      this.showStatus(`Task extraction failed: ${error.message}`, 'error');
    }
  }

  async generateReply() {
    if (!this.currentMessage) {
      this.showStatus('No message to reply to', 'error');
      return;
    }

    this.showStatus('Generating reply...', 'loading');

    try {
      const response = await browser.runtime.sendMessage({
        action: 'generateResponse',
        email: this.currentMessage,
        intent: 'Generate a professional and appropriate reply to this email',
      });

      if (response.error) {
        this.showStatus(`Reply generation failed: ${response.error}`, 'error');
      } else {
        this.displayReply(response.response);
        this.showStatus('Reply ready', 'success');
      }
    } catch (error) {
      this.showStatus(`Reply generation failed: ${error.message}`, 'error');
    }
  }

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
  }

  displaySummary(summary) {
    // Store the summary
    this.storedData = this.storedData || {};
    this.storedData.summary = summary;
    this.saveStoredData();

    const resultsDiv = document.getElementById('analysis-results');
    const contentDiv = document.getElementById('analysis-content');

    contentDiv.innerHTML = `
      <div class="analysis-item">
        <h4>Message Summary</h4>
        <div class="summary-text">${summary.text}</div>
      </div>
      <h5>TOKENS Input: ${summary.inputTokens || '-'} | Reasoning: ${summary.reasoningTokens || '-'} | Output: ${summary.outputTokens || '-'} | Total: ${summary.totalTokens || '-'}</h5>
    `;

    resultsDiv.style.display = 'block';
  }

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
  }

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
  }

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
  }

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
  }

  async refreshAnalysis() {
    await this.getCurrentMessage();
    this.showStatus('Message info refreshed', 'success');
  }

  async resetAnalysis() {
    await this.resetStoredData();
  }

  openOptions() {
    browser.runtime.openOptionsPage();
  }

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
