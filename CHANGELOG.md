# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Unsloth local API provider support
- Response language selector for multi-language AI output
- Markdown rendering for email summaries
- Dynamic model list fetching for OpenAI and OpenRouter
- External prompt templates loaded from markdown files
- Detailed output format instructions and word limits for AI responses
- Development section in options page
- OpenRouter AI provider support
- AI compose handlers: email completion, writing improvement, tone adjustment
- Schematic response support for structured email generation
- Compose details retrieval with inline analysis display
- Copy to clipboard for message summaries
- Connection status indicator and connection check
- Initial release with Ollama local AI support and dynamic installed model fetching
- Multi-provider architecture: OpenAI, Anthropic, Google AI
- Email analysis: sentiment, urgency, topics, action items
- Email summarization
- Connection testing with status feedback
- Options page for provider configuration
- Compose and message display popups

### Changed

- Strip HTML from email body before sending to AI
- AI features disabled by default
- Extract `APP_VERSION` constant and make footer dynamic
- Removed floating suggestion panel in compose window
- Moved action buttons from footer to header in popup UIs
- Centralized connection status management
- Replaced Chrome-specific APIs with generic browser APIs for compatibility

### Fixed

- Fix compose actions (analyze, complete, improve, tone) failing in reply windows with "Receiving end does not exist" by routing them through the background script and the compose API instead of compose script messaging
- Reset custom URL when switching AI providers
- Keep message info consistent with stored analysis
- Prevent auto-clear of loading status messages
- Handle plain text and HTML format for AI response insertion
- Anthropic integration, connection test and message summarize

### Removed

- Manifest V2 branding from codebase
- AI provider settings from compose popup
- Debug console logs from response generation

### Security
