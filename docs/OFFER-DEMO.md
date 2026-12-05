# Synthetic TCS gift demo

1. Start the backend and mobile app using the README instructions.
2. Select **Check a message → Demo: fake TCS offer** (French: **Démo : fausse offre TCS**).
3. Read the synthetic example, then select **Evaluate in team tests**.
4. Enter the locally configured `TEAM_LIBRARY_TOKEN` in the private team library.
5. Review the prefilled synthetic example and consent to saving it.
6. Save it, then separately consent to sending its sanitized text to Public AI and select **Evaluate this example**.

The result comes from the configured model. HIGH appears red; other verdicts retain their corresponding colors. No verdict is forced, and the model may return a different assessment on another run. This flow creates no public community report or public analysis record. It contributes only to private test-library statistics; delete the example and results after rehearsal if desired.

This is a **synthetic text demonstration**, not an OCR test of the original TCS screenshot. The payment, 30-minute deadline and request for a card security code/SMS code were deliberately added and were absent from that screenshot. The `.example` address is displayed as plain text and is never visited. Do not present these additions as evidence found in the original sample.

Validated locally on 2026-12-05: the real Apertus call returned HIGH, the browser displayed red, and no public analysis/report request was made for the synthetic demo. The classification instructions explicitly cover prize/gift and booking scams, ambiguous offers and normal payment requests, without forcing results for particular samples.

After user authorization, the five original screenshots were reassessed twice each using local OCR and the private test library, then temporary test records were deleted. Both Instagram prize screenshots, the upper gift-email screenshot, and the WhatsApp booking screenshot returned HIGH on both runs. The lower gift-email screenshot alone returned MEDIUM on both runs. This small, selected set is not an accuracy benchmark. An additional real browser check through the mobile web image-preparation flow confirmed HIGH/red for the first Instagram screenshot and MEDIUM/amber for the lower gift screenshot. No community reports were submitted. These two ordinary browser analyses retain the normal sanitized analysis metadata, unlike private-library evaluations.
