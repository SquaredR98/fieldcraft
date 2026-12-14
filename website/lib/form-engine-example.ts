/** The schema printed on /form-engine, "a complete, working form": a test loads it in the engine. */
export const formEngineExample = `{
  "id": "project-enquiry",
  "version": "1.0.0",
  "title": "Project enquiry",
  "submitAction": { "type": "callback" },
  "sections": [
    {
      "id": "contact",
      "title": "Get in touch",
      "questions": [
        { "id": "name",  "type": "short_text", "label": "Name", "required": true },
        { "id": "email", "type": "email",      "label": "Email", "required": true },
        {
          "id": "budget",
          "type": "single_select",
          "label": "Budget",
          "options": [
            { "value": "small", "label": "Under $5k" },
            { "value": "large", "label": "$5k+" }
          ]
        },
        {
          "id": "details",
          "type": "long_text",
          "label": "Tell us more",
          "showIf": { "field": "budget", "operator": "eq", "value": "large" }
        }
      ]
    }
  ]
}`;
