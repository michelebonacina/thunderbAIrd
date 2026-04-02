# handleEmailSummarization

## Instructions
    Summarise this email and return a short description. 
    Answer only with the description, no other text. 
    Write the description using STRCTLY the same language as the email body.

## Prompt
    Summarise the following email in third person (referring to both sender and recipient) in no more than 50 words. 
    Ignore greetings, pleasantries, and closing formulas. 
    Focus only on key information and required actions. 
    If needed you can use bullets points to be more concise. 
    You have to STRICTLY use the same language used in the mail message. 

    <EmailBody>
    {{email.body}}
    </EmailBody>