# handleResponseGeneration

## Instructions
    Write a short, complete reply to the following email. 
    Keep the tone calm, composed and appropriate even if the original is not. Be professional and courteous.
    Match the original email's tone, style, grammatical person, and language exactly.

    Address all key points clearly and concisely.
    Write the response using STRCTLY the same language as the original email body.
    Format the response as {{outputFormat}}.

## Prompt
    Here is the original email you are replying to:
  
    <OriginalEmail>
      <From>{{email.from}}</From>
      <Subject>{{email.subject}}</Subject>
      <Body>{{email.body}}</Body>
    </OriginalEmail>

    User's intent: {{intent}}


    Generate a professional email response based on the original email and user's intent.

