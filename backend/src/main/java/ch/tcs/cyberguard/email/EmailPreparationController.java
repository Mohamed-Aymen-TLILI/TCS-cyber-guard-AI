package ch.tcs.cyberguard.email;

import ch.tcs.cyberguard.analysis.AnalysisDtos.Language;
import ch.tcs.cyberguard.analysis.ContentSanitizer;
import io.swagger.v3.oas.annotations.Operation;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
public class EmailPreparationController {
    private final EmailTextExtractor extractor;
    private final ContentSanitizer sanitizer;
    public EmailPreparationController(EmailTextExtractor extractor, ContentSanitizer sanitizer) {
        this.extractor=extractor; this.sanitizer=sanitizer;
    }
    public record PreparedEmail(String text) {}
    @Operation(summary="Decode and redact an EML for review, without AI or storage",
        description="Maximum 8 MB. Reads subject and plain-text/HTML body only. No remote resources, attachment extraction, HTML rendering or mailbox connection. Automatic redaction is incomplete: review before separately consenting to AI or team-library storage.")
    @PostMapping(value="/api/prepare/email",consumes="multipart/form-data")
    public PreparedEmail prepare(@RequestPart MultipartFile email,@RequestParam Language language,@RequestParam boolean consent) {
        if(!consent)throw new IllegalArgumentException();
        String text=sanitizer.sanitize(extractor.extract(email)).text();
        if(text.length()>12000)throw new EmailTextExtractor.InvalidEmail();
        return new PreparedEmail(text);
    }
}
