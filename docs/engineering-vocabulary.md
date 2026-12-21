# Engineering vocabulary for NutriXcel

What should a private food checker prove? Three questions point to different kinds of evidence.

| Question | Engineering term | Evidence to inspect |
| --- | --- | --- |
| Does a recipe service need a family's medical history? | Data minimization | Fields in the actual request and the export preview |
| Can a service response change what the app is allowed to do? | Trust boundary | Server configuration and validation of returned data |
| What happens when the label cannot be read? | Selective prediction | An explicit “insufficient data” result and tests for missed warnings |

Start with data minimization. The browser already has the profile and the rules. Moving the comparison there removes the need for a profile field in every extraction request.

## Ten terms, ranked by their effect on the design

The [threat model](security.md) traces these decisions through the code.

| Rank and term | Meaning | Where it applies | Question for a reviewer |
| --- | --- | --- | --- |
| 1. [Data minimization](https://www.w3.org/TR/privacy-principles/) | Limit what you collect, keep or transfer to what the task needs. | The [client](../src/lib/client-api.ts) builds a dish request from the name, servings, optional notes and consent. | Can you show the outgoing fields with a fictional allergy selected? |
| 2. [Trust boundary](https://community.owasp.org/Threat_Modeling_Process) | A trust boundary marks where assumptions about data or authority change. | The server receives the original photo. The AI service receives a re-encoded image. | At which step could the original photo metadata still be read? |
| 3. [Opt-in](https://www.w3.org/TR/privacy-principles/) | An extra use of data starts only after a person chooses it. | Saving a profile and sending an image are independent choices. | If I turn saving on and cancel the photo preview, what reaches the server? |
| 4. [Origin](https://www.rfc-editor.org/rfc/rfc6454.html#section-4) | For an HTTPS page, the scheme, host and port identify its origin. | Different project paths on one host can share [browser storage](https://html.spec.whatwg.org/multipage/webstorage.html). | Which other apps could read a saved profile on this host? |
| 5. [Allowlist validation](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html) | Accept only the fields and values covered by an explicit rule. | The [dish schema](../src/lib/ai/schemas.ts) rejects extra request fields. A permitted note is still free text. | Can you show a rejected extra field and a valid note that still needs human review? |
| 6. [Selective prediction](https://proceedings.mlr.press/v97/geifman19a.html) | A system can abstain from giving a verdict when evidence is insufficient. | The [label checker](../src/lib/medical/label-scanner.ts) has an `insufficient_data` outcome. | What happens if the text has no usable ingredients, or the user chose no criteria? |
| 7. [Recall](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.recall_score.html) | Recall is the fraction of expected positives that a check detects. | The [evaluation](../evaluation/measure.ts) counts missed alerts separately from extra alerts. | Which expected warnings were missed, and what counted as a positive? |
| 8. [Provenance](https://www.w3.org/TR/prov-overview/) | Provenance records how a result was produced and where it came from. | A dish result carries `sourceMode` and `providerLabel`. | Can you distinguish an exact fallback recipe from a live answer after the provider fails? |
| 9. [Rate limiting](https://www.rfc-editor.org/rfc/rfc6585.html#section-4) | A service caps how many requests it accepts in a time window. | Each [route limiter](../src/lib/server/api.ts) counts work in one process. | What happens to the total budget when two instances handle traffic? |
| 10. [HTTP `no-store`](https://www.rfc-editor.org/rfc/rfc9111.html#section-5.2.2.5) | This response directive tells HTTP caches to discard the request and response. | API responses carry the directive. A downloaded PNG is outside its scope. | Which copies remain after a browser reset? |

## What transfers from neighboring fields

**Machine learning evaluation** supplies selective prediction and recall. Count cases where the system declines to answer, then inspect the warnings it missed. NutriXcel uses rules for label checks. A hand-written test set cannot establish performance on unfamiliar packaging or estimate clinical risk.

**Archival science** uses [provenance](https://dictionary.archivists.org/entry/provenance.html) to preserve a record’s context. Keep the source of a recipe visible when it changes. A source label alone cannot reconstruct all edits, identify the exact package revision or prove the recipe is accurate.

One easily missed issue is inference. An ingredient name can suggest a dietary restriction even after the app removes the reason for a substitution. The person sharing it needs to see the final text.

## A testable project goal

Compare ingredients with a household profile on the device. Ask separately before saving a profile or sending a specific lookup. Validate data at each trust boundary, show where results came from, and measure missed warnings and abstentions separately.
