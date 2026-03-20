// Thunderbird AI Assistant - Compose Popup Script (Manifest V2)
// Handles the compose window popup interface

class ComposePopup {
  constructor() {
    this.settings = {};
    this.isInitialized = false;
    this.init();
  }

  async init() {
    try {
      await this.loadSettings();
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
        resolve();
      });
    });
  }

  setupEventListeners() {
    // Quick action buttons
    document.getElementById('quick-analyze')?.addEventListener('click', () => this.quickAnalyze());
    document.getElementById('quick-complete')?.addEventListener('click', () => this.quickComplete());
    document.getElementById('quick-improve')?.addEventListener('click', () => this.quickImprove());
    document.getElementById('quick-tone')?.addEventListener('click', () => this.quickAdjustTone());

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

    try {
      // Get current compose tab (Manifest V2 style)
      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      if (tabs.length === 0) {
        this.showStatus('No compose window found', 'error');
        return;
      }

      // Send message to content script
      const response = await browser.tabs.sendMessage(tabs[0].id, {
        action: 'analyzeDraft',
      });

      if (response && response.error) {
        this.showStatus(`Analysis failed: ${response.error}`, 'error');
      } else {
        this.showStatus('Analysis complete', 'success');
      }
    } catch (error) {
      this.showStatus(`Analysis failed: ${error.message}`, 'error');
    }
  }

  async quickComplete() {
    this.showStatus('Completing email...', 'loading');

    try {
      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      if (tabs.length === 0) {
        this.showStatus('No compose window found', 'error');
        return;
      }

      const response = await browser.tabs.sendMessage(tabs[0].id, {
        action: 'completeEmail',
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

      const response = await browser.tabs.sendMessage(tabs[0].id, {
        action: 'improveWriting',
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

      const response = await browser.tabs.sendMessage(tabs[0].id, {
        action: 'adjustTone',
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

      // Clear status after 3 seconds
      setTimeout(() => {
        if (statusDiv.textContent === message) {
          statusDiv.textContent = '';
          statusDiv.className = 'status-message';
        }
      }, 3000);
    }
  }
}

// Initialize popup when DOM is loaded (Manifest V2 compatible)
document.addEventListener('DOMContentLoaded', () => {
  new ComposePopup();
});
