# Thunderbird AI Assistant (Manifest V2)

A powerful Mozilla Thunderbird Add-On that integrates AI support for email analysis and composition using Manifest V2. This extension helps users analyze incoming emails and compose intelligent responses using advanced AI models.

## Features

### 📧 Email Analysis

- **Sentiment Analysis**: Determine the emotional tone of emails (positive, negative, neutral)
- **Urgency Detection**: Identify priority levels (low, medium, high)
- **Topic Extraction**: Automatically identify key topics and subjects
- **Action Item Detection**: Extract tasks and commitments from emails
- **Smart Summarization**: Get concise summaries of long email threads

### ✍️ Smart Composition

- **AI-Powered Writing**: Generate professional email responses
- **Tone Adjustment**: Modify email tone (formal, casual, friendly, etc.)
- **Writing Improvement**: Enhance clarity, grammar, and style
- **Auto-Completion**: Complete partial email drafts intelligently
- **Smart Suggestions**: Get context-aware suggestions while typing

### 🤖 AI Provider Support

- **Ollama**: Run AI models locally (Llama 2, Mistral, CodeLlama, etc.)
- **OpenAI**: GPT-5 nano, GPT-4, GPT-5.1
- **Anthropic**: Claude 3 Sonnet, Claude 3 Opus
- **Google AI**: Gemini Pro, Gemini Pro Vision

### ⚙️ Customization

- **Model Selection**: Choose the AI model that fits your needs
- **Token Limits**: Control response length and costs
- **Temperature Settings**: Adjust creativity vs. determinism
- **Language Support**: Multi-language response generation
- **Feature Toggles**: Enable/disable specific features

## Manifest V2 Compatibility

This version uses Manifest V2 for compatibility with older Thunderbird versions:

- **Thunderbird 78+**: Full compatibility
- **Legacy Support**: Works with older Thunderbird versions
- **Background Scripts**: Uses persistent background scripts
- **Traditional Messaging**: Standard Chrome extension messaging API

## Installation

### Prerequisites

- Mozilla Thunderbird 78 or later
- API key from your preferred AI provider (or Ollama for local AI)

### Steps

1. Download the latest release from the [Releases](https://github.com/yourusername/thunderbird-ai-assistant/releases) page
2. Open Thunderbird
3. Go to **Tools** → **Add-ons and Themes**
4. Click the gear icon and select **Install Add-on From File**
5. Select the downloaded `.xpi` file
6. Restart Thunderbird

### Development Installation

1. Clone this repository:
   ```bash
   git clone https://github.com/yourusername/thunderbird-ai-assistant.git
   cd thunderbird-ai-assistant
   ```
2. Open Thunderbird
3. Go to **Tools** → **Developer Tools** → **Debug Add-ons**
4. Click **Load Temporary Add-on**
5. Select the `manifest.json` file from the repository

## Configuration

### 1. Get an API Key or Set Up Local AI

#### Ollama (Local AI - Recommended for Privacy)

Ollama allows you to run AI models locally on your machine, providing complete privacy and no API costs.

##### Installing Ollama

1. Visit [Ollama.ai](https://ollama.ai/) and download the installer for your OS
2. **Windows**: Run the installer and follow the prompts
3. **macOS**: Run `brew install ollama` or use the installer
4. **Linux**: Run `curl -fsSL https://ollama.ai/install.sh | sh`

##### Starting Ollama

1. Start the Ollama service:
   ```bash
   ollama serve
   ```
2. The service runs on `http://localhost:11434` by default

##### Downloading Models

Download the models you want to use:

```bash
# Recommended models for email tasks
ollama pull llama2           # General purpose, good balance
ollama pull mistral          # Fast and efficient
ollama pull llama2:13b       # Better quality, more resources
ollama pull codellama        # Good for technical emails
ollama pull neural-chat      # Optimized for conversations
ollama pull starling-lm      # Good for instruction following
```

##### Verifying Ollama Installation

Test that Ollama is working:

```bash
# Check if service is running
curl http://localhost:11434/api/tags

# Test a model
ollama run llama2 "Hello, how are you?"
```

##### Ollama System Requirements

| Model       | RAM Required | Disk Space |
| ----------- | ------------ | ---------- |
| llama2 (7B) | 8GB          | 4GB        |
| llama2:13b  | 16GB         | 8GB        |
| mistral     | 8GB          | 4GB        |
| codellama   | 8GB          | 4GB        |

#### OpenAI

1. Visit [OpenAI Platform](https://platform.openai.com/api-keys)
2. Create a new API key
3. Copy the key for use in the extension

#### Anthropic

1. Visit [Anthropic Console](https://console.anthropic.com/)
2. Generate an API key
3. Copy the key for use in the extension

#### Google AI

1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create an API key
3. Copy the key for use in the extension

### 2. Configure the Extension

1. Open Thunderbird
2. Click the AI Assistant icon in the toolbar
3. Select **Options**
4. Configure your settings:
   - Choose your AI provider (Ollama, OpenAI, Anthropic, or Google AI)
   - For Ollama:
     - Set the Ollama URL (default: `http://localhost:11434`)
     - Select your preferred model from the dropdown
   - For cloud providers:
     - Enter your API key
     - Select your preferred model
   - Adjust token limits and temperature
   - Enable/disable features as needed

### 3. Test the Connection

- Click the **Test** button in the options page
- Verify that the API connection is working
- For Ollama, ensure the service is running before testing
- Check for any error messages

## Usage

### Analyzing Emails

1. Open any email in Thunderbird
2. Click the **AI Analysis** button in the message toolbar
3. Choose from:
   - **Analyze**: Full sentiment, urgency, and topic analysis
   - **Summarize**: Get a concise summary
   - **Extract Tasks**: Identify action items
   - **Generate Reply**: Create a suggested response

### Composing Emails

1. Start a new email or reply
2. Click the **AI Assistant** button in the compose toolbar
3. Use quick actions:
   - **Analyze Draft**: Check your current draft
   - **Complete**: Finish partial emails
   - **Improve**: Enhance writing quality
   - **Tone**: Adjust email tone

### Settings and Preferences

Access the options page to:

- Change AI providers and models
- Adjust response parameters
- Enable/disable features
- Import/export settings
- View privacy information

## API Usage and Costs

### Ollama (Local)

- **No API costs**: All processing is done locally
- **Privacy**: Your data never leaves your machine
- **Speed**: Depends on your hardware (GPU recommended)
- **Resource Usage**: Monitor RAM and CPU usage

### Token Usage (Cloud Providers)

The extension uses tokens based on:

- Email content length
- Response length settings
- Model efficiency

### Cost Optimization

- Use Ollama for unlimited free local processing
- Set appropriate token limits for cloud providers
- Use smaller models for simple tasks
- Enable auto-analyze only when needed
- Monitor usage in your AI provider dashboard

### Privacy

- **Ollama**: Complete privacy - all processing is local
- **Cloud Providers**: Email content is sent to your chosen AI provider
- No data is stored on external servers (except by cloud providers)
- API keys are stored locally in Thunderbird
- Check your provider's privacy policy for details

## Development

### Project Structure (Manifest V2)

```
thunderbird-ai-assistant/
├── manifest.json           # Extension manifest (Manifest V2)
├── background.js           # Background script for AI API calls
├── content-compose.js      # Compose window integration
├── content-message.js      # Message display integration
├── popup.html              # Compose popup UI
├── popup-analysis.html     # Message analysis popup UI
├── options.html            # Settings page
├── popup.js                # Compose popup logic
├── popup-analysis.js       # Analysis popup logic
├── options.js              # Settings page logic
├── popup.css               # Popup styles
├── content-compose.css     # Compose window styles
├── content-message.css     # Message window styles
├── options.css             # Settings page styles
├── icons/                  # Extension icons
└── README.md               # This file
```

### Manifest V2 Specific Features

- **Background Scripts**: Uses `background.scripts` instead of service workers
- **Traditional Permissions**: Standard `permissions` array
- **Legacy Messaging**: Chrome extension messaging API
- **Applications Block**: Thunderbird-specific configuration

### Building the Extension

1. Make sure all files are in the same directory
2. Create the required icon files (16px, 32px, 48px, 128px)
3. Test with Thunderbird's developer tools
4. Package as `.xpi` for distribution

### Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly with Manifest V2
5. Submit a pull request

## Troubleshooting

### Common Issues

#### Extension Not Loading

- Ensure Thunderbird version 78+
- Check manifest.json syntax for V2
- Verify all required files are present
- Check browser console for errors

#### Ollama Connection Failed

- Verify Ollama is running: `ollama serve`
- Check the URL is correct (default: `http://localhost:11434`)
- Ensure the selected model is downloaded: `ollama list`
- Check firewall settings aren't blocking localhost
- Try accessing `http://localhost:11434/api/tags` in a browser

#### Ollama Model Not Found

- List available models: `ollama list`
- Download the required model: `ollama pull <model-name>`
- Restart the extension after downloading new models
- Check for typos in the model name

#### Ollama Slow Response

- Consider using a smaller model (e.g., `mistral` instead of `llama2:13b`)
- Ensure you have enough RAM available
- Close other resource-intensive applications
- Consider using a GPU for faster inference

#### API Connection Failed (Cloud Providers)

- Verify API key is correct
- Check internet connection
- Confirm API provider service is operational
- Check token limits and billing

#### Buttons Not Appearing

- Restart Thunderbird after installation
- Check if extension is enabled
- Verify toolbar customization settings
- Check content script injection

#### Slow Response Times

- Reduce token limits
- Try faster AI models
- Check network connectivity
- Consider provider rate limits

### Debug Mode

Enable debug mode in options to:

- See detailed error messages
- Monitor API calls
- Track performance metrics
- View console logs

## Manifest V2 vs V3 Differences

| Feature       | Manifest V2                      | Manifest V3                        |
| ------------- | -------------------------------- | ---------------------------------- |
| Background    | `background.scripts`             | `background.service_worker`        |
| Permissions   | `permissions` array              | `permissions` + `host_permissions` |
| Messaging     | Standard Chrome API              | Chrome extension API v3            |
| Resources     | `web_accessible_resources` array | `web_accessible_resources` object  |
| Compatibility | Thunderbird 78+                  | Thunderbird 115+                   |

## AI Provider Comparison

| Provider  | Privacy    | Cost        | Speed    | Quality   | Offline |
| --------- | ---------- | ----------- | -------- | --------- | ------- |
| Ollama    | ⭐⭐⭐⭐⭐ | Free        | Varies\* | Good      | ✅      |
| OpenAI    | ⭐⭐⭐     | Pay-per-use | Fast     | Excellent | ❌      |
| Anthropic | ⭐⭐⭐     | Pay-per-use | Fast     | Excellent | ❌      |
| Google AI | ⭐⭐⭐     | Pay-per-use | Fast     | Very Good | ❌      |

\*Ollama speed depends on your hardware (GPU recommended for best performance)

## Security Considerations

### API Key Protection

- Never share your API keys
- Use environment variables for development
- Regularly rotate API keys
- Monitor usage for unusual activity

### Data Privacy

- Use Ollama for maximum privacy (all processing is local)
- Review AI provider privacy policies for cloud services
- Be cautious with sensitive information
- Consider using on-premise solutions for confidential data

## Changelog

### Version 1.0.0 (Manifest V2)

- Initial Manifest V2 release
- Support for Ollama, OpenAI, Anthropic, and Google AI
- Email analysis and composition features
- Comprehensive settings panel
- Dark theme support
- Legacy Thunderbird compatibility

## Support

### Documentation

- [GitHub Wiki](https://github.com/yourusername/thunderbird-ai-assistant/wiki)
- [FAQ](https://github.com/yourusername/thunderbird-ai-assistant/discussions/categories/q-a)

### Community

- [GitHub Discussions](https://github.com/yourusername/thunderbird-ai-assistant/discussions)
- [Issues and Bug Reports](https://github.com/yourusername/thunderbird-ai-assistant/issues)

### Contact

- Create an issue on GitHub for bugs
- Use discussions for questions and suggestions
- Check existing issues before creating new ones

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- Mozilla Thunderbird Extension Documentation
- Ollama for local AI capabilities
- OpenAI, Anthropic, and Google for their AI platforms
- The open-source community for inspiration and feedback
- Manifest V2 compatibility contributors

---

**Note**: This extension supports both local AI (via Ollama) and cloud-based AI services. For maximum privacy and zero API costs, we recommend using Ollama. Cloud services require an active internet connection and API keys, with usage costs based on your provider's pricing. This Manifest V2 version ensures compatibility with older Thunderbird versions.
