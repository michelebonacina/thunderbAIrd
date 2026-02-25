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

    // Settings controls
    document.getElementById('ai-provider')?.addEventListener('change', (e) => this.updateProvider(e.target.value));
    document.getElementById('ai-model')?.addEventListener('change', (e) => this.updateModel(e.target.value));
    document.getElementById('api-key')?.addEventListener('input', (e) => this.updateApiKey(e.target.value));
    document.getElementById('toggle-key-visibility')?.addEventListener('click', () => this.toggleKeyVisibility());

    // Range sliders
    document.getElementById('max-tokens')?.addEventListener('input', (e) => this.updateMaxTokens(e.target.value));
    document.getElementById('temperature')?.addEventListener('input', (e) => this.updateTemperature(e.target.value));

    // Checkboxes
    document.getElementById('auto-analyze')?.addEventListener('change', (e) => this.updateAutoAnalyze(e.target.checked));
    document.getElementById('smart-compose')?.addEventListener('change', (e) => this.updateSmartCompose(e.target.checked));

    // Action buttons
    document.getElementById('save-settings')?.addEventListener('click', () => this.saveSettings());
    document.getElementById('open-options')?.addEventListener('click', () => this.openOptions());
  }

  updateUI() {
    // Update provider and model
    const providerSelect = document.getElementById('ai-provider');
    const modelSelect = document.getElementById('ai-model');

    if (providerSelect) providerSelect.value = this.settings.aiProvider || 'openai';
    if (modelSelect) modelSelect.value = this.settings.model || 'gpt-5-nano-2025-08-07';

    // Update API key
    const apiKeyInput = document.getElementById('api-key');
    if (apiKeyInput) {
      apiKeyInput.value = this.settings.apiKey || '';
    }

    // Update range sliders
    const maxTokensSlider = document.getElementById('max-tokens');
    const maxTokensValue = document.getElementById('max-tokens-value');
    if (maxTokensSlider && maxTokensValue) {
      maxTokensSlider.value = this.settings.maxTokens || 500;
      maxTokensValue.textContent = this.settings.maxTokens || 500;
    }

    const temperatureSlider = document.getElementById('temperature');
    const temperatureValue = document.getElementById('temperature-value');
    if (temperatureSlider && temperatureValue) {
      temperatureSlider.value = this.settings.temperature || 0.7;
      temperatureValue.textContent = this.settings.temperature || 0.7;
    }

    // Update checkboxes
    const autoAnalyzeCheckbox = document.getElementById('auto-analyze');
    const smartComposeCheckbox = document.getElementById('smart-compose');

    if (autoAnalyzeCheckbox) autoAnalyzeCheckbox.checked = this.settings.autoAnalyze !== false;
    if (smartComposeCheckbox) smartComposeCheckbox.checked = this.settings.smartCompose !== false;

    // Update model options based on provider
    this.updateModelOptions(this.settings.aiProvider || 'openai');
  }

  updateModelOptions(provider) {
    const modelSelect = document.getElementById('ai-model');
    if (!modelSelect) return;

    // Clear existing options
    modelSelect.innerHTML = '';

    // Add provider-specific models
    const models = {
      // In the models object, add:
      ollama: [
        { value: 'llama2', text: 'Llama 2' },
        { value: 'codellama', text: 'Code Llama' },
        { value: 'mistral', text: 'Mistral' },
        { value: 'vicuna', text: 'Vicuna' },
        { value: 'neural-chat', text: 'Neural Chat' },
      ],
      openai: [
        { value: 'gpt-5-nano-2025-08-07', text: 'GPT-5 nano' },
        { value: 'gpt-5-mini-2025-08-07', text: 'GPT-5 mini' },
        { value: 'gpt-5.1-2025-11-13', text: 'GPT-5.1' },
      ],
      anthropic: [
        { value: 'claude-3-sonnet-20240229', text: 'Claude 3 Sonnet' },
        { value: 'claude-3-opus-20240229', text: 'Claude 3 Opus' },
      ],
      google: [
        { value: 'gemini-pro', text: 'Gemini Pro' },
        { value: 'gemini-pro-vision', text: 'Gemini Pro Vision' },
      ],
    };

    const providerModels = models[provider] || models.openai;
    providerModels.forEach((model) => {
      const option = document.createElement('option');
      option.value = model.value;
      option.textContent = model.text;
      modelSelect.appendChild(option);
    });

    // Set current model if available
    if (this.settings.model && providerModels.some((m) => m.value === this.settings.model)) {
      modelSelect.value = this.settings.model;
    }
  }

  updateProvider(provider) {
    this.settings.aiProvider = provider;
    this.updateModelOptions(provider);
  }

  updateModel(model) {
    this.settings.model = model;
  }

  updateApiKey(apiKey) {
    this.settings.apiKey = apiKey;
  }

  updateMaxTokens(value) {
    this.settings.maxTokens = parseInt(value);
    const valueDisplay = document.getElementById('max-tokens-value');
    if (valueDisplay) valueDisplay.textContent = value;
  }

  updateTemperature(value) {
    this.settings.temperature = parseFloat(value);
    const valueDisplay = document.getElementById('temperature-value');
    if (valueDisplay) valueDisplay.textContent = value;
  }

  updateAutoAnalyze(checked) {
    this.settings.autoAnalyze = checked;
  }

  updateSmartCompose(checked) {
    this.settings.smartCompose = checked;
  }

  toggleKeyVisibility() {
    const apiKeyInput = document.getElementById('api-key');
    const toggleButton = document.getElementById('toggle-key-visibility');

    if (apiKeyInput && toggleButton) {
      if (apiKeyInput.type === 'password') {
        apiKeyInput.type = 'text';
        toggleButton.textContent = '🙈';
      } else {
        apiKeyInput.type = 'password';
        toggleButton.textContent = '👁️';
      }
    }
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

  async saveSettings() {
    try {
      const response = await browser.runtime.sendMessage({
        action: 'updateSettings',
        settings: this.settings,
      });

      if (response.error) {
        this.showStatus(`Failed to save settings: ${response.error}`, 'error');
      } else {
        this.showStatus('Settings saved successfully', 'success');
        this.checkConnection();
      }
    } catch (error) {
      this.showStatus(`Failed to save settings: ${error.message}`, 'error');
    }
  }

  async checkConnection() {
    const statusIndicator = document.getElementById('connection-status');
    const statusDot = statusIndicator?.querySelector('.status-dot');
    const statusText = statusIndicator?.querySelector('.status-text');

    if (!statusIndicator || !statusDot || !statusText) return;

    // Check if API key is configured
    if (!this.settings.apiKey) {
      statusDot.className = 'status-dot error';
      statusText.textContent = 'No API key';
      return;
    }

    // Test API connection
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

  openOptions() {
    browser.runtime.openOptionsPage();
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
