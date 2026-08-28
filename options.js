// Thunderbird AI Assistant - Options Page Script
// Handles the options page functionality

const APP_VERSION = '1.0.0';

class OptionsManager {
  constructor() {
    this.settings = {};
    this.defaultSettings = {
      aiProvider: 'openai',
      apiKey: '',
      customUrl: '',
      model: 'gpt-5-nano-2025-08-07',
      maxTokens: 500,
      temperature: 0.7,
      language: 'auto',
      autoAnalyze: false,
      smartCompose: false,
      autoReply: false,
      taskExtraction: false,
      sentimentAnalysis: false,
      debugMode: false,
    };
    this.providers = [];
    this.providersWithManualUrl = [];
    this.providerUrls = {};
    this.init();
  }

  async init() {
    try {
      await this.loadProviders();
      await this.loadSettings();
      this.setupEventListeners();
      await this.updateUI();
      this.isInitialized = true;
    } catch (error) {
      console.error('Failed to initialize options (V2):', error);
      this.showStatus('Failed to initialize options', 'error');
    }
  }

  async loadProviders() {
    return new Promise((resolve) => {
      browser.runtime.sendMessage({ action: 'getProviders' }, (response) => {
        if (response && response.providers) {
          this.providers = response.providers;
          // Build providersWithManualUrl and providerUrls from providers data
          this.providersWithManualUrl = this.providers.filter((p) => p.manualUrl).map((p) => p.value);
          this.providerUrls = {};
          this.providers.forEach((p) => {
            if (p.baseUrl) {
              this.providerUrls[p.value] = p.baseUrl;
            }
          });
        }
        resolve();
      });
    });
  }

  async loadSettings() {
    return new Promise((resolve) => {
      browser.runtime.sendMessage({ action: 'getSettings' }, (response) => {
        this.settings = this.getSanitizedSettings({ ...this.defaultSettings, ...(response.settings || {}) });
        resolve();
      });
    });
  }

  /**
   * Sanitizes settings by removing properties that shouldn't be saved
   * @param {*} settings settings to be sanitized
   * @returns sanitized settings
   */
  getSanitizedSettings(settings) {
    const sanitized = { ...settings };

    if (sanitized.aiProvider === 'openrouter') {
      sanitized.customUrl = null;
    }

    return sanitized;
  }

  /**
   * Gets the effective custom URL based on the current provider
   * @param {string} provider - The provider to check (defaults to current provider)
   * @returns {string|null} The custom URL or null if not applicable
   */
  getEffectiveCustomUrl(provider = this.settings.aiProvider) {
    return provider === 'openrouter' ? null : this.settings.customUrl;
  }

  /**
   * Gets the settings object ready for saving
   * @returns {Object} The settings object with sensitive data removed
   */
  getSettingsForSave() {
    return this.getSanitizedSettings(this.settings);
  }

  syncCustomUrlInput() {
    const customUrlInput = document.getElementById('custom-url-input');
    if (customUrlInput) {
      customUrlInput.value = this.settings.customUrl || '';
    }
  }

  setupEventListeners() {
    // Provider and model
    document.getElementById('provider-select')?.addEventListener('change', (e) => this.updateProvider(e.target.value));
    document.getElementById('model-select')?.addEventListener('change', (e) => this.updateModel(e.target.value));

    // Custom URL
    document.getElementById('custom-url-input')?.addEventListener('input', (e) => this.updateCustomUrl(e.target.value));
    document.getElementById('reload-models')?.addEventListener('click', () => this.reloadModels());

    // API key
    document.getElementById('api-key-input')?.addEventListener('input', (e) => this.updateApiKey(e.target.value));
    document.getElementById('toggle-key-visibility')?.addEventListener('click', () => this.toggleKeyVisibility());
    document.getElementById('test-api-key')?.addEventListener('click', () => this.testApiKey());

    // Range sliders
    document.getElementById('max-tokens-slider')?.addEventListener('input', (e) => this.updateMaxTokens(e.target.value));
    document.getElementById('temperature-slider')?.addEventListener('input', (e) => this.updateTemperature(e.target.value));

    // Language
    document.getElementById('language-select')?.addEventListener('change', (e) => this.updateLanguage(e.target.value));

    // Feature toggles
    document.getElementById('auto-analyze-toggle')?.addEventListener('change', (e) => this.updateAutoAnalyze(e.target.checked));
    document.getElementById('smart-compose-toggle')?.addEventListener('change', (e) => this.updateSmartCompose(e.target.checked));
    document.getElementById('auto-reply-toggle')?.addEventListener('change', (e) => this.updateAutoReply(e.target.checked));
    document.getElementById('task-extraction-toggle')?.addEventListener('change', (e) => this.updateTaskExtraction(e.target.checked));
    document.getElementById('sentiment-analysis-toggle')?.addEventListener('change', (e) => this.updateSentimentAnalysis(e.target.checked));
    document.getElementById('debug-mode-toggle')?.addEventListener('change', (e) => this.updateDebugMode(e.target.checked));

    // Action buttons
    document.getElementById('save-settings')?.addEventListener('click', () => this.saveSettings());
    document.getElementById('reset-settings')?.addEventListener('click', () => this.resetSettings());
    document.getElementById('export-settings')?.addEventListener('click', () => this.exportSettings());
    document.getElementById('import-settings')?.addEventListener('click', () => this.importSettings());

    // Help and feedback
    document.getElementById('api-key-help')?.addEventListener('click', (e) => {
      e.preventDefault();
      this.showApiKeyHelp();
    });
    document.getElementById('help-link')?.addEventListener('click', (e) => {
      e.preventDefault();
      this.openHelp();
    });
    document.getElementById('feedback-link')?.addEventListener('click', (e) => {
      e.preventDefault();
      this.sendFeedback();
    });

    // Modal
    document.getElementById('close-api-modal')?.addEventListener('click', () => this.closeApiKeyModal());
    document.getElementById('api-key-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'api-key-modal') {
        this.closeApiKeyModal();
      }
    });
  }

  async updateUI() {
    // Populate provider select dynamically
    const providerSelect = document.getElementById('provider-select');
    const modelSelect = document.getElementById('model-select');

    if (providerSelect) {
      // Clear existing options
      providerSelect.innerHTML = '';

      // Add providers from AIService
      const providerLabels = {
        ollama: 'Ollama (Local)',
        unsloth: 'Unsloth (Local)',
        openai: 'OpenAI',
        openrouter: 'OpenRouter',
        anthropic: 'Anthropic',
        google: 'Google AI',
      };

      this.providers.forEach((provider) => {
        const option = document.createElement('option');
        option.value = provider.value;
        option.textContent = providerLabels[provider.value] || provider.value;
        providerSelect.appendChild(option);
      });

      providerSelect.value = this.settings.aiProvider;
      await this.updateModelOptions(this.settings.aiProvider);
    }

    if (modelSelect) {
      modelSelect.value = this.settings.model;
    }

    // Update API key
    const apiKeyInput = document.getElementById('api-key-input');
    if (apiKeyInput) {
      apiKeyInput.value = this.settings.apiKey || '';
    }

    // Update custom URL
    this.syncCustomUrlInput();
    this.updateCustomUrlVisibility(this.settings.aiProvider);

    // Update range sliders
    const maxTokensSlider = document.getElementById('max-tokens-slider');
    const maxTokensDisplay = document.getElementById('max-tokens-display');
    if (maxTokensSlider && maxTokensDisplay) {
      maxTokensSlider.value = this.settings.maxTokens;
      maxTokensDisplay.textContent = this.settings.maxTokens;
    }

    const temperatureSlider = document.getElementById('temperature-slider');
    const temperatureDisplay = document.getElementById('temperature-display');
    if (temperatureSlider && temperatureDisplay) {
      temperatureSlider.value = this.settings.temperature;
      temperatureDisplay.textContent = this.settings.temperature;
    }

    // Update language
    const languageSelect = document.getElementById('language-select');
    if (languageSelect) {
      languageSelect.value = this.settings.language;
    }

    // Update feature toggles
    const toggles = [
      'auto-analyze-toggle',
      'smart-compose-toggle',
      'auto-reply-toggle',
      'task-extraction-toggle',
      'sentiment-analysis-toggle',
      'debug-mode-toggle',
    ];

    toggles.forEach((toggleId) => {
      const toggle = document.getElementById(toggleId);
      if (toggle) {
        const settingName = toggleId.replace('-toggle', '').replace(/-([a-z])/g, (match, letter) => letter.toUpperCase());
        toggle.checked = this.settings[settingName];
      }
    });

    // Update footer version
    const footerVersion = document.getElementById('app-version');
    if (footerVersion) {
      footerVersion.textContent = `Thunderbird AI Assistant v${APP_VERSION}`;
    }

    // Show development section only for pre-release versions
    const devSection = document.getElementById('development-section');
    if (devSection) {
      devSection.style.display = APP_VERSION.endsWith('-pre') ? 'block' : 'none';
    }
  }

  async updateModelOptions(provider) {
    const modelSelect = document.getElementById('model-select');
    if (!modelSelect) return;

    // Clear existing options
    modelSelect.innerHTML = '';

    // Providers that need dynamic model fetching
    const dynamicProviders = ['ollama', 'unsloth', 'openrouter', 'openai'];
    let providerModels = [];

    if (dynamicProviders.includes(provider)) {
      // Show loading state while fetching
      const loadingOption = document.createElement('option');
      loadingOption.value = '';
      loadingOption.textContent = 'Loading models...';
      loadingOption.disabled = true;
      modelSelect.appendChild(loadingOption);

      try {
        const response = await browser.runtime.sendMessage({
          action: 'getAIModels',
          provider: provider,
          apiKey: this.settings.apiKey,
          customUrl: this.getEffectiveCustomUrl(provider),
        });

        if (response.error) {
          throw new Error(response.error);
        }

        providerModels = response.models;
        modelSelect.innerHTML = '';
      } catch (error) {
        console.warn(`Failed to fetch ${provider} models:`, error);
        providerModels = [{ value: 'error', text: 'Error loading models' }];
        modelSelect.innerHTML = '';
      }
    } else {
      // Use static model list for other providers
      const models = {
        openai: [
          { value: 'gpt-5-nano-2025-08-07', text: 'GPT-5 nano' },
          { value: 'gpt-5-mini-2025-08-07', text: 'GPT-5 mini' },
          { value: 'gpt-5.1-2025-11-13', text: 'GPT-5.1' },
        ],
        anthropic: [
          { value: 'claude-haiku-4-5-20251001', text: 'Claude Haiku 4.5' },
          { value: 'claude-sonnet-4-6', text: 'Claude Sonnet 4.6' },
        ],
        google: [
          { value: 'gemini-pro', text: 'Gemini Pro' },
          { value: 'gemini-pro-vision', text: 'Gemini Pro Vision' },
        ],
      };
      providerModels = models[provider] || models.openai;
    }

    providerModels.forEach((model) => {
      const option = document.createElement('option');
      option.value = model.value;
      option.textContent = model.text;
      option.setAttribute('data-provider', provider);
      modelSelect.appendChild(option);
    });

    // Set current model if available
    if (this.settings.model && providerModels.some((m) => m.value === this.settings.model)) {
      modelSelect.value = this.settings.model;
    } else {
      // Set first model as default
      modelSelect.value = providerModels[0].value;
      this.settings.model = providerModels[0].value;
    }
  }

  /**
   * Updates the provider and handles related UI changes
   * @param {string} provider - The selected provider
   */
  async updateProvider(provider) {
    this.settings.aiProvider = provider;

    if (provider === 'openrouter') {
      this.settings.customUrl = null;
      this.syncCustomUrlInput();
    } else if (this.providersWithManualUrl.includes(provider)) {
      // reset to the provider default base URL so the suggested custom URL is always correct
      this.settings.customUrl = this.providerUrls[provider] || '';
      this.syncCustomUrlInput();
    }

    this.updateCustomUrlVisibility(provider);
    await this.updateModelOptions(provider);
  }

  /**
   * Updates the model selection based on the current provider
   * @param {string} provider - The current provider
   */
  updateModel(model) {
    this.settings.model = model;
  }

  /**
   * Updates the API key in settings
   * @param {*} apiKey - The API key to update
   */
  updateApiKey(apiKey) {
    this.settings.apiKey = apiKey;
  }

  /**
   * Updates the custom URL in settings
   * @param {string} url - The custom URL to update
   */
  updateCustomUrl(url) {
    if (this.settings.aiProvider === 'openrouter') {
      this.settings.customUrl = null;
      this.syncCustomUrlInput();
      return;
    }

    this.settings.customUrl = url;
  }

  /**
   * Updates the visibility of the custom URL input based on the selected provider
   * @param {*} provider - The provider to check
   */
  updateCustomUrlVisibility(provider) {
    const customUrlGroup = document.getElementById('custom-url-group');
    const customUrlInput = document.getElementById('custom-url-input');
    if (customUrlGroup) {
      const show = this.providersWithManualUrl.includes(provider);
      customUrlGroup.style.display = show ? 'block' : 'none';
      if (show && customUrlInput && !this.settings.customUrl) {
        customUrlInput.value = this.providerUrls[provider] || '';
        this.settings.customUrl = customUrlInput.value;
      }

      if (!show && customUrlInput) {
        customUrlInput.value = '';
      }
    }
  }

  async reloadModels() {
    const provider = this.settings.aiProvider;
    if (!this.providersWithManualUrl.includes(provider)) {
      return;
    }

    const modelSelect = document.getElementById('model-select');
    const reloadButton = document.getElementById('reload-models');
    if (!modelSelect) return;

    if (reloadButton) {
      reloadButton.disabled = true;
      reloadButton.textContent = '...';
    }

    try {
      const response = await browser.runtime.sendMessage({
        action: 'getAIModels',
        provider: provider,
        apiKey: this.settings.apiKey,
        customUrl: this.getEffectiveCustomUrl(provider),
      });

      if (response.error) {
        throw new Error(response.error);
      }

      const models = response.models;
      modelSelect.innerHTML = '';
      models.forEach((model) => {
        const option = document.createElement('option');
        option.value = model.value;
        option.textContent = model.text;
        option.setAttribute('data-provider', provider);
        modelSelect.appendChild(option);
      });

      if (models.length > 0) {
        modelSelect.value = models[0].value;
        this.settings.model = models[0].value;
      }
    } catch (error) {
      console.warn('Failed to reload models:', error);
      const errorOption = document.createElement('option');
      errorOption.value = 'error';
      errorOption.textContent = 'Error loading models';
      modelSelect.innerHTML = '';
      modelSelect.appendChild(errorOption);
    } finally {
      if (reloadButton) {
        reloadButton.disabled = false;
        reloadButton.textContent = 'Fetch Models';
      }
    }
  }

  updateMaxTokens(value) {
    this.settings.maxTokens = parseInt(value);
    const display = document.getElementById('max-tokens-display');
    if (display) display.textContent = value;
  }

  updateTemperature(value) {
    this.settings.temperature = parseFloat(value);
    const display = document.getElementById('temperature-display');
    if (display) display.textContent = value;
  }

  updateLanguage(language) {
    this.settings.language = language;
  }

  updateAutoAnalyze(checked) {
    this.settings.autoAnalyze = checked;
  }

  updateSmartCompose(checked) {
    this.settings.smartCompose = checked;
  }

  updateAutoReply(checked) {
    this.settings.autoReply = checked;
  }

  updateTaskExtraction(checked) {
    this.settings.taskExtraction = checked;
  }

  updateSentimentAnalysis(checked) {
    this.settings.sentimentAnalysis = checked;
  }

  updateDebugMode(checked) {
    this.settings.debugMode = checked;
  }

  toggleKeyVisibility() {
    const apiKeyInput = document.getElementById('api-key-input');
    const toggleButton = document.getElementById('toggle-key-visibility');

    if (apiKeyInput && toggleButton) {
      if (apiKeyInput.type === 'password') {
        apiKeyInput.type = 'text';
        toggleButton.textContent = 'Hide';
      } else {
        apiKeyInput.type = 'password';
        toggleButton.textContent = 'Show';
      }
    }
  }

  async testApiKey() {
    const testResult = document.getElementById('api-test-result');
    const testButton = document.getElementById('test-api-key');

    if (!testResult || !testButton) return;

    // Show loading state
    testButton.disabled = true;
    testButton.textContent = 'Testing...';
    testResult.style.display = 'block';
    testResult.className = 'api-test-result loading';
    testResult.textContent = 'Testing API connection...';

    try {
      const response = await browser.runtime.sendMessage({
        action: 'testConnection',
        settings: this.getSettingsForSave(),
      });

      if (response.error) {
        testResult.className = 'api-test-result error';
        testResult.textContent = `Connection failed: ${response.error}`;
      } else {
        testResult.className = 'api-test-result success';
        testResult.textContent = 'API connection successful!';
      }
    } catch (error) {
      testResult.className = 'api-test-result error';
      testResult.textContent = `Connection failed: ${error.message}`;
    } finally {
      testButton.disabled = false;
      testButton.textContent = 'Test';
    }
  }

  async saveSettings() {
    const saveButton = document.getElementById('save-settings');
    if (saveButton) {
      saveButton.disabled = true;
      saveButton.textContent = 'Saving...';
    }

    try {
      const response = await browser.runtime.sendMessage({
        action: 'updateSettings',
        settings: this.getSettingsForSave(),
      });

      if (response.error) {
        this.showStatus(`Failed to save settings: ${response.error}`, 'error');
      } else {
        this.showStatus('Settings saved successfully!', 'success');
      }
    } catch (error) {
      this.showStatus(`Failed to save settings: ${error.message}`, 'error');
    } finally {
      if (saveButton) {
        saveButton.disabled = false;
        saveButton.textContent = 'Save Settings';
      }
    }
  }

  async resetSettings() {
    if (confirm('Are you sure you want to reset all settings to their default values? This will also clear your API key.')) {
      this.settings = this.getSanitizedSettings({ ...this.defaultSettings });
      this.updateUI();
      this.showStatus('Settings reset to defaults', 'info');
    }
  }

  exportSettings() {
    const exportData = {
      version: APP_VERSION,
      manifestVersion: 2,
      timestamp: new Date().toISOString(),
      settings: { ...this.getSettingsForSave(), apiKey: '' }, // Don't export API key
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'thunderbird-ai-assistant-settings-v2.json';
    a.click();
    URL.revokeObjectURL(url);

    this.showStatus('Settings exported', 'success');
  }

  importSettings() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';

    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const importData = JSON.parse(event.target.result);

          if (importData.settings) {
            // Don't import API key for security
            const importedSettings = { ...importData.settings, apiKey: this.settings.apiKey };
            this.settings = this.getSanitizedSettings({ ...this.defaultSettings, ...importedSettings });
            this.updateUI();
            this.showStatus('Settings imported successfully', 'success');
          } else {
            this.showStatus('Invalid settings file', 'error');
          }
        } catch (error) {
          this.showStatus('Failed to import settings: Invalid JSON', 'error');
        }
      };

      reader.readAsText(file);
    };

    input.click();
  }

  showApiKeyHelp() {
    const modal = document.getElementById('api-key-modal');
    if (modal) {
      modal.style.display = 'block';
    }
  }

  closeApiKeyModal() {
    const modal = document.getElementById('api-key-modal');
    if (modal) {
      modal.style.display = 'none';
    }
  }

  openHelp() {
    window.open('https://github.com/yourusername/thunderbird-ai-assistant/blob/main/README.md', '_blank');
  }

  sendFeedback() {
    window.open('https://github.com/yourusername/thunderbird-ai-assistant/issues', '_blank');
  }

  showStatus(message, type = 'info') {
    const statusDiv = document.getElementById('settings-status');
    if (statusDiv) {
      statusDiv.textContent = message;
      statusDiv.className = `status-message ${type}`;

      // Clear status after 5 seconds
      setTimeout(() => {
        if (statusDiv.textContent === message) {
          statusDiv.textContent = '';
          statusDiv.className = 'status-message';
        }
      }, 5000);
    }
  }
}

// Initialize options when DOM is loaded (Manifest V2 compatible)
document.addEventListener('DOMContentLoaded', () => {
  new OptionsManager();
});
