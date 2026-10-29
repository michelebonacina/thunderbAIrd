// Thunderbird AI Assistant - Compose Popup Script
// Handles the compose window popup interface

class ComposePopup {
  constructor() {
    this.settings = {};
    this.isInitialized = false;
    this.language = 'auto';
    this.init();
  }

  async init() {
    try {
      await this.loadSettings();
      this.initLanguageSelector();
      this.setupEventListeners();
      this.updateUI();
      this.checkConnection();
      this.isInitialized = true;
    } catch (error) {
      console.error('Failed to initialize compose popup (V2):', error);
      this.showStatus('Initialization failed', 'error');
    }
  }

  async loadSettings() {
    return new Promise((resolve) => {
      browser.runtime.sendMessage({ action: 'getSettings' }, (response) => {
        this.settings = response.settings || {};
        this.language = this.settings.language || 'auto';
        resolve();
      });
    });
  }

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

  setupEventListeners() {
    // Language selector
    document.getElementById('language-selector')?.addEventListener('change', (e) => this.handleLanguageChange(e));

    // Quick action buttons
    document.getElementById('quick-analyze')?.addEventListener('click', () => this.quickAnalyze());
    document.getElementById('quick-complete')?.addEventListener('click', () => this.quickComplete());
    document.getElementById('quick-improve')?.addEventListener('click', () => this.quickImprove());
    document.getElementById('quick-tone')?.addEventListener('click', () => this.quickAdjustTone());

    // Header action buttons
    document.getElementById('refresh-analysis')?.addEventListener('click', () => this.quickAnalyze());
    document.getElementById('reset-analysis')?.addEventListener('click', () => this.resetAnalysis());
    document.getElementById('open-options')?.addEventListener('click', () => browser.runtime.openOptionsPage());

    // Checkboxes
    document.getElementById('auto-analyze')?.addEventListener('change', (e) => this.updateAutoAnalyze(e.target.checked));
    document.getElementById('smart-compose')?.addEventListener('change', (e) => this.updateSmartCompose(e.target.checked));
  }

  updateUI() {
    // Update checkboxes
    const autoAnalyzeCheckbox = document.getElementById('auto-analyze');
    const smartComposeCheckbox = document.getElementById('smart-compose');

    if (autoAnalyzeCheckbox) autoAnalyzeCheckbox.checked = this.settings.autoAnalyze !== false;
    if (smartComposeCheckbox) smartComposeCheckbox.checked = this.settings.smartCompose !== false;

    // Update connection status indicator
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
  }

  updateAutoAnalyze(checked) {
    this.settings.autoAnalyze = checked;
  }

  updateSmartCompose(checked) {
    this.settings.smartCompose = checked;
  }

  async quickAnalyze() {
    this.showStatus('Analyzing draft...', 'loading');
    this.resetAnalysis();

    try {
      // Get current compose tab (Manifest V2 style)
      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      if (tabs.length === 0) {
        this.showStatus('No compose window found', 'error');
        return;
      }

      // Let the background script resolve the compose window and run the analysis
      const response = await browser.runtime.sendMessage({
        action: 'composeAnalyze',
        tabId: tabs[0].id,
        language: this.language,
      });

      if (response && response.error) {
        this.showStatus(`Analysis failed: ${response.error}`, 'error');
      } else {
        this.showStatus('Analysis complete', 'success');
        if (response && response.analysis) {
          const analysisData = typeof response.analysis === 'string' ? JSON.parse(response.analysis) : response.analysis;
          this.showAnalysis(analysisData);
        }
      }
    } catch (error) {
      this.showStatus(`Analysis failed: ${error.message}`, 'error');
    }
  }

  showAnalysis(analysis) {
    const resultsSection = document.getElementById('analysis-results');
    const contentDiv = document.getElementById('analysis-content');
    if (!resultsSection || !contentDiv) return;

    const sentiment = analysis.sentiment || 'N/A';
    const urgency = analysis.urgency || 'N/A';
    const topics = Array.isArray(analysis.topics) ? analysis.topics : [];
    const actionItems = Array.isArray(analysis.actionItems) ? analysis.actionItems : [];
    const responseType = analysis.responseType || 'N/A';

    const sentimentClass = `sentiment-${sentiment.toLowerCase()}`;
    const urgencyClass = `urgency-${urgency.toLowerCase()}`;

    const topicsHtml = topics.length ? `<ul>${topics.map((t) => `<li>${t}</li>`).join('')}</ul>` : '<p>N/A</p>';

    const actionItemsHtml = actionItems.length ? `<ul>${actionItems.map((a) => `<li>${a}</li>`).join('')}</ul>` : '<p>N/A</p>';

    contentDiv.innerHTML = `
      <div class="analysis-item">
        <h4>Sentiment</h4>
        <p class="${sentimentClass}">${sentiment}</p>
      </div>
      <div class="analysis-item">
        <h4>Urgency</h4>
        <p class="${urgencyClass}">${urgency}</p>
      </div>
      <div class="analysis-item">
        <h4>Topics</h4>
        ${topicsHtml}
      </div>
      <div class="analysis-item">
        <h4>Action Items</h4>
        ${actionItemsHtml}
      </div>
      <div class="analysis-item">
        <h4>Response Type</h4>
        <p>${responseType}</p>
      </div>
    `;

    resultsSection.style.display = 'block';
  }

  resetAnalysis() {
    const resultsSection = document.getElementById('analysis-results');
    const contentDiv = document.getElementById('analysis-content');
    if (resultsSection) resultsSection.style.display = 'none';
    if (contentDiv) contentDiv.innerHTML = '';
  }

  async quickComplete() {
    this.showStatus('Completing email...', 'loading');

    try {
      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      if (tabs.length === 0) {
        this.showStatus('No compose window found', 'error');
        return;
      }

      const response = await browser.runtime.sendMessage({
        action: 'composeComplete',
        tabId: tabs[0].id,
        language: this.language,
      });

      if (response && response.error) {
        this.showStatus(`Completion failed: ${response.error}`, 'error');
      } else {
        this.showStatus('Completion ready', 'success');
      }
    } catch (error) {
      this.showStatus(`Completion failed: ${error.message}`, 'error');
    }
  }

  async quickImprove() {
    this.showStatus('Improving writing...', 'loading');

    try {
      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      if (tabs.length === 0) {
        this.showStatus('No compose window found', 'error');
        return;
      }

      const response = await browser.runtime.sendMessage({
        action: 'composeImprove',
        tabId: tabs[0].id,
        language: this.language,
      });

      if (response && response.error) {
        this.showStatus(`Improvement failed: ${response.error}`, 'error');
      } else {
        this.showStatus('Improvement ready', 'success');
      }
    } catch (error) {
      this.showStatus(`Improvement failed: ${error.message}`, 'error');
    }
  }

  async quickAdjustTone() {
    this.showStatus('Adjusting tone...', 'loading');

    try {
      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      if (tabs.length === 0) {
        this.showStatus('No compose window found', 'error');
        return;
      }

      const response = await browser.runtime.sendMessage({
        action: 'composeTone',
        tabId: tabs[0].id,
        language: this.language,
      });

      if (response && response.error) {
        this.showStatus(`Tone adjustment failed: ${response.error}`, 'error');
      } else {
        this.showStatus('Tone adjustment ready', 'success');
      }
    } catch (error) {
      this.showStatus(`Tone adjustment failed: ${error.message}`, 'error');
    }
  }

  showStatus(message, type = 'info') {
    const statusDiv = document.getElementById('status-message');
    if (statusDiv) {
      statusDiv.textContent = message;
      statusDiv.className = `status-message ${type}`;

      // Only auto-clear non-loading statuses after 3 seconds
      if (type !== 'loading') {
        setTimeout(() => {
          if (statusDiv.textContent === message) {
            statusDiv.textContent = '';
            statusDiv.className = 'status-message';
          }
        }, 3000);
      }
    }
  }
}

// Initialize popup when DOM is loaded (Manifest V2 compatible)
document.addEventListener('DOMContentLoaded', () => {
  new ComposePopup();
});
