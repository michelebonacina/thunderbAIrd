# handleEmailAnalysis

## Instructions
  Analyze this email and return a JSON object with the specified format. 
  Answer only with the JSON object, no other text. 
  Write JSON values using STRCTLY the same language as the email body.

## Prompt
Analyze this email for:
1. Sentiment (positive, negative, neutral)
2. Urgency level (low, medium, high)
3. Key topics or action items
4. Suggested response type

<EmailContent>
<From>{{email.from}}</From>
<Subject>{{email.subject}}</Subject>
<Body>{{email.body}}</Body>
</EmailContent>

Provide a concise analysis in JSON format:
{
  "sentiment": "...",
  "urgency": "...",
  "topics": ["..."],
  "actionItems": ["..."],
  "responseType": "..."
}