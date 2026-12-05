package ch.tcs.cyberguard.ocr;

import ch.tcs.cyberguard.analysis.ContentSanitizer;
import ch.tcs.cyberguard.analysis.AnalysisDtos.Language;
import io.swagger.v3.oas.annotations.Operation;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/** Stateless preparation: no AI client, persistence service or original indicators are retained. */
@RestController
@RequestMapping("/api/prepare")
public class ImagePreparationController {
    private final OcrService ocr;
    private final ContentSanitizer sanitizer;
    public ImagePreparationController(OcrService ocr,ContentSanitizer sanitizer) {
        this.ocr=ocr;this.sanitizer=sanitizer;
    }
    public record PreparedImage(String text) {}
    @Operation(summary="Extract and redact screenshot text for user review, without AI",
        description="Requires consent to server-side OCR. Returns only heuristically redacted text, not raw OCR, images or hidden indicators. No persistence or AI call. Review and edit this text, then separately consent to POST /api/analyze/text. Images are not visually redacted.")
    @PostMapping(value="/image",consumes="multipart/form-data")
    public PreparedImage prepare(@RequestPart MultipartFile image,@RequestParam Language language,@RequestParam boolean consent) {
        if(!consent)throw new IllegalArgumentException();
        String text=sanitizer.sanitize(ocr.extract(image)).text();
        if(text.length()>12000)throw new OcrException(OcrException.Code.OCR_TOO_MUCH_TEXT);
        return new PreparedImage(text);
    }
}
