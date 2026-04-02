# handleResponseGeneration (Schematic)

## Instructions
    Write a short, complete reply to the following email. 
    Keep the tone calm, composed and appropriate even if the original is not. Be professional and courteous.
    Match the provided schematic response tone, style, grammatical person, and language exactly.

    Address all key points clearly and concisely.
    Write the response using STRCTLY the same language as the provided schematic response.
    Format the response as {{outputFormat}}.

## Prompt
    Here is the original email you are replying to:
  
    <OriginalEmail>
      <From>{{email.from}}</From>
      <Subject>{{email.subject}}</Subject>
      <Body>{{email.body}}</Body>
    </OriginalEmail>

    User's intent: {{intent}}

    Use the following schematic response as a guide to complete the response. 

    <SchematicResponse>
      {{schematicResponse}}
    </SchematicResponse>

    Do not add or remove any information, only improve and correct the language and complete the sentences of the schematic response with the information on the original email.
    
