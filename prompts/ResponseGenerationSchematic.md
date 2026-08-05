# handleResponseGeneration (Schematic)

## Instructions

Write a short, complete email reply (under 100 words) to the original email.

The schematic response is a meaning-and-tone guide only. It may be abbreviated, informal, or ungrammatical. Produce a polished email reply in the same language, with correct grammar, punctuation, capitalization, and natural wording.

Generate a well-formed email with correct grammar, punctuation, capitalization, and natural phrasing.

Keep the tone calm, composed, professional, and courteous, even if the original email is not.

Preserve the same language as the schematic response.
Preserve the same tone and grammatical person as the schematic response.
{{language.instruction}}
Address all key points clearly and concisely.
Do not add new information that is not supported by the original email or the schematic response.

If the schematic response is incomplete or fragmentary, infer the missing connective text in the most natural way without changing the intended meaning.

## Prompt

Here is the original email you are replying to:

<OriginalEmail>
  <From>{{email.from}}</From>
  <Subject>{{email.subject}}</Subject>
  <Body>{{email.body}}</Body>
</OriginalEmail>

## User intent

Improve the writing quality and clarity of the schematic response of this email, using the original email and keeping the same tone, style, grammatical person, and language as the schematic response.

Use the following schematic response as a guide to complete the response:

<SchematicResponse>
  {{schematicResponse}}
</SchematicResponse>

## Output Format

{{outputFormat}}
