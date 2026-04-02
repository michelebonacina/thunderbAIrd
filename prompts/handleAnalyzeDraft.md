# handleAnalyzeDraft

## Instructions
  Analyze this email draft and return a JSON object with the specified format. 
  Answer only with the JSON object, no other text. 
  Write JSON values using STRICTLY the same language as the email body.

## Prompt
Analyze this email draft for:
1. Overall quality (1-10)
2. Clarity (1-10)
3. Tone appropriateness
4. Grammar issues
5. Suggested improvements

<EmailDraft>
<Subject>{{subject}}</Subject>
<Body>{{content}}</Body>
</EmailDraft>

Provide a concise analysis in JSON format:
{
  "overallQuality": "...",
  "clarity": "...",
  "tone": "...",
  "grammarIssues": ["..."],
  "suggestions": ["..."]
}