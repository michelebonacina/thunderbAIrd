# handleEmailSummarization

## Instructions
    Summarise this email and return a short description. 
    Answer only with the description, no other text. 
    {{language.instruction}}

## Prompt
    Summarise the following email in third person (referring to both sender and recipient) in no more than 50 words. 
    Ignore greetings, pleasantries, and closing formulas. 
    Focus only on key information and required actions. 
    If needed you can use bullets points to be more concise. 
    {{language.instruction}}

    <EmailBody>
    {{email.body}}
    </EmailBody>